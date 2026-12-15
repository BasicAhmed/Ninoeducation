import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@supabase/supabase-js";

// Passport check, in two independent layers:
//  1. Claude reads the photo (is it a passport data page? any signs of
//     editing?) and transcribes the machine-readable zone (MRZ).
//  2. Plain code validates the MRZ check digits (ICAO 9303). Every real
//     passport's MRZ has 4 checksums; a made-up or edited one almost
//     never passes all of them, and the model can't "decide" they pass.
// Plus: name matches the student, and the passport hasn't expired.
//
// This is a strong consistency check, not forensic proof. "review"
// sends edge cases to a human instead of failing real students.

export type PassportChecks = {
  isPassportPage: boolean;
  photoPresent: boolean;
  tamperingSigns: boolean;
  mrzFound: boolean;
  mrzChecksums: { document: boolean; birth: boolean; expiry: boolean; composite: boolean } | null;
  nameMatches: boolean | null;
  nameOnPassport: string | null;
  notExpired: boolean | null;
  validSixMonths: boolean | null;
  nationality: string | null;
  issuingCountry: string | null;
  birthDate: string | null; // YYYY-MM-DD
  expiryDate: string | null; // YYYY-MM-DD
  docNumberLast4: string | null;
  surname: string | null;
  givenNames: string | null;
  modelNotes: string;
  /** Everything printed on the data page — team only, never sent to schools. */
  data?: PassportData;
};

export type PassportData = {
  fullName: string | null;
  surname: string | null;
  givenNames: string | null;
  nameNative: string | null; // e.g. the Arabic name, if printed
  sex: string | null;
  birthDate: string | null; // YYYY-MM-DD
  placeOfBirth: string | null;
  nationality: string | null;
  passportNumber: string | null;
  personalNumber: string | null;
  passportType: string | null;
  issuingCountry: string | null;
  issueDate: string | null; // YYYY-MM-DD
  expiryDate: string | null; // YYYY-MM-DD
  issuingAuthority: string | null;
  mrz: string | null;
};

export type PassportResult = { status: "verified" | "review" | "rejected"; reason: string; checks: PassportChecks };

// ---------------- ICAO 9303 MRZ ----------------

function charValue(c: string) {
  if (c >= "0" && c <= "9") return c.charCodeAt(0) - 48;
  if (c >= "A" && c <= "Z") return c.charCodeAt(0) - 55;
  return 0; // '<'
}

export function checkDigit(s: string) {
  const w = [7, 3, 1];
  let sum = 0;
  for (let i = 0; i < s.length; i++) sum += charValue(s[i]) * w[i % 3];
  return String(sum % 10);
}

function yymmdd(s: string, future: boolean) {
  if (!/^\d{6}$/.test(s)) return null;
  const yy = Number(s.slice(0, 2));
  const now = new Date().getFullYear() % 100;
  // Birth dates are in the past; expiry dates can be up to ~20 years ahead.
  const century = future ? (yy <= now + 20 ? 2000 : 1900) : yy > now ? 1900 : 2000;
  return `${century + yy}-${s.slice(2, 4)}-${s.slice(4, 6)}`;
}

export function parseMrz(line1: string, line2: string) {
  let l1 = line1.replace(/\s/g, "").replace(/[«‹]/g, "<").toUpperCase();
  let l2 = line2.replace(/\s/g, "").replace(/[«‹]/g, "<").toUpperCase();
  // Reading the long runs of "<" fillers, a model often miscounts them by
  // one or two. Fillers count as zero in every checksum, so rebuild both
  // lines at the standard 44 characters before checking.
  l1 = l1.replace(/<+$/, "").padEnd(44, "<").slice(0, 44);
  if (l2.length !== 44 && l2.length >= 30) {
    const head = l2.slice(0, 28); // document no. … expiry check digit
    const composite = l2.slice(-1);
    const personal = l2.slice(28, -1).replace(/<+$/, "");
    l2 = head + personal.padEnd(15, "<").slice(0, 15) + composite;
  }
  if (l1.length !== 44 || l2.length !== 44 || !l1.startsWith("P")) return null;

  const doc = l2.slice(0, 9);
  const dob = l2.slice(13, 19);
  const exp = l2.slice(21, 27);
  const composite = l2.slice(0, 10) + l2.slice(13, 20) + l2.slice(21, 43);
  const [surname, given = ""] = l1.slice(5).split("<<");

  return {
    checksums: {
      document: checkDigit(doc) === l2[9],
      birth: checkDigit(dob) === l2[19],
      expiry: checkDigit(exp) === l2[27],
      composite: checkDigit(composite) === l2[43],
    },
    issuingCountry: l1.slice(2, 5).replace(/</g, ""),
    nationality: l2.slice(10, 13).replace(/</g, ""),
    birthDate: yymmdd(dob, false),
    expiryDate: yymmdd(exp, true),
    docNumberLast4: doc.replace(/</g, "").slice(-4),
    docNumber: doc.replace(/</g, ""),
    docType: l1.slice(0, 2).replace(/</g, ""),
    sex: l2[20] === "<" ? null : l2[20],
    personalNumber: l2.slice(28, 42).replace(/</g, "") || null,
    lines: `${l1}\n${l2}`,
    surname: surname.replace(/</g, " ").trim(),
    givenNames: given.replace(/</g, " ").trim(),
  };
}

function normalise(s: string) {
  return s
    .toUpperCase()
    .normalize("NFD")
    .replace(/[^A-Z ]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1);
}

/**
 * Does the typed (Latin) name match the passport? A single typed name
 * must be the holder's first given name; two or more typed names need at
 * least two of them on the passport. null = typed in Arabic, so the
 * model's transliteration judgement decides.
 */
export function namesOverlap(typed: string, surname: string, givenNames: string) {
  const a = normalise(typed);
  if (!a.length) return null;
  const given = normalise(givenNames);
  const all = new Set([...normalise(surname), ...given]);
  if (a.length === 1) return a[0] === given[0] || (!given.length && all.has(a[0]));
  return a.filter((w) => all.has(w)).length >= 2;
}

// ---------------- Vision ----------------

type VisionReport = {
  is_passport_data_page?: boolean;
  photo_present?: boolean;
  tampering_signs?: boolean;
  mrz_line1?: string;
  mrz_line2?: string;
  full_name_on_passport?: string;
  name_matches_applicant?: "yes" | "no" | "unsure";
  notes?: string;
  surname?: string;
  given_names?: string;
  name_native?: string;
  sex?: string;
  date_of_birth?: string;
  place_of_birth?: string;
  nationality?: string;
  passport_number?: string;
  personal_number?: string;
  passport_type?: string;
  issuing_country?: string;
  date_of_issue?: string;
  date_of_expiry?: string;
  issuing_authority?: string;
};

const str = (v: unknown, max = 120) => {
  const s = typeof v === "string" ? v.trim() : "";
  return s ? s.slice(0, max) : null;
};
const isoDate = (v: unknown) => {
  const s = str(v, 20);
  return s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
};

/** Pull the first JSON object out of the model's reply. */
function parseReport(text: string): VisionReport {
  const s = text.indexOf("{");
  const e = text.lastIndexOf("}");
  if (s < 0 || e <= s) return {};
  try {
    return JSON.parse(text.slice(s, e + 1));
  } catch {
    return {};
  }
}

export async function verifyPassport(image: Buffer, mediaType: "image/jpeg" | "image/png" | "image/webp", studentName: string): Promise<PassportResult> {
  const client = new Anthropic({ maxRetries: 0, timeout: 45_000 });
  // Plain JSON reply, no thinking (this model thinks by default, which
  // made the read slow enough to time out and could cut the reply off).
  const msg = await client.messages.create({
    model: process.env.ADVISOR_MODEL || "claude-sonnet-5-5",
    max_tokens: 1500,
    thinking: { type: "between_tools" } as unknown as Anthropic.ThinkingConfigParam,
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mediaType, data: image.toString("base64") } },
          {
            type: "text",
            text: `A student uploaded this photo as their passport for a flight school application. The applicant's name is: "${studentName.replace(/"/g, "")}".

Reply with ONLY a JSON object, no other text:
{
  "is_passport_data_page": true/false — true only for the photo/data page of a real passport (not an ID card, visa, sample or template),
  "photo_present": true/false — a holder portrait is visible,
  "tampering_signs": true/false — visible digital editing, pasted text, mismatched fonts, the word SPECIMEN/SAMPLE, or a photo of a screen,
  "mrz_line1": first machine-readable line exactly as printed (44 characters, < as filler), "" if unreadable,
  "mrz_line2": second machine-readable line exactly as printed (44 characters), "" if unreadable,
  "full_name_on_passport": the holder's full name as printed (Latin letters),
  "surname": as printed,
  "given_names": as printed,
  "name_native": the name in the local script (e.g. Arabic) if printed, else "",
  "sex": "M", "F" or "X",
  "date_of_birth": YYYY-MM-DD,
  "place_of_birth": as printed,
  "nationality": as printed,
  "passport_number": as printed,
  "personal_number": national/personal number if printed, else "",
  "passport_type": as printed (usually "P"),
  "issuing_country": as printed,
  "date_of_issue": YYYY-MM-DD,
  "date_of_expiry": YYYY-MM-DD,
  "issuing_authority": authority or place of issue as printed, else "",
  "name_matches_applicant": "yes" if the passport holder is clearly the same person as the applicant name (allow different transliterations of Arabic names, missing middle names and different word order), "no" if it is clearly a different person, "unsure" otherwise,
  "notes": one short sentence on image quality or concerns
}
Transcribe the machine-readable lines exactly; do not correct or guess characters.`,
          },
        ],
      },
    ],
  });

  const textOut = msg.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  const r = parseReport(textOut);

  const mrz = r.mrz_line1 && r.mrz_line2 ? parseMrz(r.mrz_line1, r.mrz_line2) : null;
  const today = new Date().toISOString().slice(0, 10);
  const sixMonths = new Date(Date.now() + 182 * 86_400_000).toISOString().slice(0, 10);

  const checks: PassportChecks = {
    isPassportPage: Boolean(r.is_passport_data_page),
    photoPresent: Boolean(r.photo_present),
    tamperingSigns: Boolean(r.tampering_signs),
    mrzFound: Boolean(mrz),
    mrzChecksums: mrz?.checksums ?? null,
    // Letter-for-letter check when the applicant typed a Latin name,
    // otherwise the model's judgement (Arabic ↔ Latin transliteration).
    nameMatches: (() => {
      const latin = mrz ? namesOverlap(studentName, mrz.surname, mrz.givenNames) : null;
      if (latin === true || r.name_matches_applicant === "yes") return true;
      if (latin === false || r.name_matches_applicant === "no") return false;
      return null;
    })(),
    nameOnPassport: r.full_name_on_passport ? String(r.full_name_on_passport).slice(0, 120) : mrz ? `${mrz.givenNames} ${mrz.surname}`.trim() : null,
    notExpired: mrz?.expiryDate ? mrz.expiryDate > today : null,
    validSixMonths: mrz?.expiryDate ? mrz.expiryDate > sixMonths : null,
    nationality: mrz?.nationality ?? null,
    issuingCountry: mrz?.issuingCountry ?? null,
    birthDate: mrz?.birthDate ?? null,
    expiryDate: mrz?.expiryDate ?? null,
    docNumberLast4: mrz?.docNumberLast4 ?? null,
    surname: mrz?.surname ?? null,
    givenNames: mrz?.givenNames ?? null,
    modelNotes: String(r.notes ?? "").slice(0, 300),
  };

  // Full record for the team. MRZ values win where their checksums pass,
  // otherwise what the model read from the printed fields.
  const sums = mrz?.checksums;
  checks.data = {
    fullName: checks.nameOnPassport,
    surname: mrz?.surname || str(r.surname),
    givenNames: mrz?.givenNames || str(r.given_names),
    nameNative: str(r.name_native),
    sex: mrz?.sex ?? str(r.sex, 3),
    birthDate: (sums?.birth && mrz?.birthDate) || isoDate(r.date_of_birth) || mrz?.birthDate || null,
    placeOfBirth: str(r.place_of_birth),
    nationality: str(r.nationality) ?? mrz?.nationality ?? null,
    passportNumber: (sums?.document && mrz?.docNumber) || str(r.passport_number, 20) || mrz?.docNumber || null,
    personalNumber: mrz?.personalNumber ?? str(r.personal_number, 30),
    passportType: mrz?.docType ?? str(r.passport_type, 5),
    issuingCountry: str(r.issuing_country) ?? mrz?.issuingCountry ?? null,
    issueDate: isoDate(r.date_of_issue),
    expiryDate: (sums?.expiry && mrz?.expiryDate) || isoDate(r.date_of_expiry) || mrz?.expiryDate || null,
    issuingAuthority: str(r.issuing_authority),
    mrz: mrz?.lines ?? null,
  };
  if (!checks.birthDate) checks.birthDate = checks.data.birthDate;
  if (!checks.expiryDate) checks.expiryDate = checks.data.expiryDate;

  const allSums = mrz ? Object.values(mrz.checksums).every(Boolean) : false;

  if (!checks.isPassportPage) return { status: "rejected", reason: "not_passport", checks };
  if (checks.notExpired === false) return { status: "rejected", reason: "expired", checks };
  // The passport must belong to the person applying.
  if (checks.nameMatches === false) return { status: "rejected", reason: "name_mismatch", checks };
  if (checks.tamperingSigns) return { status: "review", reason: "tampering_suspected", checks };
  if (!mrz) return { status: "review", reason: "mrz_unreadable", checks };
  if (!allSums) return { status: "review", reason: "mrz_checksum_failed", checks };
  if (!checks.photoPresent) return { status: "review", reason: "no_photo", checks };
  return { status: "verified", reason: "ok", checks };
}

// ---------------- Storage ----------------

export const PASSPORT_BUCKET = "passports";

/** Server-only client with the service role key: the passports bucket is private. */
export function storageAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}
