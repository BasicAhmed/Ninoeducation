import { randomBytes } from "crypto";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { flightSchools, pilotPlans } from "@/db/schema";
import { COUNTRIES } from "@/lib/countries";
import { budgetFor } from "./matching";
import type { StudentProfile } from "./profile";

export type PlanSchool = {
  id: string;
  slug: string;
  name: string;
  nameAr: string;
  city: string;
  airport: string;
  priceMinUsd: number;
  priceMaxUsd: number;
  durationMonths: string;
  hasAccommodation: boolean;
  contactEmail: string | null;
  reason: string;
  budget: ReturnType<typeof budgetFor>;
};

export type PlanView = {
  id: string;
  lang: "ar" | "en";
  studentName: string;
  profile: StudentProfile;
  countryName: string | null;
  summary: string | null;
  nextSteps: string[];
  schools: PlanSchool[];
  applicationId: string | null;
  sessionId: string | null;
  welcomeSentAt: string | null;
  studentSignedAt: string | null;
  studentSignedName: string | null;
  createdAt: string;
};

/** 22 random base62 characters: the link is the access key. */
export function newToken(len = 22) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = randomBytes(len);
  return Array.from(bytes, (b) => alphabet[b % 62]).join("");
}

export function countryName(code: string | undefined, lang: "ar" | "en") {
  const c = COUNTRIES.find((x) => x.code === code);
  return c ? (lang === "ar" ? c.name : c.nameEn) : code ?? null;
}

export async function savePlan(input: {
  id?: string;
  sessionId: string;
  applicationId: string | null;
  lang: "ar" | "en";
  profile: StudentProfile;
  schools: { slug: string; reason: string }[];
  summary: string;
  nextSteps: string[];
}) {
  const now = new Date().toISOString();
  const values = {
    sessionId: input.sessionId,
    applicationId: input.applicationId,
    lang: input.lang,
    studentName: input.profile.name ?? "",
    profile: input.profile,
    schools: input.schools.slice(0, 3),
    summary: input.summary.slice(0, 600),
    nextSteps: input.nextSteps.slice(0, 6).map((s) => s.slice(0, 240)),
    updatedAt: now,
  };
  if (input.id) {
    await db.update(pilotPlans).set(values).where(eq(pilotPlans.id, input.id));
    return input.id;
  }
  const id = newToken();
  await db.insert(pilotPlans).values({ id, ...values, createdAt: now });
  return id;
}

export async function getPlan(id: string): Promise<PlanView | null> {
  if (!/^[A-Za-z0-9]{16,40}$/.test(id)) return null;
  const [row] = await db.select().from(pilotPlans).where(eq(pilotPlans.id, id));
  if (!row) return null;

  const picks = (row.schools as { slug: string; reason: string }[]) ?? [];
  const slugs = picks.map((p) => p.slug);
  const rows = slugs.length ? await db.select().from(flightSchools).where(inArray(flightSchools.slug, slugs)) : [];
  const profile = (row.profile as StudentProfile) ?? {};
  const lang = row.lang === "en" ? "en" : "ar";

  const schools: PlanSchool[] = picks
    .map((pick) => {
      const s = rows.find((r) => r.slug === pick.slug);
      if (!s) return null;
      const durationMonths = `${s.durationMonthsMin}-${s.durationMonthsMax}`;
      return {
        id: s.id,
        slug: s.slug,
        name: s.nameEn || s.nameAr,
        nameAr: s.nameAr,
        city: s.city,
        airport: `${s.airportName} (${s.airportCode})`,
        priceMinUsd: s.priceMinUsd,
        priceMaxUsd: s.priceMaxUsd,
        durationMonths,
        hasAccommodation: s.hasAccommodation,
        contactEmail: s.contactEmail,
        reason: pick.reason,
        budget: budgetFor({ priceMinUsd: s.priceMinUsd, priceMaxUsd: s.priceMaxUsd, durationMonths }, profile.accommodationNeeded !== false),
      };
    })
    .filter((x): x is PlanSchool => x !== null);

  return {
    id: row.id,
    lang,
    studentName: row.studentName,
    profile,
    countryName: countryName(profile.country, lang),
    summary: row.summary,
    nextSteps: (row.nextSteps as string[]) ?? [],
    schools,
    applicationId: row.applicationId,
    sessionId: row.sessionId,
    welcomeSentAt: row.welcomeSentAt,
    studentSignedAt: row.studentSignedAt,
    studentSignedName: row.studentSignedName,
    createdAt: row.createdAt,
  };
}
