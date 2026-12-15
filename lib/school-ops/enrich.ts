import Anthropic from "@anthropic-ai/sdk";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { flightSchools } from "@/db/schema";
import { deliverPendingReferrals } from "@/lib/advisor/referrals";

// AI school-info finder: Claude searches the web and reads the school's
// own site to find its admissions email, phone, website and current
// fees. Contact details fill empty fields automatically; fees and other
// facts are saved as findings for the admin to approve with one tap,
// because a wrong price shown to students costs more than a stale one.

export type SchoolFindings = {
  website: string | null;
  admissionsEmail: string | null;
  otherEmails: string[];
  phone: string | null;
  contactName: string | null;
  address: string | null;
  cplUsdMin: number | null;
  cplUsdMax: number | null;
  priceQuote: string | null; // as quoted by the school, e.g. "R 650,000 CPL package (2026)"
  priceAsOf: string | null;
  nextIntake: string | null;
  acceptsInternational: boolean | null;
  hasAccommodation: boolean | null;
  fleet: string | null;
  sources: string[];
  emailSource: string | null;
  confidence: "high" | "medium" | "low";
  notes: string;
  checkedAt: string;
  applied: string[]; // which fields were written to the school automatically
};

const EMAIL = /^[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}$/i;
const str = (v: unknown, max = 200) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const num = (v: unknown) => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v.replace(/[^\d.]/g, "")) : NaN;
  return Number.isFinite(n) && n > 1000 && n < 500_000 ? Math.round(n) : null;
};
const bool = (v: unknown) => (typeof v === "boolean" ? v : null);

function parseJson(text: string): Record<string, unknown> {
  const s = text.indexOf("{");
  const e = text.lastIndexOf("}");
  if (s < 0 || e <= s) return {};
  try {
    return JSON.parse(text.slice(s, e + 1));
  } catch {
    return {};
  }
}

type School = typeof flightSchools.$inferSelect;

export async function findSchoolInfo(school: School): Promise<SchoolFindings> {
  const client = new Anthropic({ maxRetries: 1, timeout: 50_000 });
  const tools = [
    { type: "web_search_20250305", name: "web_search", max_uses: 4 },
    { type: "web_fetch_20250910", name: "web_fetch", max_uses: 4 },
  ] as unknown as Anthropic.ToolUnion[];

  const messages: Anthropic.MessageParam[] = [
    {
      role: "user",
      content: `Find current, official information about this South African flight school:

Name: ${school.nameEn || school.nameAr}
City: ${school.city}, ${school.province}
Airport: ${school.airportName} (${school.airportCode})
Known website: ${school.websiteUrl || "unknown"}

Search the web, then open the school's own website (contact / admissions / courses / fees pages) to confirm. Prefer the admissions or enrolment email over a generic one. Only report an email or phone you actually saw on a page; never guess or construct one.

Reply with ONLY this JSON, nothing else:
{
  "website": official site URL or "",
  "admissions_email": best email for student admissions/enquiries, exactly as shown, or "",
  "other_emails": [other official emails seen],
  "phone": main phone in international format, or "",
  "contact_name": admissions contact person if named, or "",
  "address": physical address or "",
  "cpl_usd_min": lowest full CPL (zero to commercial) programme cost converted to USD at today's rate, number or null,
  "cpl_usd_max": highest, number or null,
  "price_quote": the price exactly as the school quotes it, with currency and year, or "",
  "price_as_of": year or date of that price, or "",
  "next_intake": next intake date if published, or "",
  "accepts_international": true/false/null,
  "has_accommodation": true/false/null,
  "fleet": aircraft types, comma separated, or "",
  "sources": [URLs you used],
  "email_source": URL of the page where the admissions email appears, or "",
  "confidence": "high" if confirmed on the school's own site, "medium" if from a directory or listing, "low" otherwise,
  "notes": one short sentence
}`,
    },
  ];

  // Server tools can pause long turns; continue up to 3 times.
  let text = "";
  for (let i = 0; i < 4; i++) {
    const msg = await client.messages.create({
      model: process.env.ADVISOR_MODEL || "claude-sonnet-5-5",
      max_tokens: 3000,
      thinking: { type: "between_tools" } as unknown as Anthropic.ThinkingConfigParam,
      tools,
      messages,
    });
    text = msg.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    if (msg.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: msg.content as unknown as Anthropic.ContentBlockParam[] });
  }

  const r = parseJson(text);
  const email = str(r.admissions_email, 120);
  const website = str(r.website, 200);
  const confidence = r.confidence === "high" || r.confidence === "medium" ? r.confidence : "low";
  const min = num(r.cpl_usd_min);
  const max = num(r.cpl_usd_max) ?? min;
  return {
    website: website && /^https?:\/\//i.test(website) ? website : null,
    admissionsEmail: email && EMAIL.test(email) ? email.toLowerCase() : null,
    otherEmails: (Array.isArray(r.other_emails) ? r.other_emails : [])
      .map((e) => String(e).trim().toLowerCase())
      .filter((e) => EMAIL.test(e))
      .slice(0, 5),
    phone: str(r.phone, 40),
    contactName: str(r.contact_name, 80),
    address: str(r.address, 200),
    cplUsdMin: min,
    cplUsdMax: max && min && max >= min ? max : min,
    priceQuote: str(r.price_quote, 200),
    priceAsOf: str(r.price_as_of, 40),
    nextIntake: str(r.next_intake, 60),
    acceptsInternational: bool(r.accepts_international),
    hasAccommodation: bool(r.has_accommodation),
    fleet: str(r.fleet, 200),
    sources: (Array.isArray(r.sources) ? r.sources : []).map(String).filter((u) => /^https?:\/\//.test(u)).slice(0, 8),
    emailSource: str(r.email_source, 300),
    confidence,
    notes: str(r.notes, 300) ?? "",
    checkedAt: new Date().toISOString(),
    applied: [],
  };
}

/** Find info for one school and fill its empty contact fields. */
export async function enrichSchool(slug: string, opts: { overwriteEmail?: boolean } = {}) {
  const [school] = await db.select().from(flightSchools).where(eq(flightSchools.slug, slug)).limit(1);
  if (!school) throw new Error("school_not_found");
  const f = await findSchoolInfo(school);

  const set: Partial<typeof flightSchools.$inferInsert> = {};
  if (f.confidence !== "low") {
    if (f.admissionsEmail && (!school.contactEmail || opts.overwriteEmail)) { set.contactEmail = f.admissionsEmail; f.applied.push("email"); }
    if (f.phone && !school.phone) { set.phone = f.phone; f.applied.push("phone"); }
    if (f.website && !school.websiteUrl) { set.websiteUrl = f.website; f.applied.push("website"); }
    if (f.contactName && !school.contactName) { set.contactName = f.contactName; f.applied.push("contact"); }
  }
  const now = new Date().toISOString();
  await db
    .update(flightSchools)
    .set({ ...set, aiFindings: f, infoCheckedAt: now, updatedAt: now })
    .where(eq(flightSchools.id, school.id));
  if (set.contactEmail) await deliverPendingReferrals(school.id).catch((e) => console.error("[enrich] deliver:", e));
  return { slug, name: school.nameEn || school.nameAr, findings: f, current: { email: set.contactEmail ?? school.contactEmail, priceMin: school.priceMinUsd, priceMax: school.priceMaxUsd } };
}

/** Admin approved the fees/facts the finder found. */
export async function applyFindings(slug: string) {
  const [school] = await db.select().from(flightSchools).where(eq(flightSchools.slug, slug)).limit(1);
  const f = school?.aiFindings as SchoolFindings | null;
  if (!school || !f) return false;
  const now = new Date().toISOString();
  await db
    .update(flightSchools)
    .set({
      ...(f.cplUsdMin ? { priceMinUsd: f.cplUsdMin, priceMaxUsd: f.cplUsdMax ?? f.cplUsdMin, lastPricingUpdate: now } : {}),
      ...(f.hasAccommodation !== null ? { hasAccommodation: f.hasAccommodation } : {}),
      ...(f.acceptsInternational !== null ? { acceptsInternational: f.acceptsInternational } : {}),
      ...(f.fleet ? { aircraftFleet: f.fleet } : {}),
      ...(f.admissionsEmail ? { contactEmail: f.admissionsEmail } : {}),
      ...(f.phone ? { phone: f.phone } : {}),
      ...(f.website ? { websiteUrl: f.website } : {}),
      aiFindings: { ...f, applied: ["all"] },
      updatedAt: now,
    })
    .where(eq(flightSchools.id, school.id));
  if (f.admissionsEmail) await deliverPendingReferrals(school.id).catch((e) => console.error("[enrich] deliver:", e));
  return true;
}
