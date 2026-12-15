import { randomUUID } from "crypto";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { applicationEvents, applications, advisorSessions, flightSchools, referrals, studentDocuments } from "@/db/schema";
import { sendEmail } from "@/lib/email";
import { ADMIN_NOTIFICATION_EMAIL, SITE_URL } from "@/lib/constants";
import { COUNTRIES } from "@/lib/countries";
import { SchoolReferralEmail, schoolReferralSubject, type ReferralFacts } from "@/emails/SchoolReferral";
import { AdvisorAdminAlertEmail } from "@/emails/AdvisorAdminAlert";
import { computeCommission } from "./commission";
import { notifyStudent } from "./notify";
import { cheapestFit } from "./matching";
import { getPlan, newToken } from "./plans";
import { sendBlocks, schoolAffordable, type Commitment } from "./serious";
import { readiness, referralReady, type StudentProfile } from "./profile";
import type { PassportChecks } from "./passport";
import { recordSignals } from "@/lib/school-ops/signals";

const GOAL: Record<string, string> = {
  PPL: "Private Pilot Licence (PPL)",
  CPL: "Commercial Pilot Licence (CPL), from zero",
  CPL_IR: "CPL with Instrument Rating, from zero",
  ATPL_INTEGRATED: "Integrated ATPL programme",
  undecided: "Undecided (PPL or CPL)",
};
const LEVEL: Record<string, string> = { none: "No experience", student_pilot: "Student pilot", ppl: "Holds a PPL", cpl: "Holds a CPL" };
const FUNDING: Record<string, string> = { self: "Self-funded", family: "Family-funded", sponsor: "Sponsored", loan: "Loan", unsure: "Not confirmed" };
const ENGLISH: Record<string, string> = { basic: "Basic", good: "Good", fluent: "Fluent" };
const MEDICAL: Record<string, string> = { none: "No known issues", glasses: "Wears glasses", concern: "Has a concern to check", unknown: "Not yet assessed" };

export function referralFacts(
  p: StudentProfile,
  referenceCode: string,
  score: number,
  passport: PassportChecks | null,
  studentSignedAt: string | null = null,
): ReferralFacts {
  const country = COUNTRIES.find((c) => c.code === p.country);
  return {
    referenceCode,
    firstName: (p.name ?? "").split(/\s+/)[0] || "Student",
    nationality: country?.nameEn ?? p.country ?? "—",
    age: p.age ?? null,
    goal: GOAL[p.licenceGoal ?? "undecided"],
    currentLevel: LEVEL[p.currentLevel ?? "none"],
    budget: p.budgetUsd ? `$${p.budgetUsd.toLocaleString("en-US")}` : "—",
    funding: FUNDING[p.funding ?? "unsure"],
    english: ENGLISH[p.english ?? "basic"] ?? "—",
    medical: MEDICAL[p.medical ?? "unknown"],
    start: p.startMonths === undefined ? "—" : p.startMonths === 0 ? "As soon as possible" : `Within ${p.startMonths} months`,
    accommodation: p.accommodationNeeded ? "Yes" : "No",
    readiness: score,
    passportVerified: Boolean(p.passportVerified),
    passportValidUntil: passport?.expiryDate ?? null,
    studentSignedAt,
  };
}

export type SendResult = { slug: string; status: "sent" | "already_sent" | "no_email" | "error" };

/** Sends the student's verified profile to the schools they picked. */
export async function sendReferrals(planId: string, slugs: string[]): Promise<{ ok: boolean; error?: string; results: SendResult[] }> {
  const plan = await getPlan(planId);
  if (!plan) return { ok: false, error: "not_found", results: [] };
  const ready = referralReady(plan.profile);
  if (!ready.ok) return { ok: false, error: "not_ready", results: [] };
  if (!plan.applicationId) return { ok: false, error: "not_registered", results: [] };
  if (!plan.studentSignedAt) return { ok: false, error: "not_signed", results: [] };

  const [app] = await db.select().from(applications).where(eq(applications.id, plan.applicationId));
  if (!app?.referenceCode) return { ok: false, error: "not_registered", results: [] };

  const [doc] = await db
    .select()
    .from(studentDocuments)
    .where(and(eq(studentDocuments.planId, planId), eq(studentDocuments.status, "verified")))
    .limit(1);
  const passport = (doc?.checks as PassportChecks) ?? null;

  if (plan.supportStatus === "suspended") return { ok: false, error: "suspended", results: [] };
  if (!plan.sendCommitment) return { ok: false, error: "no_commitment", results: [] };

  const { score } = readiness(plan.profile, await cheapestFit(plan.profile));
  // Strict gate: no file reaches a school unless the student is real.
  if (sendBlocks(plan.profile, score).length) return { ok: false, error: "blocked", results: [] };
  const chosen = plan.schools.filter((s) => slugs.includes(s.slug) && schoolAffordable(plan.profile, s)).slice(0, 3);
  if (!chosen.length) return { ok: false, error: "budget", results: [] };
  const schools = chosen.length ? await db.select().from(flightSchools).where(inArray(flightSchools.slug, chosen.map((c) => c.slug))) : [];
  const facts = { ...referralFacts(plan.profile, app.referenceCode, score, passport, plan.studentSignedAt), commitmentAt: (plan.sendCommitment as Commitment).at };
  const results: SendResult[] = [];
  const now = new Date().toISOString();

  for (const school of schools) {
    const [existing] = await db
      .select({ id: referrals.id })
      .from(referrals)
      .where(and(eq(referrals.planId, planId), eq(referrals.schoolId, school.id)))
      .limit(1);
    if (existing) {
      results.push({ slug: school.slug, status: "already_sent" });
      continue;
    }

    const { pct, lines } = computeCommission(plan.profile, score, school);
    const token = newToken(28);
    try {
      await db.insert(referrals).values({
        id: randomUUID(),
        token,
        planId,
        applicationId: app.id,
        schoolId: school.id,
        referenceCode: app.referenceCode,
        commissionPct: pct,
        commissionBreakdown: lines,
        status: school.contactEmail ? "sent" : "pending_email",
        sentAt: now,
        createdAt: now,
        updatedAt: now,
      });

      if (school.contactEmail) {
        const mail = await sendEmail({
          to: school.contactEmail,
          cc: ADMIN_NOTIFICATION_EMAIL,
          replyTo: ADMIN_NOTIFICATION_EMAIL,
          subject: schoolReferralSubject(facts, school.nameEn || school.nameAr),
          react: SchoolReferralEmail({ schoolName: school.nameEn || school.nameAr, facts, commissionPct: pct, token }),
        });
        // Email bounced or the mail service was down: park it, the daily
        // job retries pending referrals.
        if (!mail.sent) await db.update(referrals).set({ status: "pending_email" }).where(eq(referrals.token, token));
        results.push({ slug: school.slug, status: "sent" });
        await recordSignals([school.slug], "referral_sent", { planId, verified: true, country: plan.profile.country });
      } else {
        // No admissions email on file: Nino's team forwards it by hand.
        await sendEmail({
          to: ADMIN_NOTIFICATION_EMAIL,
          subject: `⚠️ إحالة بدون إيميل مدرسة: ${school.nameAr} — ${app.referenceCode}`,
          react: AdvisorAdminAlertEmail({
            title: `الطالب اختار ${school.nameAr} لكن لا يوجد إيميل للمدرسة`,
            lines: [
              ["الطالب", app.fullName],
              ["العمولة المحسوبة", `${pct}%`],
              ["رابط الإحالة للمدرسة", `${SITE_URL}/r/${token}`],
            ],
            ctaUrl: `${SITE_URL}/admin/referrals`,
            ctaLabel: "الإحالات",
          }),
        });
        results.push({ slug: school.slug, status: "no_email" });
      }

      await db.insert(applicationEvents).values({
        id: randomUUID(),
        applicationId: app.id,
        type: "referral_sent",
        message: `أُرسل الملف إلى ${school.nameAr} — عمولة ${pct}%`,
        createdAt: now,
      });
    } catch (err) {
      console.error("[referrals] failed for", school.slug, err);
      results.push({ slug: school.slug, status: "error" });
    }
  }

  const delivered = results.filter((r) => r.status === "sent" || r.status === "no_email").map((r) => r.slug);
  if (delivered.length) {
    const names = plan.schools.filter((s) => delivered.includes(s.slug)).map((s) => (plan.lang === "ar" ? s.nameAr : s.name));
    await notifyStudent(planId, "sent_to_schools", { schools: names.join(plan.lang === "ar" ? "، " : ", ") });
  }
  if (results.some((r) => r.status === "sent" || r.status === "no_email") && plan.sessionId) {
    await db.update(advisorSessions).set({ tier: "hot", updatedAt: now }).where(eq(advisorSessions.id, plan.sessionId));
  }
  return { ok: true, results };
}

/**
 * Referrals made while a school had no admissions email wait as
 * "pending_email". As soon as the school gets an email (AI finder, admin,
 * or the school's own dashboard), they go out automatically.
 */
export async function deliverPendingReferrals(schoolId: string) {
  const [school] = await db.select().from(flightSchools).where(eq(flightSchools.id, schoolId));
  if (!school?.contactEmail) return 0;
  const waiting = await db.select().from(referrals).where(and(eq(referrals.schoolId, schoolId), eq(referrals.status, "pending_email")));
  let sent = 0;
  for (const ref of waiting) {
    const plan = await getPlan(ref.planId);
    if (!plan) continue;
    const [doc] = await db
      .select()
      .from(studentDocuments)
      .where(and(eq(studentDocuments.planId, ref.planId), eq(studentDocuments.status, "verified")))
      .limit(1);
    const facts = {
      ...referralFacts(plan.profile, ref.referenceCode ?? "", readiness(plan.profile, await cheapestFit(plan.profile)).score, (doc?.checks as PassportChecks) ?? null, plan.studentSignedAt),
      commitmentAt: (plan.sendCommitment as Commitment | null)?.at ?? null,
    };
    const r = await sendEmail({
      to: school.contactEmail,
      cc: ADMIN_NOTIFICATION_EMAIL,
      replyTo: ADMIN_NOTIFICATION_EMAIL,
      subject: schoolReferralSubject(facts, school.nameEn || school.nameAr),
      react: SchoolReferralEmail({ schoolName: school.nameEn || school.nameAr, facts, commissionPct: ref.commissionPct, token: ref.token }),
    });
    if (!r.sent) continue;
    const now = new Date().toISOString();
    await db.update(referrals).set({ status: "sent", sentAt: now, updatedAt: now }).where(eq(referrals.id, ref.id));
    await recordSignals([school.slug], "referral_sent", { planId: ref.planId, verified: true, country: plan.profile.country });
    sent++;
  }
  return sent;
}
