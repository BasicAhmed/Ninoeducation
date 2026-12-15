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
  const l1 = line1.replace(/\s/g, "").toUpperCase();
  const l2 = line2.replace(/\s/g, "").toUpperCase();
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

/** True if any real word of the student's typed (Latin) name appears in the passport name. */
function namesOverlap(typed: string, passport: string) {
  const a = normalise(typed);
  if (!a.length) return null; // typed in Arabic: can't compare letters, a human will
  const b = new Set(normalise(passport));
  return a.some((w) => b.has(w));
}

// ---------------- Vision ----------------

const READ_TOOL: Anthropic.Tool = {
  name: "report_document",
  description: "Report what the image shows.",
  input_schema: {
    type: "object",
    properties: {
      is_passport_data_page: { type: "boolean", description: "True only if this is the photo/data page of a passport (not an ID card, visa, screenshot of a template or sample)." },
      photo_present: { type: "boolean", description: "A holder portrait is visible on the page." },
      tampering_signs: { type: "boolean", description: "Visible signs of digital editing, pasted text, mismatched fonts, the word SPECIMEN/SAMPLE, or a photo of a screen." },
      mrz_line1: { type: "string", description: "First MRZ line exactly as printed, 44 characters, using < for fillers. Empty if not readable." },
      mrz_line2: { type: "string", description: "Second MRZ line exactly as printed, 44 characters. Empty if not readable." },
      notes: { type: "string", description: "One short sentence on image quality or concerns." },
    },
    required: ["is_passport_data_page", "photo_present", "tampering_signs", "mrz_line1", "mrz_line2", "notes"],
  },
};

export async function verifyPassport(image: Buffer, mediaType: "image/jpeg" | "image/png" | "image/webp", studentName: string): Promise<PassportResult> {
  const client = new Anthropic();
  const msg = await client.messages.create({
    model: process.env.ADVISOR_MODEL || "claude-sonnet-5-5",
    max_tokens: 600,
    // No up-front thinking (this model rejects "disabled").
    thinking: { type: "between_tools" } as unknown as Anthropic.ThinkingConfigParam,
    tools: [READ_TOOL],
    tool_choice: { type: "tool", name: "report_document" },
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mediaType, data: image.toString("base64") } },
          { type: "text", text: "This image was uploaded by a student as their passport for a flight school application. Inspect it and report. Transcribe the MRZ exactly; do not correct or guess characters." },
        ],
      },
    ],
  });

  const block = msg.content.find((b) => b.type === "tool_use");
  const r = (block && block.type === "tool_use" ? block.input : {}) as {
    is_passport_data_page?: boolean;
    photo_present?: boolean;
    tampering_signs?: boolean;
    mrz_line1?: string;
    mrz_line2?: string;
    notes?: string;
  };

  const mrz = r.mrz_line1 && r.mrz_line2 ? parseMrz(r.mrz_line1, r.mrz_line2) : null;
  const today = new Date().toISOString().slice(0, 10);
  const sixMonths = new Date(Date.now() + 182 * 86_400_000).toISOString().slice(0, 10);

  const checks: PassportChecks = {
    isPassportPage: Boolean(r.is_passport_data_page),
    photoPresent: Boolean(r.photo_present),
    tamperingSigns: Boolean(r.tampering_signs),
    mrzFound: Boolean(mrz),
    mrzChecksums: mrz?.checksums ?? null,
    nameMatches: mrz ? namesOverlap(studentName, `${mrz.surname} ${mrz.givenNames}`) : null,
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

  const allSums = mrz ? Object.values(mrz.checksums).every(Boolean) : false;

  if (!checks.isPassportPage) return { status: "rejected", reason: "not_passport", checks };
  if (checks.notExpired === false) return { status: "rejected", reason: "expired", checks };
  if (checks.tamperingSigns) return { status: "review", reason: "tampering_suspected", checks };
  if (!mrz) return { status: "review", reason: "mrz_unreadable", checks };
  if (!allSums) return { status: "review", reason: "mrz_checksum_failed", checks };
  if (checks.nameMatches === false) return { status: "review", reason: "name_mismatch", checks };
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
