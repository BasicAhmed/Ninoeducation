"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { randomUUID } from "crypto";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { planFiles, advisorSessions, invoices, applicationEvents, applications, flightSchools, pilotPlans, referrals, studentDocuments } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-auth";
import { sendEmail } from "@/lib/email";
import { ADMIN_NOTIFICATION_EMAIL, SITE_URL } from "@/lib/constants";
import { AdvisorAdminAlertEmail } from "@/emails/AdvisorAdminAlert";
import { notifyCustom, notifyStudent } from "./notify";
import { sendReferrals } from "./referrals";
import { markPassportVerified, syncPlanProfile } from "./plans";
import { ACCEPTED, FILES_BUCKET, FILE_KINDS, type AfterAcceptance } from "./after";
import { sendParentWelcome } from "./leads";
import { mergeProfile, type StudentProfile } from "./profile";
import { issueInvoice, markInvoicePaid } from "./invoices";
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
  // Enrolled with the first tuition amount known: invoice the school now.
  if (status === "enrolled" && firstTuitionUsd) await issueInvoice(id).catch((e) => console.error("[invoice] issue:", e));
  if (status === "paid") {
    const [inv] = await db.select().from(invoices).where(eq(invoices.referralId, id));
    if (inv) await markInvoicePaid(inv.id);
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

export async function markInvoicePaidAction(invoiceId: string) {
  await requireAdmin();
  await markInvoicePaid(invoiceId);
  revalidatePath("/admin/invoices");
  revalidatePath("/admin/referrals");
}

export async function issueInvoiceAction(referralId: string) {
  await requireAdmin();
  const r = await issueInvoice(referralId);
  revalidatePath("/admin/invoices");
  revalidatePath("/admin/referrals");
  return r.ok ? { ok: true } : { ok: false, error: r.error };
}

// ---------------- Parents ----------------

export type ParentState = { ok?: boolean; error?: string } | null;

/** Student adds a parent/guardian who receives the plan and every update. */
export async function addParentAction(planId: string, _prev: ParentState, form: FormData): Promise<ParentState> {
  const [plan] = await db.select().from(pilotPlans).where(eq(pilotPlans.id, planId)).limit(1);
  if (!plan) return { error: "not_found" };
  const input = {
    parentName: String(form.get("parentName") ?? "").trim().slice(0, 80),
    parentEmail: String(form.get("parentEmail") ?? "").trim(),
    parentWhatsapp: String(form.get("parentWhatsapp") ?? "").trim(),
  };
  const merged = mergeProfile(plan.profile as StudentProfile, input);
  if (!merged.parentEmail) return { error: "email" };
  await syncPlanProfile(planId, merged);
  if (plan.sessionId) {
    const [s] = await db.select({ profile: advisorSessions.profile }).from(advisorSessions).where(eq(advisorSessions.id, plan.sessionId));
    if (s) await db.update(advisorSessions).set({ profile: mergeProfile(s.profile as StudentProfile, input) }).where(eq(advisorSessions.id, plan.sessionId));
  }
  await sendParentWelcome(planId);
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

export async function markRewardPaidAction(referredPlanId: string) {
  await requireAdmin();
  await db.update(pilotPlans).set({ rewardStatus: "paid" }).where(eq(pilotPlans.id, referredPlanId));
  revalidatePath("/admin/invoices");
}

// ---------------- After acceptance ----------------

async function planAccepted(planId: string) {
  const rows = await db.select({ id: referrals.id }).from(referrals).where(and(eq(referrals.planId, planId), inArray(referrals.status, ACCEPTED))).limit(1);
  return rows.length > 0;
}

async function saveAfter(planId: string, patch: AfterAcceptance) {
  const [plan] = await db.select({ after: pilotPlans.afterAcceptance, name: pilotPlans.studentName }).from(pilotPlans).where(eq(pilotPlans.id, planId));
  if (!plan) return null;
  const next = { ...((plan.after as AfterAcceptance | null) ?? {}), ...patch };
  await db.update(pilotPlans).set({ afterAcceptance: next, updatedAt: new Date().toISOString() }).where(eq(pilotPlans.id, planId));
  return plan.name;
}

export type AfterState = { ok?: boolean; error?: string } | null;

export async function reportDepositAction(planId: string, _prev: AfterState, form: FormData): Promise<AfterState> {
  if (!(await planAccepted(planId))) return { error: "not_accepted" };
  const amountUsd = Math.round(Number(String(form.get("amount") ?? "").replace(/[^\d.]/g, "")));
  const paidOn = String(form.get("paidOn") ?? "");
  if (!amountUsd || amountUsd < 50 || amountUsd > 200000 || !/^\d{4}-\d{2}-\d{2}$/.test(paidOn)) return { error: "invalid" };
  const name = await saveAfter(planId, { deposit: { amountUsd, paidOn, reportedAt: new Date().toISOString() } });
  await sendEmail({
    to: ADMIN_NOTIFICATION_EMAIL,
    subject: `💵 ${name} دفع العربون ($${amountUsd})`,
    react: AdvisorAdminAlertEmail({ title: "طالب أبلغ عن دفع العربون", lines: [["الطالب", name ?? "—"], ["المبلغ", `$${amountUsd}`], ["التاريخ", paidOn]], ctaUrl: `${SITE_URL}/plan/${planId}`, ctaLabel: "افتح الخطة" }),
  }).catch(() => {});
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

export async function reportArrivalAction(planId: string, _prev: AfterState, form: FormData): Promise<AfterState> {
  if (!(await planAccepted(planId))) return { error: "not_accepted" };
  const date = String(form.get("date") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "invalid" };
  const arrival = {
    date,
    flight: String(form.get("flight") ?? "").trim().slice(0, 20) || null,
    pickup: form.get("pickup") === "on",
    housing: form.get("housing") === "on",
    sim: form.get("sim") === "on",
    reportedAt: new Date().toISOString(),
  };
  const name = await saveAfter(planId, { arrival });
  await sendEmail({
    to: ADMIN_NOTIFICATION_EMAIL,
    subject: `✈️ ${name} يصل ${date}${arrival.pickup ? " · يحتاج استقبال" : ""}${arrival.housing ? " · يحتاج سكن" : ""}`,
    react: AdvisorAdminAlertEmail({
      title: "تفاصيل وصول طالب",
      lines: [["الطالب", name ?? "—"], ["الوصول", date], ["الرحلة", arrival.flight ?? "—"], ["استقبال من المطار", arrival.pickup ? "نعم" : "لا"], ["يحتاج سكن", arrival.housing ? "نعم" : "لا"], ["شريحة اتصال", arrival.sim ? "نعم" : "لا"], ["عرض مصر (شهر سكن مجاني)", form.get("egyptOffer") === "1" ? "نعم ✓" : "لا"]],
      ctaUrl: `${SITE_URL}/plan/${planId}`,
      ctaLabel: "افتح الخطة",
    }),
  }).catch(() => {});
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

/** Admin: open a student's uploaded document (2-minute link). */
export async function planFileUrlAction(fileId: string) {
  await requireAdmin();
  const [f] = await db.select().from(planFiles).where(eq(planFiles.id, fileId));
  const storage = storageAdmin();
  if (!f || !storage) return null;
  const { data } = await storage.storage.from(FILES_BUCKET).createSignedUrl(f.storagePath, 120);
  return data?.signedUrl ?? null;
}

/** Admin: accept or reject a document; the student is told either way. */
export async function reviewPlanFileAction(fileId: string, status: "accepted" | "rejected", note?: string) {
  await requireAdmin();
  const [f] = await db.select().from(planFiles).where(eq(planFiles.id, fileId));
  if (!f) return;
  await db.update(planFiles).set({ status, note: note?.slice(0, 300) || null }).where(eq(planFiles.id, fileId));
  const k = FILE_KINDS.find((x) => x.key === f.kind);
  if (k)
    await notifyCustom(
      f.planId,
      status === "accepted"
        ? { ar: { title: `✅ تم قبول: ${k.ar}`, body: "راجعنا المستند وهو مقبول." }, en: { title: `✅ Accepted: ${k.en}`, body: "We checked the document and it's accepted." } }
        : {
            ar: { title: `نحتاج نسخة أخرى: ${k.ar}`, body: `${note ? `${note}\n\n` : ""}ارفع نسخة جديدة من صفحة خطتك.` },
            en: { title: `We need another copy: ${k.en}`, body: `${note ? `${note}\n\n` : ""}Please upload a new one on your plan page.` },
          },
      "notice:file",
    );
  revalidatePath("/admin/advisor");
  revalidatePath(`/plan/${f.planId}`);
}
