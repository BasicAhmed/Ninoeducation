import { randomBytes } from "crypto";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { advisorSessions, applications, flightSchools, pilotPlans } from "@/db/schema";
import { COUNTRIES } from "@/lib/countries";
import { budgetFor, cheapestFit } from "./matching";
import { readiness, type StudentProfile } from "./profile";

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
  offerEligible: boolean;
  /** The school's own cover photo (first gallery image), if any. */
  image: string | null;
  airportCode: string;
  fleet: string[];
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
  sendCommitment: unknown;
  supportStatus: string;
  supportNote: string | null;
  afterAcceptance: unknown;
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
  inviteCode?: string | null; // the friend's invite code this student arrived with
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
    // Keep what only the plan knows (verified legal name, parent welcome).
    const [cur] = await db.select({ profile: pilotPlans.profile, studentName: pilotPlans.studentName }).from(pilotPlans).where(eq(pilotPlans.id, input.id));
    const old = (cur?.profile ?? {}) as StudentProfile;
    const profile = { ...old, ...input.profile, ...(old.passportVerified ? { passportVerified: true, name: old.name } : {}) };
    await db
      .update(pilotPlans)
      .set({ ...values, profile, studentName: old.passportVerified && cur?.studentName ? cur.studentName : values.studentName })
      .where(eq(pilotPlans.id, input.id));
    return input.id;
  }
  const id = newToken();
  // Arrived through a friend's invite link? Remember who, for their reward.
  let referredBy: string | null = null;
  if (input.inviteCode && /^[A-Z0-9]{6,12}$/.test(input.inviteCode)) {
    const [friend] = await db.select({ id: pilotPlans.id }).from(pilotPlans).where(eq(pilotPlans.inviteCode, input.inviteCode)).limit(1);
    referredBy = friend?.id ?? null;
  }
  await db.insert(pilotPlans).values({ id, ...values, referredBy, rewardStatus: referredBy ? "pending" : null, createdAt: now });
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
        offerEligible: s.offerEligible,
        image: s.heroImageUrl || null,
        airportCode: s.airportCode,
        fleet: (s.aircraftFleet ?? "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 4),
        reason: pick.reason,
        budget: budgetFor({ priceMinUsd: s.priceMinUsd, priceMaxUsd: s.priceMaxUsd, durationMonths }, profile.country === "ZA" ? profile.accommodationNeeded === true : profile.accommodationNeeded !== false, profile.country === "ZA"),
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
    sendCommitment: row.sendCommitment,
    supportStatus: row.supportStatus,
    supportNote: row.supportNote,
    afterAcceptance: row.afterAcceptance,
    createdAt: row.createdAt,
  };
}

/**
 * Mark a plan's passport as verified, in both the plan and the chat
 * session, each merged into its own latest profile (the chat may have
 * learned more since the plan was made). Adopts the passport's legal
 * name so schools, agreements and visa paperwork all match it.
 */
export async function markPassportVerified(planId: string, x: { legalName?: string | null; age?: number } = {}) {
  const [plan] = await db.select().from(pilotPlans).where(eq(pilotPlans.id, planId)).limit(1);
  if (!plan) return null;
  const now = new Date().toISOString();
  const legal = x.legalName ? x.legalName.toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase()).trim() : null;
  const patch = { passportVerified: true, ...(legal ? { name: legal } : {}), ...(x.age ? { age: x.age } : {}) };

  let sessionProfile: StudentProfile | null = null;
  if (plan.sessionId) {
    const [s] = await db.select({ profile: advisorSessions.profile }).from(advisorSessions).where(eq(advisorSessions.id, plan.sessionId)).limit(1);
    if (s) sessionProfile = { ...(s.profile as StudentProfile), ...patch };
  }
  const planProfile = { ...(plan.profile as StudentProfile), ...(sessionProfile ?? {}), ...patch };
  await db
    .update(pilotPlans)
    .set({ profile: planProfile, ...(legal ? { studentName: legal } : {}), updatedAt: now })
    .where(eq(pilotPlans.id, planId));
  if (legal && plan.applicationId) await db.update(applications).set({ fullName: legal, updatedAt: now }).where(eq(applications.id, plan.applicationId));
  if (plan.sessionId && sessionProfile) {
    const r = readiness(sessionProfile, await cheapestFit(sessionProfile));
    await db
      .update(advisorSessions)
      .set({ profile: sessionProfile, score: r.score, tier: r.tier, updatedAt: now })
      .where(eq(advisorSessions.id, plan.sessionId));
  }
  return planProfile;
}

/** Keep the plan's copy of the profile in step with the chat. */
export async function syncPlanProfile(planId: string, profile: StudentProfile) {
  const [plan] = await db.select({ profile: pilotPlans.profile, studentName: pilotPlans.studentName }).from(pilotPlans).where(eq(pilotPlans.id, planId)).limit(1);
  if (!plan) return;
  const current = plan.profile as StudentProfile;
  const verified = Boolean(current.passportVerified || profile.passportVerified);
  const next = { ...current, ...profile, passportVerified: verified, ...(verified && current.name ? { name: current.name } : {}) };
  await db
    .update(pilotPlans)
    .set({ profile: next, ...(!verified && profile.name ? { studentName: profile.name } : {}), updatedAt: new Date().toISOString() })
    .where(eq(pilotPlans.id, planId));
}

/** This plan's invite code for the student referral programme (created on first use). */
export async function ensureInviteCode(planId: string) {
  const [row] = await db.select({ code: pilotPlans.inviteCode }).from(pilotPlans).where(eq(pilotPlans.id, planId));
  if (row?.code) return row.code;
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let i = 0; i < 5; i++) {
    const code = Array.from(randomBytes(7), (b) => alphabet[b % alphabet.length]).join("");
    try {
      await db.update(pilotPlans).set({ inviteCode: code }).where(eq(pilotPlans.id, planId));
      return code;
    } catch {}
  }
  return null;
}
