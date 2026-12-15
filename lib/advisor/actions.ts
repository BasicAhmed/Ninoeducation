"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { randomUUID } from "crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { advisorSessions, applicationEvents, applications, flightSchools, pilotPlans, referrals, studentDocuments } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-auth";
import { sendEmail } from "@/lib/email";
import { ADMIN_NOTIFICATION_EMAIL, SITE_URL } from "@/lib/constants";
import { AdvisorAdminAlertEmail } from "@/emails/AdvisorAdminAlert";
import { StudentNoticeEmail } from "@/emails/StudentNotice";
import { sendReferrals, type SendResult } from "./referrals";
import { storageAdmin, PASSPORT_BUCKET } from "./passport";
import type { StudentProfile } from "./profile";

// ---------------- Student: send profile to schools ----------------

export async function sendToSchoolsAction(planId: string, slugs: string[], consent: boolean) {
  if (!consent) return { ok: false, error: "consent" as const, results: [] as SendResult[] };
  const res = await sendReferrals(planId, slugs.slice(0, 3));
  revalidatePath(`/plan/${planId}`);
  return res;
}

// ---------------- School: respond to a referral ----------------

export async function respondToReferral(
  token: string,
  action: "accept" | "needs_info" | "decline",
  form: { name?: string; note?: string; agree?: boolean },
) {
  const [ref] = await db.select().from(referrals).where(eq(referrals.token, token)).limit(1);
  if (!ref) return { ok: false, error: "not_found" };
  if (action === "accept" && (!form.agree || !form.name?.trim())) return { ok: false, error: "terms" };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const now = new Date().toISOString();
  const status = action === "accept" ? "interested" : action;

  await db
    .update(referrals)
    .set({
      status,
      schoolNote: form.note?.slice(0, 1000) || ref.schoolNote,
      ...(action === "accept" ? { termsAcceptedAt: now, termsAcceptedBy: form.name!.trim().slice(0, 120), termsAcceptedIp: ip } : {}),
      updatedAt: now,
    })
    .where(eq(referrals.id, ref.id));

  const [school] = await db.select().from(flightSchools).where(eq(flightSchools.id, ref.schoolId));
  if (ref.applicationId) {
    await db.insert(applicationEvents).values({
      id: randomUUID(),
      applicationId: ref.applicationId,
      type: "referral_response",
      message: `${school?.nameAr ?? "المدرسة"}: ${action === "accept" ? "قبلت الشروط وطلبت التواصل" : action === "needs_info" ? "تحتاج معلومات إضافية" : "اعتذرت"}${form.note ? ` — ${form.note}` : ""}`,
      createdAt: now,
    });
  }

  await sendEmail({
    to: ADMIN_NOTIFICATION_EMAIL,
    subject: `${action === "accept" ? "🎯 مدرسة قبلت الإحالة" : action === "needs_info" ? "❓ مدرسة تحتاج معلومات" : "✖️ مدرسة اعتذرت"}: ${school?.nameAr ?? ""} — ${ref.referenceCode ?? ""}`,
    react: AdvisorAdminAlertEmail({
      title: `رد ${school?.nameAr ?? "المدرسة"} على الإحالة ${ref.referenceCode ?? ""}`,
      lines: [
        ["الرد", action],
        ["العمولة", `${ref.commissionPct}% من أول دفعة رسوم`],
        ["وافق باسم", action === "accept" ? form.name ?? "—" : "—"],
        ["ملاحظة", form.note || "—"],
      ],
      ctaUrl: `${SITE_URL}/admin/referrals`,
      ctaLabel: "الإحالات",
    }),
  });

  // Tell the student good news straight away.
  if (action === "accept") {
    const [plan] = await db.select().from(pilotPlans).where(eq(pilotPlans.id, ref.planId));
    const profile = (plan?.profile ?? {}) as StudentProfile;
    if (plan && profile.email) {
      const ar = plan.lang !== "en";
      const name = ar ? school?.nameAr : school?.nameEn || school?.nameAr;
      await sendEmail({
        to: profile.email,
        subject: ar ? `🎉 ${name} مهتمة بملفك` : `🎉 ${name} is interested in you`,
        react: StudentNoticeEmail({
          lang: ar ? "ar" : "en",
          title: ar ? `${name} مهتمة بملفك!` : `${name} is interested!`,
          body: ar
            ? "راجعت المدرسة ملفك الموثّق وطلبت التواصل معك. سيتواصل معك فريق نينو خلال 24 ساعة لترتيب الخطوات التالية: القبول، الرسوم، والتأشيرة."
            : "The school reviewed your verified profile and asked to get in touch. Nino's team will contact you within 24 hours to arrange the next steps: admission, fees and visa.",
          ctaUrl: `${SITE_URL}/plan/${plan.id}`,
          ctaLabel: ar ? "افتح خطتي" : "Open my plan",
        }),
      });
    }
  }

  revalidatePath(`/r/${token}`);
  return { ok: true };
}

// ---------------- Admin ----------------

export async function updateReferralAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const status = String(formData.get("status"));
  const tuition = Number(formData.get("firstTuitionUsd") || 0);
  const [ref] = await db.select().from(referrals).where(eq(referrals.id, id));
  if (!ref) return;
  const firstTuitionUsd = tuition > 0 ? Math.round(tuition) : ref.firstTuitionUsd;
  await db
    .update(referrals)
    .set({
      status,
      firstTuitionUsd,
      commissionUsd: firstTuitionUsd ? Math.round((firstTuitionUsd * ref.commissionPct) / 100) : null,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(referrals.id, id));
  if (status === "enrolled" && ref.applicationId) {
    await db.update(applications).set({ status: "enrolled", flightSchoolId: ref.schoolId, updatedAt: new Date().toISOString() }).where(eq(applications.id, ref.applicationId));
  }
  revalidatePath("/admin/referrals");
}

/** Short-lived link to view a stored passport image. */
export async function passportUrlAction(docId: string) {
  await requireAdmin();
  const [doc] = await db.select().from(studentDocuments).where(eq(studentDocuments.id, docId));
  const storage = storageAdmin();
  if (!doc?.storagePath || !storage) return null;
  const { data } = await storage.storage.from(PASSPORT_BUCKET).createSignedUrl(doc.storagePath, 120);
  return data?.signedUrl ?? null;
}

/** A human checked a "review" passport and confirms it. */
export async function approvePassportAction(docId: string) {
  await requireAdmin();
  const [doc] = await db.select().from(studentDocuments).where(eq(studentDocuments.id, docId));
  if (!doc) return;
  const now = new Date().toISOString();
  await db.update(studentDocuments).set({ status: "verified" }).where(eq(studentDocuments.id, docId));
  const [plan] = await db.select().from(pilotPlans).where(eq(pilotPlans.id, doc.planId));
  if (plan) {
    const profile = { ...(plan.profile as StudentProfile), passportVerified: true };
    await db.update(pilotPlans).set({ profile, updatedAt: now }).where(eq(pilotPlans.id, plan.id));
    if (plan.sessionId) await db.update(advisorSessions).set({ profile, updatedAt: now }).where(eq(advisorSessions.id, plan.sessionId));
  }
  revalidatePath("/admin/advisor");
}

export async function saveSchoolContactEmail(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const email = String(formData.get("contactEmail") || "").trim().toLowerCase();
  await db
    .update(flightSchools)
    .set({ contactEmail: email && email.includes("@") ? email : null, updatedAt: new Date().toISOString() })
    .where(eq(flightSchools.id, id));
  revalidatePath("/admin/referrals");
}
