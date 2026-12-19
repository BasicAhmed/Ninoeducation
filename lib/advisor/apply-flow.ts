"use server";

// The in-chat application ("عاوز أقدم"): for students who already had a
// call with a Nino consultant. A short form inside the chat collects
// what the plan needs, the student picks the school(s) their consultant
// recommended, and the normal flow continues (plan, passport, agreement,
// sending to schools). No AI call is needed for this part.

import { createHash, randomUUID } from "crypto";
import { headers } from "next/headers";
import { after } from "next/server";
import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { advisorSessions, pilotPlans } from "@/db/schema";
import { getPublishedSchools } from "@/lib/schools";
import { COUNTRIES } from "@/lib/countries";
import { CITY_EN } from "@/lib/school-text";
import { ADMIN_NOTIFICATION_EMAIL, SITE_URL } from "@/lib/constants";
import { sendEmail } from "@/lib/email";
import { zar } from "@/lib/currency";
import { CONSULTANTS, consultantName } from "@/lib/consultants";
import { AdvisorAdminAlertEmail } from "@/emails/AdvisorAdminAlert";
import { recordSignals } from "@/lib/school-ops/signals";
import { readiness, type Funding, type LicenceGoal, type StudentProfile } from "./profile";
import { savePlan } from "./plans";
import { sendPlanWelcome, syncApplication } from "./leads";

export type ApplySchool = { slug: string; name: string; city: string; image: string | null; tuition: string; duration: string; accommodation: boolean; airportCode: string };

/** Every published school, as small cards to pick from. */
export async function applySchoolsAction(lang: "ar" | "en", local = false): Promise<ApplySchool[]> {
  const rows = await getPublishedSchools();
  const money = (lo: number, hi: number) => (local ? `${zar(lo)}–${zar(hi)}` : `$${lo.toLocaleString("en-US")}–$${hi.toLocaleString("en-US")}`);
  return rows.map((s) => ({
    slug: s.slug,
    name: lang === "en" ? s.nameEn : s.nameAr || s.nameEn,
    city: lang === "en" ? (CITY_EN[s.city.trim()] ?? s.city) : s.city,
    image: s.heroImageUrl || null,
    tuition: money(s.priceMinUsd, s.priceMaxUsd),
    duration: `${s.durationMonthsMin}-${s.durationMonthsMax}`,
    accommodation: s.hasAccommodation,
    airportCode: s.airportCode,
  }));
}

export type ApplyInput = {
  sessionId: string | null;
  lang: "ar" | "en";
  page?: string;
  consultant: string;
  name: string;
  age: number;
  country: string;
  residence: string;
  licenceGoal: LicenceGoal;
  schools: string[];
  email: string;
  whatsapp: string;
  budgetUsd: number;
  funding: Funding;
  startMonths: number;
};

export type ApplyResult =
  | { ok: true; sessionId: string; planId: string; url: string; referenceCode: string | null; reply: string }
  | { ok: false; error: string };

const GOALS: LicenceGoal[] = ["PPL", "CPL", "CPL_IR", "ATPL_INTEGRATED"];
const FUNDING: Funding[] = ["self", "family", "sponsor", "loan", "unsure"];
const GOAL_NAME = {
  ar: { PPL: "رخصة الطيار الخاص PPL", CPL: "رخصة الطيار التجاري CPL", CPL_IR: "CPL مع الطيران الآلي", ATPL_INTEGRATED: "برنامج ATPL المتكامل", undecided: "" },
  en: { PPL: "Private Pilot Licence (PPL)", CPL: "Commercial Pilot Licence (CPL)", CPL_IR: "CPL with Instrument Rating", ATPL_INTEGRATED: "Integrated ATPL", undecided: "" },
};

export async function submitConsultantApplication(input: ApplyInput): Promise<ApplyResult> {
  const lang = input.lang === "en" ? "en" : "ar";
  // ---- validate (the form checks too; this is the real gate) ----
  const name = String(input.name ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  const email = String(input.email ?? "").trim().toLowerCase();
  const whatsapp = String(input.whatsapp ?? "").trim();
  const age = Math.round(Number(input.age));
  if (!CONSULTANTS.some((c) => c.id === input.consultant)) return { ok: false, error: "consultant" };
  if (name.split(" ").length < 2 || name.length < 5) return { ok: false, error: "name" };
  if (!(age >= 16 && age <= 65)) return { ok: false, error: "age" };
  if (!COUNTRIES.some((c) => c.code === input.country) || !COUNTRIES.some((c) => c.code === input.residence)) return { ok: false, error: "country" };
  if (!GOALS.includes(input.licenceGoal)) return { ok: false, error: "goal" };
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) return { ok: false, error: "email" };
  const digits = whatsapp.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) return { ok: false, error: "whatsapp" };
  if (!FUNDING.includes(input.funding)) return { ok: false, error: "funding" };
  const published = await getPublishedSchools();
  const picked = [...new Set(input.schools ?? [])].filter((s) => published.some((p) => p.slug === s)).slice(0, 2);
  if (!picked.length) return { ok: false, error: "schools" };

  // ---- session (same one the chat uses, so Nino keeps the context) ----
  const now = new Date().toISOString();
  let row = input.sessionId ? (await db.select().from(advisorSessions).where(eq(advisorSessions.id, input.sessionId)).limit(1))[0] : undefined;
  if (!row) {
    const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const ipHash = createHash("sha256").update(`${ip}:${process.env.SESSION_SECRET ?? "nino"}`).digest("hex").slice(0, 32);
    const since = new Date(Date.now() - 86_400_000).toISOString();
    const [{ n }] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(advisorSessions)
      .where(and(eq(advisorSessions.ipHash, ipHash), gte(advisorSessions.createdAt, since)));
    if (n >= 30) return { ok: false, error: "rate_limited" };
    const id = randomUUID();
    await db.insert(advisorSessions).values({ id, lang, ipHash, sourcePage: String(input.page ?? "").slice(0, 200), createdAt: now, updatedAt: now });
    row = (await db.select().from(advisorSessions).where(eq(advisorSessions.id, id)).limit(1))[0];
  }

  const old = (row.profile as StudentProfile) ?? {};
  const profile: StudentProfile = {
    ...old,
    name: old.passportVerified && old.name ? old.name : name,
    age,
    country: input.country,
    residence: input.residence,
    licenceGoal: input.licenceGoal,
    email,
    whatsapp,
    budgetUsd: Math.max(0, Math.round(Number(input.budgetUsd) || 0)) || undefined,
    funding: input.funding,
    startMonths: Math.max(0, Math.min(36, Math.round(Number(input.startMonths) || 0))),
    consultant: input.consultant,
  };
  const r = readiness(profile);
  const consultant = consultantName(input.consultant, lang)!;
  const schoolNames = picked.map((slug) => {
    const s = published.find((p) => p.slug === slug)!;
    return lang === "en" ? s.nameEn : s.nameAr || s.nameEn;
  });
  const goal = GOAL_NAME[lang][input.licenceGoal];

  const planId = await savePlan({
    id: row.planId ?? undefined,
    sessionId: row.id,
    applicationId: row.applicationId,
    lang,
    profile,
    schools: picked.map((slug) => ({
      slug,
      reason: lang === "en" ? `Recommended by your Nino consultant, ${consultant}.` : `رشّحها لك مستشارك في نينو، ${consultant}.`,
    })),
    summary:
      lang === "en"
        ? `Application plan for ${name}: ${goal} at ${schoolNames.join(" or ")}, as recommended by your consultant ${consultant}.`
        : `خطة تقديم ${name} لبرنامج ${goal} في ${schoolNames.join(" أو ")}، بترشيح من مستشارك ${consultant}.`,
    nextSteps:
      lang === "en"
        ? ["Upload your passport on your plan page for verification", "Sign the representation agreement", `Send your file to ${schoolNames.join(" and ")} through Nino`]
        : ["ارفع صورة جواز السفر من صفحة الخطة للتحقق منه", "وقّع اتفاقية التمثيل", `أرسل ملفك إلى ${schoolNames.join(" و")} عبر نينو`],
    inviteCode: (await headers()).get("cookie")?.match(/(?:^|;\s*)nino_invite=([A-Z0-9]{6,12})/)?.[1] ?? null,
  });

  const synced = await syncApplication({ applicationId: row.applicationId, profile, lang, score: r.score, tier: r.tier, planId }).catch((e) => {
    console.error("[apply-flow] syncApplication failed:", e);
    return null;
  });
  if (synced) await db.update(pilotPlans).set({ applicationId: synced.id }).where(eq(pilotPlans.id, planId));
  const referenceCode = synced?.referenceCode ?? null;
  const first = name.split(" ")[0];

  const reply =
    lang === "en"
      ? `Thank you, ${first}. Your application has been received and ${consultant} will follow up with you.\n~~\nYour Pilot Plan for **${schoolNames.join(" / ")}** is ready, and a copy is on its way to your email.\n~~\nNext step: open your plan and upload a photo of your passport so we can verify it. Then sign the agreement and Nino will send your file to the school.\n[[chips: How do I upload my passport? | When will the school reply?]]`
      : `شكرًا يا ${first}، تم استلام طلبك وسيتابع معك مستشارك ${consultant}.\n~~\nخطة الطيار الخاصة بك لـ **${schoolNames.join(" / ")}** جاهزة، وأرسلنا نسخة منها إلى بريدك.\n~~\nالخطوة التالية: افتح الخطة وارفع صورة جواز سفرك للتحقق منه، ثم وقّع الاتفاقية وسترسل نينو ملفك إلى المدرسة.\n[[chips: كيف أرفع الجواز؟ | متى ترد المدرسة؟]]`;

  // Keep the chat's memory in step, so Nino knows what just happened.
  const told =
    `[In-chat application form] I had a call with consultant ${consultantName(input.consultant, "en")} and want to apply. ` +
    `Name ${name}, age ${age}, nationality ${input.country}, residence ${input.residence}, programme ${input.licenceGoal}, ` +
    `school(s) my consultant recommended: ${picked.join(", ")}, budget $${profile.budgetUsd ?? "?"}, funding ${input.funding}, start in ${profile.startMonths} months.`;
  const messages = [...((row.messages as unknown[]) ?? []), { role: "user", content: told }, { role: "assistant", content: reply }];
  await db
    .update(advisorSessions)
    .set({ profile, planId, applicationId: synced?.id ?? row.applicationId, score: r.score, tier: r.tier, messages, updatedAt: new Date().toISOString() })
    .where(eq(advisorSessions.id, row.id));

  after(async () => {
    await recordSignals(picked, "in_plan", { planId, verified: profile.passportVerified, country: profile.country }).catch(() => {});
    await sendPlanWelcome(planId, referenceCode).catch((e) => console.error("[apply-flow] welcome failed:", e));
    await sendEmail({
      to: ADMIN_NOTIFICATION_EMAIL,
      subject: `طلب تقديم عبر المستشار ${consultantName(input.consultant, "ar")}: ${name}`,
      react: AdvisorAdminAlertEmail({
        title: `طلب تقديم جديد عبر المستشار ${consultantName(input.consultant, "ar")}`,
        lines: [
          ["الطالب", `${name} (${age})`],
          ["الجنسية / الإقامة", `${input.country} / ${input.residence}`],
          ["البرنامج", GOAL_NAME.ar[input.licenceGoal]],
          ["المدارس", schoolNames.join("، ")],
          ["الميزانية", profile.budgetUsd ? `$${profile.budgetUsd.toLocaleString("en-US")}` : "—"],
          ["رقم الملف", referenceCode ?? "—"],
        ],
        ctaUrl: `${SITE_URL}/plan/${planId}`,
        ctaLabel: "افتح الخطة",
      }),
    }).catch(() => {});
  });

  return { ok: true, sessionId: row.id, planId, url: `${SITE_URL}/plan/${planId}`, referenceCode, reply };
}
