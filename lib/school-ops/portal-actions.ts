"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db/client";
import { flightSchools } from "@/db/schema";
import { sendEmail } from "@/lib/email";
import { ADMIN_NOTIFICATION_EMAIL, SITE_URL } from "@/lib/constants";
import { AdvisorAdminAlertEmail } from "@/emails/AdvisorAdminAlert";
import { deliverPendingReferrals } from "@/lib/advisor/referrals";

const EMAIL = /^[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}$/i;

async function schoolByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(token)) return null;
  const [s] = await db.select().from(flightSchools).where(eq(flightSchools.portalToken, token)).limit(1);
  return s ?? null;
}

export type PortalState = { ok?: boolean; error?: string } | null;

/** A school updates its own fees, intake and contact details. */
export async function updateSchoolFromPortal(token: string, _prev: PortalState, form: FormData): Promise<PortalState> {
  const school = await schoolByToken(token);
  if (!school) return { error: "This link is no longer valid." };

  const int = (k: string, min: number, max: number) => {
    const v = String(form.get(k) ?? "").replace(/[^\d]/g, "");
    if (!v) return undefined;
    const n = Number(v);
    return n >= min && n <= max ? n : NaN;
  };
  const text = (k: string, max = 200) => String(form.get(k) ?? "").trim().slice(0, max);

  const priceMin = int("priceMinUsd", 3000, 300000);
  const priceMax = int("priceMaxUsd", 3000, 300000);
  const durMin = int("durationMonthsMin", 1, 60);
  const durMax = int("durationMonthsMax", 1, 60);
  const seats = int("seatsAvailable", 0, 500);
  if ([priceMin, priceMax, durMin, durMax, seats].some((n) => Number.isNaN(n))) return { error: "Please check the numbers." };
  if (priceMin && priceMax && priceMax < priceMin) return { error: "The highest fee must be at least the lowest fee." };
  if (durMin && durMax && durMax < durMin) return { error: "The longest duration must be at least the shortest." };
  const email = text("contactEmail", 120).toLowerCase();
  if (email && !EMAIL.test(email)) return { error: "Please enter a valid admissions email." };
  const website = text("websiteUrl");
  if (website && !/^https?:\/\//i.test(website)) return { error: "Website must start with https://" };
  const intake = text("nextIntakeDate", 20);
  if (intake && !/^\d{4}-\d{2}-\d{2}$/.test(intake)) return { error: "Please pick the intake date from the calendar." };

  const now = new Date().toISOString();
  const set = {
    ...(priceMin ? { priceMinUsd: priceMin } : {}),
    ...(priceMax ? { priceMaxUsd: priceMax } : {}),
    ...(durMin ? { durationMonthsMin: durMin } : {}),
    ...(durMax ? { durationMonthsMax: durMax } : {}),
    seatsAvailable: seats ?? null,
    nextIntakeDate: intake || null,
    ...(email ? { contactEmail: email } : {}),
    phone: text("phone", 40) || school.phone,
    contactName: text("contactName", 80) || school.contactName,
    ...(website ? { websiteUrl: website } : {}),
    hasAccommodation: form.get("hasAccommodation") === "on",
    lastPricingUpdate: now, // the school itself confirmed its fees
    updatedAt: now,
  };
  await db.update(flightSchools).set(set).where(eq(flightSchools.id, school.id));
  if (email) await deliverPendingReferrals(school.id).catch(() => {});

  const changes: [string, string][] = [];
  const cmp = (label: string, a: unknown, b: unknown) => {
    if (b !== undefined && String(a ?? "") !== String(b ?? "")) changes.push([label, `${a ?? "—"} → ${b ?? "—"}`]);
  };
  cmp("أقل سعر $", school.priceMinUsd, set.priceMinUsd);
  cmp("أعلى سعر $", school.priceMaxUsd, set.priceMaxUsd);
  cmp("المدة (أقل)", school.durationMonthsMin, set.durationMonthsMin);
  cmp("المدة (أعلى)", school.durationMonthsMax, set.durationMonthsMax);
  cmp("الدفعة القادمة", school.nextIntakeDate, set.nextIntakeDate);
  cmp("المقاعد", school.seatsAvailable, set.seatsAvailable);
  cmp("إيميل القبول", school.contactEmail, set.contactEmail);
  cmp("الهاتف", school.phone, set.phone);
  cmp("السكن", school.hasAccommodation, set.hasAccommodation);
  await sendEmail({
    to: ADMIN_NOTIFICATION_EMAIL,
    subject: `🏫 ${school.nameEn || school.nameAr} حدّثت بياناتها${changes.length ? ` (${changes.length} تغيير)` : " (أكدت بدون تغيير)"}`,
    react: AdvisorAdminAlertEmail({
      title: `${school.nameEn || school.nameAr} حدّثت بياناتها من لوحة المدرسة`,
      lines: changes.length ? changes : [["النتيجة", "أكدت أن البيانات صحيحة"]],
      ctaUrl: `${SITE_URL}/admin/schools/${school.id}/edit`,
      ctaLabel: "راجع المدرسة",
    }),
  }).catch(() => {});

  revalidatePath(`/schools/${school.slug}`);
  revalidatePath(`/en/schools/${school.slug}`);
  revalidatePath("/schools");
  return { ok: true };
}

export async function unsubscribeSchool(token: string) {
  const school = await schoolByToken(token);
  if (!school) return;
  await db.update(flightSchools).set({ emailOptOut: true, updatedAt: new Date().toISOString() }).where(eq(flightSchools.id, school.id));
  await sendEmail({
    to: ADMIN_NOTIFICATION_EMAIL,
    subject: `🔕 ${school.nameEn || school.nameAr} ألغت الاشتراك في التقارير`,
    react: AdvisorAdminAlertEmail({ title: "مدرسة ألغت الاشتراك في التقارير والحملات", lines: [["المدرسة", school.nameEn || school.nameAr]] }),
  }).catch(() => {});
  revalidatePath(`/s/${token}/unsubscribe`);
}

export async function resubscribeSchool(token: string) {
  const school = await schoolByToken(token);
  if (!school) return;
  await db.update(flightSchools).set({ emailOptOut: false, updatedAt: new Date().toISOString() }).where(eq(flightSchools.id, school.id));
  revalidatePath(`/s/${token}/unsubscribe`);
}
