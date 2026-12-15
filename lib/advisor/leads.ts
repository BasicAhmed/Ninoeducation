import { randomUUID } from "crypto";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { applicationEvents, applications, pilotPlans } from "@/db/schema";
import { sendEmail } from "@/lib/email";
import { ADMIN_NOTIFICATION_EMAIL, SITE_URL } from "@/lib/constants";
import { COUNTRIES } from "@/lib/countries";
import { AdvisorAdminAlertEmail } from "@/emails/AdvisorAdminAlert";
import { PilotPlanWelcomeEmail, pilotPlanWelcomeSubject } from "@/emails/PilotPlanWelcome";
import { renderPlanPdf } from "@/lib/pdf/PilotPlanPdf";
import { getPlan } from "./plans";
import type { StudentProfile } from "./profile";

// Turns an advisor conversation into a normal application, so AI leads
// appear in the same admin pipeline and the student can log in to the
// student dashboard with their email.

const FUNDING = { self: "personal_savings", family: "family_support", sponsor: "family_support", loan: "loan", unsure: "undecided" } as const;
const ENGLISH = { basic: "beginner", good: "good", fluent: "fluent" } as const;
const MEDICAL = { none: "no", glasses: "no", concern: "yes", unknown: "unsure" } as const;
const GOAL = { PPL: "PPL", CPL: "CPL", CPL_IR: "CPL", ATPL_INTEGRATED: "ATPL_THEORY", undecided: "CPL" } as const;

function ageGroup(age?: number) {
  if (age === undefined) return null;
  return age < 18 ? "under_18" : age < 25 ? "18_24" : age < 35 ? "25_34" : "35_plus";
}

function refCode() {
  return `NE${new Date().getFullYear().toString().slice(-2)}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export async function syncApplication(opts: {
  applicationId: string | null;
  profile: StudentProfile;
  lang: "ar" | "en";
  score: number;
  tier: string;
  planId: string | null;
}): Promise<{ id: string; referenceCode: string | null; created: boolean } | null> {
  const p = opts.profile;
  if (!p.name || !p.email || !p.whatsapp) return null;

  const now = new Date().toISOString();
  const country = COUNTRIES.find((c) => c.code === p.country);
  const notes = [
    `مستشار نينو الذكي · جاهزية ${opts.score}/100 (${opts.tier})`,
    opts.planId ? `خطة الطيار: ${SITE_URL}/plan/${opts.planId}` : "",
    p.notes ? `ملاحظات: ${p.notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const values = {
    fullName: p.name,
    nationality: country?.name ?? p.country ?? "—",
    phone: p.whatsapp,
    whatsapp: p.whatsapp,
    email: p.email,
    desiredLicense: GOAL[p.licenceGoal ?? "undecided"],
    estimatedBudget: p.budgetUsd ? `$${p.budgetUsd.toLocaleString("en-US")}` : null,
    preferredStart: p.startMonths !== undefined ? `within ${p.startMonths} months` : null,
    fundingSource: p.funding ? FUNDING[p.funding] : null,
    englishLevel: p.english ? ENGLISH[p.english] : null,
    medicalConcern: p.medical ? MEDICAL[p.medical] : null,
    ageGroup: ageGroup(p.age),
    applicantType: p.parentInvolved ? "parent" : "student",
    accommodationBudgetOk: p.accommodationNeeded === undefined ? null : "yes",
    preferredLang: opts.lang,
    notes,
    updatedAt: now,
  };

  try {
    let id = opts.applicationId;
    if (!id) {
      // Someone who already applied through the form: attach to that record.
      const [existing] = await db
        .select({ id: applications.id })
        .from(applications)
        .where(sql`lower(${applications.email}) = ${p.email}`)
        .limit(1);
      id = existing?.id ?? null;
    }

    if (id) {
      await db.update(applications).set(values).where(eq(applications.id, id));
      const [row] = await db.select({ referenceCode: applications.referenceCode }).from(applications).where(eq(applications.id, id));
      return { id, referenceCode: row?.referenceCode ?? null, created: false };
    }

    id = randomUUID();
    let referenceCode = "";
    for (let attempt = 0; attempt < 6; attempt++) {
      referenceCode = refCode();
      try {
        await db.insert(applications).values({ id, ...values, status: "new", referenceCode, createdAt: now });
        break;
      } catch (err: unknown) {
        const dup = typeof err === "object" && err !== null && "code" in err && err.code === "23505";
        if (!dup || attempt === 5) throw err;
      }
    }
    await db.insert(applicationEvents).values({
      id: randomUUID(),
      applicationId: id,
      type: "created",
      message: `من مستشار نينو الذكي — جاهزية ${opts.score}/100`,
      createdAt: now,
    });

    await sendEmail({
      to: ADMIN_NOTIFICATION_EMAIL,
      subject: `${opts.tier === "hot" ? "🔥" : opts.tier === "warm" ? "🟠" : "⚪"} عميل من المستشار الذكي: ${p.name} — ${opts.score}/100`,
      react: AdvisorAdminAlertEmail({
        title: `عميل جديد من المستشار الذكي (${opts.score}/100)`,
        lines: [
          ["الاسم", p.name],
          ["البلد", country?.name ?? "—"],
          ["العمر", p.age ? String(p.age) : "—"],
          ["الهدف", p.licenceGoal ?? "—"],
          ["الميزانية", values.estimatedBudget ?? "—"],
          ["التمويل", p.funding ?? "—"],
          ["البدء", values.preferredStart ?? "—"],
          ["واتساب", p.whatsapp],
          ["الإيميل", p.email],
          ["رقم الرحلة", referenceCode],
        ],
        ctaUrl: `${SITE_URL}/admin/advisor`,
        ctaLabel: "افتح المحادثة",
      }),
    });

    return { id, referenceCode, created: true };
  } catch (err) {
    console.error("[advisor] syncApplication failed:", err);
    return null;
  }
}

/** Sends the welcome email with the PDF attached, once per plan. */
export async function sendPlanWelcome(planId: string, referenceCode: string | null) {
  const plan = await getPlan(planId);
  if (!plan || plan.welcomeSentAt || !plan.profile.email) return false;

  let pdf: Buffer | null = null;
  try {
    pdf = await renderPlanPdf(plan);
  } catch (err) {
    console.error("[advisor] PDF render failed:", err);
  }

  const res = await sendEmail({
    to: plan.profile.email,
    subject: pilotPlanWelcomeSubject(plan.lang, plan.studentName),
    react: PilotPlanWelcomeEmail({ lang: plan.lang, name: plan.studentName, planId, referenceCode }),
    attachments: pdf ? [{ filename: `Nino-Pilot-Plan-${plan.studentName.replace(/[^\p{L}\p{N}]+/gu, "-")}.pdf`, content: pdf }] : undefined,
  });
  if (res.sent) {
    await db.update(pilotPlans).set({ welcomeSentAt: new Date().toISOString() }).where(eq(pilotPlans.id, planId));
  }
  return res.sent;
}
