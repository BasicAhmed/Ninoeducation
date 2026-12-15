"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { randomUUID } from "crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { applicationEvents, applications, flightSchools, pilotPlans, referrals, studentDocuments } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-auth";
import { sendEmail } from "@/lib/email";
import { ADMIN_NOTIFICATION_EMAIL, SITE_URL } from "@/lib/constants";
import { AdvisorAdminAlertEmail } from "@/emails/AdvisorAdminAlert";
import { notifyStudent } from "./notify";
import { sendReferrals } from "./referrals";
import { markPassportVerified } from "./plans";
import { DECLARATIONS, validCommitment, type Commitment } from "./serious";
import { agreementHash, recordFromReferral, studentRecord, validSignature } from "./agreement";
import { renderAgreementPdf, renderStudentAgreementPdf } from "@/lib/pdf/AgreementPdf";
import { storageAdmin, PASSPORT_BUCKET } from "./passport";
import { recordSignals } from "@/lib/school-ops/signals";
import { deliverPendingReferrals } from "./referrals";

// ---------------- Student: send profile to schools ----------------

export async function sendToSchoolsAction(planId: string, slugs: string[], commitment: { ticked: boolean[]; phrase: string }) {
  const [plan] = await db.select().from(pilotPlans).where(eq(pilotPlans.id, planId)).limit(1);
  if (!plan) return { ok: false, error: "not_found", results: [] };
  if (plan.supportStatus === "suspended") return { ok: false, error: "suspended", results: [] };
  const lang = plan.lang === "en" ? "en" : "ar";
  if (!validCommitment(lang, commitment?.ticked ?? [], commitment?.phrase ?? "")) return { ok: false, error: "commitment", results: [] };
  // Record the declaration (time, IP, exact wording) before anything is sent.
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const record: Commitment = { at: new Date().toISOString(), ip, lang, phrase: commitment.phrase.trim().slice(0, 80), declarations: [...DECLARATIONS[lang]] };
  await db.update(pilotPlans).set({ sendCommitment: record, updatedAt: record.at }).where(eq(pilotPlans.id, planId));
  const res = await sendReferrals(planId, slugs.slice(0, 3));
  revalidatePath(`/plan/${planId}`);
  return res;
}

// ---------------- Student: sign the representation agreement ----------------

export async function signStudentAgreement(
  planId: string,
  form: { name?: string; relation?: "student" | "parent"; agree?: boolean; signature?: string },
) {
  const [plan] = await db.select().from(pilotPlans).where(eq(pilotPlans.id, planId)).limit(1);
  if (!plan) return { ok: false, error: "not_found" };
  if (plan.studentSignedAt) return { ok: true };
  if (!form.agree || !form.name?.trim()) return { ok: false, error: "terms" };
  if (!validSignature(form.signature)) return { ok: false, error: "signature" };
  if (!plan.applicationId) return { ok: false, error: "not_registered" };
  const [app] = await db.select().from(applications).where(eq(applications.id, plan.applicationId));

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const now = new Date().toISOString();
  const signed = {
    studentSignedAt: now,
    studentSignedName: form.name.trim().slice(0, 120),
    studentSignedRelation: form.relation === "parent" ? "parent" : "student",
    studentSignedIp: ip,
    studentSignaturePng: form.signature!,
  };
  const record = studentRecord({ ...plan, ...signed }, app?.referenceCode ?? "")!;
  const hash = agreementHash(record);
  await db.update(pilotPlans).set({ ...signed, studentAgreementHash: hash, updatedAt: now }).where(eq(pilotPlans.id, planId));

  if (plan.applicationId) {
    await db.insert(applicationEvents).values({
      id: randomUUID(),
      applicationId: plan.applicationId,
      type: "agreement_signed",
      message: `وقّع ${signed.studentSignedRelation === "parent" ? "ولي الأمر" : "الطالب"} اتفاقية التمثيل: ${signed.studentSignedName}`,
      createdAt: now,
    });
  }

  let pdf: Buffer | undefined;
  try {
    pdf = await renderStudentAgreementPdf(record, hash, form.signature!);
  } catch (err) {
    console.error("[agreement] student PDF failed:", err);
  }
  await notifyStudent(planId, "agreement_signed", {
    attachments: pdf ? [{ filename: `Nino-Student-Agreement-${record.referenceCode}.pdf`, content: pdf }] : undefined,
  });

  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

// ---------------- School: respond to a referral ----------------

export async function respondToReferral(
  token: string,
  action: "accept" | "needs_info" | "decline",
  form: { name?: string; role?: string; email?: string; note?: string; agree?: boolean; signature?: string },
) {
  const [ref] = await db.select().from(referrals).where(eq(referrals.token, token)).limit(1);
  if (!ref) return { ok: false, error: "not_found" };
  if (ref.termsAcceptedAt && action === "accept") return { ok: true };
  // Once the team marks a student enrolled/paid, the school page can't undo it.
  if (["enrolled", "paid", "invoiced"].includes(ref.status)) return { ok: true };
  if (action === "accept") {
    if (!form.agree || !form.name?.trim() || !form.role?.trim()) return { ok: false, error: "terms" };
    if (!form.email?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return { ok: false, error: "email" };
    if (!validSignature(form.signature)) return { ok: false, error: "signature" };
  }

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const now = new Date().toISOString();
  const status = action === "accept" ? "interested" : action;

  await db
    .update(referrals)
    .set({
      status,
      schoolNote: form.note?.slice(0, 1000) || ref.schoolNote,
      ...(action === "accept"
        ? {
            termsAcceptedAt: now,
            termsAcceptedBy: form.name!.trim().slice(0, 120),
            signerRole: form.role!.trim().slice(0, 120),
            signerEmail: form.email!.trim().toLowerCase().slice(0, 200),
            termsAcceptedIp: ip,
            signaturePng: form.signature,
          }
        : {}),
      updatedAt: now,
    })
    .where(eq(referrals.id, ref.id));

  const [school] = await db.select().from(flightSchools).where(eq(flightSchools.id, ref.schoolId));

  // Seal the signed agreement: fingerprint it, then send the signed PDF
  // to the signer, the school's admissions inbox and Nino.
  let agreementPdf: Buffer | null = null;
  if (action === "accept") {
    const [signedRef] = await db.select().from(referrals).where(eq(referrals.id, ref.id));
    const record = recordFromReferral(signedRef, school?.nameEn || school?.nameAr || "School");
    if (record) {
      const hash = agreementHash(record);
      await db.update(referrals).set({ agreementHash: hash }).where(eq(referrals.id, ref.id));
      try {
        agreementPdf = await renderAgreementPdf(record, hash, signedRef.signaturePng!);
        const cc = [ADMIN_NOTIFICATION_EMAIL, school?.contactEmail].filter((x): x is string => Boolean(x) && x !== record.signerEmail);
        await sendEmail({
          to: record.signerEmail,
          cc,
          replyTo: ADMIN_NOTIFICATION_EMAIL,
          subject: `Signed: Student Referral Agreement ${record.referenceCode} — ${record.schoolName}`,
          react: AdvisorAdminAlertEmail({
            lang: "en",
            title: `Signed referral agreement ${record.referenceCode}`,
            lines: [
              ["School", record.schoolName],
              ["Signed by", `${record.signerName}, ${record.signerRole}`],
              ["Referral fee", `${record.commissionPct}% of first tuition payment`],
              ["Fingerprint", hash.slice(0, 16)],
            ],
            ctaUrl: `${SITE_URL}/r/${token}`,
            ctaLabel: "Student details",
          }),
          attachments: [{ filename: `Nino-Referral-Agreement-${record.referenceCode}.pdf`, content: agreementPdf }],
        });
      } catch (err) {
        console.error("[agreement] PDF/email failed:", err);
      }
    }
  }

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

  // Keep the student in the loop on every school response.
  const schoolLabel = (lang: string) => (lang === "en" ? school?.nameEn || school?.nameAr : school?.nameAr) ?? "";
  const [planRow] = await db.select({ lang: pilotPlans.lang }).from(pilotPlans).where(eq(pilotPlans.id, ref.planId));
  await notifyStudent(ref.planId, action === "accept" ? "school_interested" : action === "needs_info" ? "school_needs_info" : "school_declined", {
    school: schoolLabel(planRow?.lang ?? "ar"),
  });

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
  if (status === "enrolled" && ref.status !== "enrolled") {
    const [school] = await db.select().from(flightSchools).where(eq(flightSchools.id, ref.schoolId));
    const [planRow] = await db.select({ lang: pilotPlans.lang }).from(pilotPlans).where(eq(pilotPlans.id, ref.planId));
    if (school) await recordSignals([school.slug], "enrolled", { planId: ref.planId, verified: true });
    await notifyStudent(ref.planId, "enrolled", { school: (planRow?.lang === "en" ? school?.nameEn : school?.nameAr) ?? "" });
  }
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
  await db.update(studentDocuments).set({ status: "verified" }).where(eq(studentDocuments.id, docId));
  const checks = doc.checks as { nameOnPassport?: string | null } | null;
  const profile = await markPassportVerified(doc.planId, { legalName: checks?.nameOnPassport ?? null });
  if (profile) await notifyStudent(doc.planId, "passport_verified");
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
  if (email) await deliverPendingReferrals(id).catch((e) => console.error("[referrals] deliver:", e));
  revalidatePath("/admin/referrals");
}

// ---------------- Admin: suspend / restore support ----------------

export async function setSupportStatusAction(planId: string, status: "active" | "suspended", note?: string) {
  await requireAdmin();
  await db
    .update(pilotPlans)
    .set({ supportStatus: status, supportNote: status === "suspended" ? (note ?? "").slice(0, 300) || null : null, updatedAt: new Date().toISOString() })
    .where(eq(pilotPlans.id, planId));
  revalidatePath(`/plan/${planId}`);
  revalidatePath("/admin/advisor");
}
