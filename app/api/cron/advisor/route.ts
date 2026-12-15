import { and, eq, inArray, lt } from "drizzle-orm";
import { db } from "@/db/client";
import { flightSchools, pilotPlans, referrals, studentDocuments } from "@/db/schema";
import { sendEmail } from "@/lib/email";
import { ADMIN_NOTIFICATION_EMAIL, SITE_URL } from "@/lib/constants";
import { StudentNoticeEmail } from "@/emails/StudentNotice";
import { SchoolReferralEmail, schoolReferralSubject } from "@/emails/SchoolReferral";
import { getPlan } from "@/lib/advisor/plans";
import { readiness, type StudentProfile } from "@/lib/advisor/profile";
import { referralFacts } from "@/lib/advisor/referrals";
import { cheapestFit } from "@/lib/advisor/matching";
import type { PassportChecks } from "@/lib/advisor/passport";

// Daily follow-ups (Vercel Cron, see vercel.json):
//  - Students with a plan but no verified passport: up to 2 nudges (day 1, day 4).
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

  // ---- Student nudges ----
  const plans = await db
    .select()
    .from(pilotPlans)
    .where(and(lt(pilotPlans.remindersSent, 2), lt(pilotPlans.createdAt, new Date(now - DAY).toISOString())))
    .limit(100);
  const verifiedPlanIds = new Set(
    plans.length
      ? (
          await db
            .select({ planId: studentDocuments.planId })
            .from(studentDocuments)
            .where(and(inArray(studentDocuments.planId, plans.map((p) => p.id)), eq(studentDocuments.status, "verified")))
        ).map((d) => d.planId)
      : [],
  );

  for (const plan of plans) {
    const profile = plan.profile as StudentProfile;
    if (!profile.email || profile.passportVerified || verifiedPlanIds.has(plan.id)) continue;
    const dueAt = new Date(plan.createdAt).getTime() + (plan.remindersSent === 0 ? 1 : 4) * DAY;
    if (now < dueAt) continue;
    const ar = plan.lang === "ar";
    const first = plan.studentName.split(/\s+/)[0];
    const res = await sendEmail({
      to: profile.email,
      subject: ar ? `${first}، خطوة واحدة وتوصل ملفك للمدارس ✈️` : `${first}, one step to reach the schools ✈️`,
      react: StudentNoticeEmail({
        lang: ar ? "ar" : "en",
        title: ar ? `${first}، خطتك تنتظرك` : `${first}, your plan is waiting`,
        body: ar
          ? "باقي خطوة واحدة: ارفع صورة جواز سفرك على صفحة خطتك. نتحقق منها خلال دقيقة، ثم نرسل ملفك الموثّق للمدارس التي اخترتها."
          : "Just one step left: upload your passport photo on your plan page. We verify it in about a minute, then send your verified profile to the schools you choose.",
        ctaUrl: `${SITE_URL}/plan/${plan.id}`,
        ctaLabel: ar ? "افتح خطتي" : "Open my plan",
      }),
    });
    if (res.sent) {
      await db.update(pilotPlans).set({ remindersSent: plan.remindersSent + 1 }).where(eq(pilotPlans.id, plan.id));
      students++;
    }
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
