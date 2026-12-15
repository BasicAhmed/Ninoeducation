import { and, eq, inArray, lt } from "drizzle-orm";
import { db } from "@/db/client";
import { flightSchools, pilotPlans, referrals, studentDocuments } from "@/db/schema";
import { sendEmail } from "@/lib/email";
import { ADMIN_NOTIFICATION_EMAIL } from "@/lib/constants";
import { sendBlocks } from "@/lib/advisor/serious";
import { notifyStudent } from "@/lib/advisor/notify";
import { SchoolReferralEmail, schoolReferralSubject } from "@/emails/SchoolReferral";
import { getPlan } from "@/lib/advisor/plans";
import { readiness, type StudentProfile } from "@/lib/advisor/profile";
import { referralFacts } from "@/lib/advisor/referrals";
import { cheapestFit } from "@/lib/advisor/matching";
import type { PassportChecks } from "@/lib/advisor/passport";

// Daily follow-ups (Vercel Cron, see vercel.json):
//  - Students stuck on a step (passport, signature, choosing schools): up to 3 nudges.
//  - Schools that haven't answered a referral: up to 2 reminders (day 3, day 7).

export const runtime = "nodejs";
export const maxDuration = 60;

const DAY = 86_400_000;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });

  const now = Date.now();
  let students = 0;
  let schools = 0;

  // ---- Student nudges: whichever step they're stuck on ----
  // Up to 3 nudges per plan, on day 1, 3 and 6 after the plan was made.
  const plans = await db
    .select()
    .from(pilotPlans)
    .where(and(lt(pilotPlans.remindersSent, 3), lt(pilotPlans.createdAt, new Date(now - DAY).toISOString())))
    .limit(100);
  const planIds = plans.map((p) => p.id);
  const verifiedPlanIds = new Set(
    planIds.length
      ? (
          await db
            .select({ planId: studentDocuments.planId })
            .from(studentDocuments)
            .where(and(inArray(studentDocuments.planId, planIds), eq(studentDocuments.status, "verified")))
        ).map((d) => d.planId)
      : [],
  );
  const sentPlanIds = new Set(
    planIds.length ? (await db.select({ planId: referrals.planId }).from(referrals).where(inArray(referrals.planId, planIds))).map((r) => r.planId) : [],
  );

  for (const plan of plans) {
    const profile = plan.profile as StudentProfile;
    if (!profile.email || !plan.applicationId || sentPlanIds.has(plan.id) || plan.supportStatus === "suspended") continue;
    const dueAt = new Date(plan.createdAt).getTime() + [1, 3, 6][plan.remindersSent] * DAY;
    if (now < dueAt) continue;
    const verified = profile.passportVerified || verifiedPlanIds.has(plan.id);
    const step = !verified ? "reminder_passport" : !plan.studentSignedAt ? "reminder_sign" : "reminder_send";
    // Never push a student who isn't ready to send towards the schools.
    if (step === "reminder_send" && sendBlocks(profile, readiness(profile, await cheapestFit(profile)).score).length) continue;
    await notifyStudent(plan.id, step);
    await db.update(pilotPlans).set({ remindersSent: plan.remindersSent + 1 }).where(eq(pilotPlans.id, plan.id));
    students++;
  }

  // ---- School reminders ----
  const open = await db
    .select()
    .from(referrals)
    .where(and(inArray(referrals.status, ["sent", "viewed"]), lt(referrals.remindersSent, 2)))
    .limit(100);
  for (const ref of open) {
    const dueAt = new Date(ref.sentAt).getTime() + (ref.remindersSent === 0 ? 3 : 7) * DAY;
    if (now < dueAt) continue;
    const [school] = await db.select().from(flightSchools).where(eq(flightSchools.id, ref.schoolId));
    if (!school?.contactEmail) continue;
    const plan = await getPlan(ref.planId);
    if (!plan) continue;
    const [doc] = await db
      .select()
      .from(studentDocuments)
      .where(and(eq(studentDocuments.planId, ref.planId), eq(studentDocuments.status, "verified")))
      .limit(1);
    const facts = referralFacts(plan.profile, ref.referenceCode ?? "", readiness(plan.profile, await cheapestFit(plan.profile)).score, (doc?.checks as PassportChecks) ?? null, plan.studentSignedAt);
    const res = await sendEmail({
      to: school.contactEmail,
      cc: ADMIN_NOTIFICATION_EMAIL,
      replyTo: ADMIN_NOTIFICATION_EMAIL,
      subject: `Reminder: ${schoolReferralSubject(facts, school.nameEn || school.nameAr)}`,
      react: SchoolReferralEmail({ schoolName: school.nameEn || school.nameAr, facts, commissionPct: ref.commissionPct, token: ref.token, reminder: true }),
    });
    if (res.sent) {
      await db.update(referrals).set({ remindersSent: ref.remindersSent + 1, updatedAt: new Date().toISOString() }).where(eq(referrals.id, ref.id));
      schools++;
    }
  }

  return Response.json({ students, schools });
}
