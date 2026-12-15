import { randomUUID } from "crypto";
import { and, eq, like, lt, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { flightSchools, invoices, pilotPlans, referrals, applications } from "@/db/schema";
import { sendEmail } from "@/lib/email";
import { ADMIN_NOTIFICATION_EMAIL, SITE_URL } from "@/lib/constants";
import { renderInvoicePdf, type InvoiceData } from "@/lib/pdf/InvoicePdf";
import { SchoolReportEmail } from "@/emails/SchoolReport";
import { StudentNoticeEmail } from "@/emails/StudentNotice";
import { REWARD_USD } from "./rewards";
import { ensurePortalToken, portalUrl, unsubscribeUrl } from "@/lib/school-ops/outreach";

// Commission invoices. Issued automatically when a referral is marked
// enrolled with its first tuition amount; due in 14 days; reminders 3
// days before, on the due date, then weekly (max 4); marking paid
// closes the referral and releases the student-referral reward.

const DAY = 86_400_000;
export const DUE_DAYS = 14;

async function nextNumber() {
  const year = new Date().getUTCFullYear();
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(invoices)
    .where(like(invoices.number, `NINO-INV-${year}-%`));
  return `NINO-INV-${year}-${String(Number(n) + 1).padStart(4, "0")}`;
}

function data(inv: typeof invoices.$inferSelect, school: typeof flightSchools.$inferSelect): InvoiceData {
  return {
    number: inv.number,
    issuedAt: inv.issuedAt,
    dueAt: inv.dueAt,
    schoolName: school.nameEn || school.nameAr,
    schoolEmail: inv.toEmail,
    studentName: inv.studentName,
    referenceCode: inv.referenceCode,
    firstTuitionUsd: inv.firstTuitionUsd,
    commissionPct: inv.commissionPct,
    amountUsd: inv.amountUsd,
    paid: inv.status === "paid",
  };
}

async function mailInvoice(inv: typeof invoices.$inferSelect, kind: "new" | "reminder" | "overdue") {
  const [school] = await db.select().from(flightSchools).where(eq(flightSchools.id, inv.schoolId));
  if (!school) return { sent: false };
  const to = inv.toEmail || school.contactEmail;
  const pdf = await renderInvoicePdf(data(inv, school));
  const token = await ensurePortalToken(school);
  const name = school.nameEn || school.nameAr;
  const due = new Date(inv.dueAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const subject =
    kind === "new"
      ? `Invoice ${inv.number}: Nino referral commission for ${inv.studentName}`
      : kind === "reminder"
        ? `Reminder: invoice ${inv.number} is due ${due}`
        : `Overdue: invoice ${inv.number} ($${inv.amountUsd.toLocaleString("en-US")})`;
  return sendEmail({
    to: to ?? ADMIN_NOTIFICATION_EMAIL,
    cc: ADMIN_NOTIFICATION_EMAIL,
    replyTo: ADMIN_NOTIFICATION_EMAIL,
    subject,
    attachments: [{ filename: `${inv.number}.pdf`, content: Buffer.from(pdf) }],
    react: SchoolReportEmail({
      schoolName: name,
      heading: kind === "new" ? `Congratulations on enrolling ${inv.studentName}` : kind === "reminder" ? "A friendly reminder" : "This invoice is overdue",
      body:
        kind === "new"
          ? `${inv.studentName} (Nino ref ${inv.referenceCode ?? "—"}) has enrolled at ${name}. As agreed when you accepted the referral, the commission is ${inv.commissionPct}% of the first tuition payment ($${inv.firstTuitionUsd.toLocaleString("en-US")}).\n\nInvoice ${inv.number} for $${inv.amountUsd.toLocaleString("en-US")} is attached, due ${due}. Thank you for training with Nino.`
          : `Invoice ${inv.number} for $${inv.amountUsd.toLocaleString("en-US")} (${inv.studentName}) ${kind === "reminder" ? `is due ${due}` : `was due ${due}`}. The PDF is attached again for convenience. If you've already paid, just reply with the proof and we'll mark it paid.`,
      portalUrl: portalUrl(token),
      unsubscribeUrl: unsubscribeUrl(token),
      ctaLabel: "Open your school dashboard",
    }),
  });
}

/** Create and send the invoice for an enrolled referral (once). */
export async function issueInvoice(referralId: string) {
  const [ref] = await db.select().from(referrals).where(eq(referrals.id, referralId));
  if (!ref?.firstTuitionUsd || !ref.commissionUsd) return { ok: false as const, error: "missing_tuition" };
  const [existing] = await db.select().from(invoices).where(eq(invoices.referralId, referralId));
  if (existing) return { ok: true as const, invoice: existing };
  const [school] = await db.select().from(flightSchools).where(eq(flightSchools.id, ref.schoolId));
  const [plan] = await db.select().from(pilotPlans).where(eq(pilotPlans.id, ref.planId));
  const [app] = ref.applicationId ? await db.select().from(applications).where(eq(applications.id, ref.applicationId)) : [];
  const now = new Date();
  const inv = {
    id: randomUUID(),
    number: await nextNumber(),
    referralId,
    schoolId: ref.schoolId,
    planId: ref.planId,
    studentName: app?.fullName || plan?.studentName || "Student",
    referenceCode: ref.referenceCode,
    firstTuitionUsd: ref.firstTuitionUsd,
    commissionPct: ref.commissionPct,
    amountUsd: ref.commissionUsd,
    status: "sent",
    issuedAt: now.toISOString(),
    dueAt: new Date(now.getTime() + DUE_DAYS * DAY).toISOString(),
    paidAt: null,
    remindersSent: 0,
    lastReminderAt: null,
    toEmail: ref.signerEmail || school?.contactEmail || null,
  };
  await db.insert(invoices).values(inv);
  await db.update(referrals).set({ status: "invoiced", updatedAt: inv.issuedAt }).where(eq(referrals.id, referralId));
  await mailInvoice(inv, "new").catch((e) => console.error("[invoice] mail:", e));
  return { ok: true as const, invoice: inv };
}

export async function markInvoicePaid(invoiceId: string) {
  const [inv] = await db.select().from(invoices).where(eq(invoices.id, invoiceId));
  if (!inv || inv.status === "paid") return;
  const now = new Date().toISOString();
  await db.update(invoices).set({ status: "paid", paidAt: now }).where(eq(invoices.id, invoiceId));
  await db.update(referrals).set({ status: "paid", updatedAt: now }).where(eq(referrals.id, inv.referralId));
  // The friend who invited this student has now earned their reward.
  const released = await db
    .update(pilotPlans)
    .set({ rewardStatus: "payable" })
    .where(and(eq(pilotPlans.id, inv.planId), eq(pilotPlans.rewardStatus, "pending")))
    .returning({ referredBy: pilotPlans.referredBy });
  const inviterId = released[0]?.referredBy;
  if (inviterId) {
    const [inviter] = await db.select().from(pilotPlans).where(eq(pilotPlans.id, inviterId));
    const email = (inviter?.profile as { email?: string } | null)?.email;
    if (inviter && email) {
      const ar = inviter.lang !== "en";
      await sendEmail({
        to: email,
        subject: ar ? `🎁 ربحت $${REWARD_USD} من دعوة صديق` : `🎁 You earned $${REWARD_USD} for inviting a friend`,
        react: StudentNoticeEmail({
          lang: ar ? "ar" : "en",
          title: ar ? "صديقك سجّل في مدرسة الطيران!" : "Your friend enrolled!",
          body: ar
            ? `شكرًا لأنك دعوت صديقك إلى نينو. سجّل في مدرسة طيران، ومكافأتك $${REWARD_USD} جاهزة. سيتواصل معك فريق نينو لترتيب الدفع.`
            : `Thanks for inviting your friend to Nino. They've enrolled at a flight school, and your $${REWARD_USD} reward is ready. Nino's team will contact you to arrange payment.`,
          ctaUrl: `${SITE_URL}/plan/${inviter.id}`,
          ctaLabel: ar ? "افتح خطتي" : "Open my plan",
        }),
      }).catch(() => {});
    }
  }
  await sendEmail({
    to: ADMIN_NOTIFICATION_EMAIL,
    subject: `💰 مدفوعة: ${inv.number} ($${inv.amountUsd.toLocaleString("en-US")})`,
    react: SchoolReportEmail({
      schoolName: "Nino Education",
      heading: `Invoice ${inv.number} marked paid`,
      body: `$${inv.amountUsd.toLocaleString("en-US")} for ${inv.studentName}.`,
      portalUrl: `${SITE_URL}/admin/invoices`,
      unsubscribeUrl: `${SITE_URL}/admin`,
      ctaLabel: "Invoices",
    }),
  }).catch(() => {});
}

export async function invoicePdf(invoiceId: string) {
  const [inv] = await db.select().from(invoices).where(eq(invoices.id, invoiceId));
  if (!inv) return null;
  const [school] = await db.select().from(flightSchools).where(eq(flightSchools.id, inv.schoolId));
  if (!school) return null;
  return { number: inv.number, pdf: await renderInvoicePdf(data(inv, school)) };
}

/** Daily: reminders 3 days before due, on the due date, then weekly while overdue (max 4). */
export async function invoiceReminders() {
  const open = await db.select().from(invoices).where(and(eq(invoices.status, "sent"), lt(invoices.remindersSent, 4)));
  const now = Date.now();
  let sent = 0;
  for (const inv of open) {
    const due = new Date(inv.dueAt).getTime();
    const last = inv.lastReminderAt ? new Date(inv.lastReminderAt).getTime() : 0;
    const daysToDue = (due - now) / DAY;
    const kind = daysToDue > 0 ? "reminder" : "overdue";
    const time =
      (inv.remindersSent === 0 && daysToDue <= 3) ||
      (inv.remindersSent === 1 && daysToDue <= 0) ||
      (inv.remindersSent >= 2 && daysToDue < 0 && now - last >= 7 * DAY);
    if (!time) continue;
    const r = await mailInvoice(inv, kind).catch(() => ({ sent: false }));
    if (r.sent) sent++;
    await db
      .update(invoices)
      .set({ remindersSent: inv.remindersSent + 1, lastReminderAt: new Date().toISOString() })
      .where(eq(invoices.id, inv.id));
  }
  return sent;
}
