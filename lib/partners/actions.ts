"use server";

import { randomUUID } from "crypto";
import { headers } from "next/headers";
import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { flightSchools, partnerRequests } from "@/db/schema";
import { sendEmail } from "@/lib/email";
import { ADMIN_NOTIFICATION_EMAIL, SITE_URL } from "@/lib/constants";
import { AdvisorAdminAlertEmail } from "@/emails/AdvisorAdminAlert";
import { ensurePortalToken, portalUrl } from "@/lib/school-ops/outreach";

export type PartnerState = { ok?: boolean; error?: string } | null;

const EMAIL = /^[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}$/i;

/** A flight school asks to join Nino. */
export async function requestPartnership(_prev: PartnerState, form: FormData): Promise<PartnerState> {
  const get = (k: string, max = 200) => String(form.get(k) ?? "").trim().slice(0, max);
  if (get("company")) return { ok: true }; // honeypot
  const schoolName = get("schoolName", 120);
  const contactName = get("contactName", 80);
  const email = get("email", 120).toLowerCase();
  if (!schoolName || !contactName) return { error: "Please add your school and your name." };
  if (!EMAIL.test(email)) return { error: "Please enter a valid email." };

  // Light rate limit: 5 requests per email per day.
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(partnerRequests)
    .where(and(eq(partnerRequests.email, email), gte(partnerRequests.createdAt, since)));
  if (n >= 5) return { ok: true };

  const now = new Date().toISOString();
  await db.insert(partnerRequests).values({
    id: randomUUID(),
    schoolName,
    contactName,
    role: get("role", 80) || null,
    email,
    phone: get("phone", 40) || null,
    city: get("city", 80) || null,
    website: get("website") || null,
    message: get("message", 2000) || null,
    createdAt: now,
  });

  // Already listed? Point the admin at the school and its dashboard.
  const listed = await db
    .select()
    .from(flightSchools)
    .where(sql`lower(${flightSchools.nameEn}) = lower(${schoolName})`)
    .limit(1);
  const school = listed[0];
  const dash = school ? portalUrl(await ensurePortalToken(school)) : null;
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "";

  await sendEmail({
    to: ADMIN_NOTIFICATION_EMAIL,
    replyTo: email,
    subject: `🏫 طلب شراكة: ${schoolName}`,
    react: AdvisorAdminAlertEmail({
      title: `مدرسة تريد الانضمام: ${schoolName}`,
      lines: [
        ["المدرسة", schoolName],
        ["الاسم", `${contactName}${get("role") ? ` (${get("role")})` : ""}`],
        ["الإيميل", email],
        ["الهاتف", get("phone") || "—"],
        ["المدينة", get("city") || "—"],
        ["الموقع", get("website") || "—"],
        ["الرسالة", get("message", 500) || "—"],
        ["موجودة على نينو؟", school ? `نعم: ${school.slug}${school.contactEmail ? ` · إيميلها ${school.contactEmail}` : " · بدون إيميل"}` : "لا، أضفها من المدارس"],
        ["IP", ip || "—"],
      ],
      ctaUrl: dash ?? `${SITE_URL}/admin/school-ops`,
      ctaLabel: dash ? "لوحة المدرسة" : "عمليات المدارس",
    }),
  }).catch(() => {});
  return { ok: true };
}
