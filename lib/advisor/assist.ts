import Anthropic from "@anthropic-ai/sdk";
import { randomUUID } from "crypto";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { advisorSessions, applicationEvents, pilotPlans, referrals } from "@/db/schema";
import { sendEmail } from "@/lib/email";
import { SITE_URL } from "@/lib/constants";
import { StudentNoticeEmail } from "@/emails/StudentNotice";
import { referralReady, type StudentProfile } from "./profile";

// Helps the team handle every lead fast: a next-best-action worked out
// in code (instant, always shown) and, on request, an AI-drafted reply
// in the student's language that can be sent from the admin in one tap.

export type LeadStage = {
  key: string;
  label: string; // Arabic, for the admin
  urgent: boolean;
};

export function leadStage(x: {
  profile: StudentProfile;
  planId: string | null;
  applicationId: string | null;
  passport: "verified" | "review" | "rejected" | null;
  signed: boolean;
  referralStatuses: string[];
  updatedAt: string;
}): LeadStage {
  const p = x.profile;
  const idleDays = (Date.now() - new Date(x.updatedAt).getTime()) / 86_400_000;
  const r = x.referralStatuses;
  if (r.some((s) => ["enrolled", "paid", "invoiced"].includes(s))) return { key: "enrolled", label: "🎉 سجّل — تابع الفاتورة والعمولة", urgent: false };
  if (r.includes("interested")) return { key: "accepted", label: "✅ مدرسة قبلت — تابع المستندات والعربون والوصول", urgent: true };
  if (r.includes("needs_info")) return { key: "needs_info", label: "❓ مدرسة تحتاج معلومات — كلّم الطالب الآن", urgent: true };
  if (r.length) return { key: "waiting_school", label: "⏳ ننتظر رد المدارس", urgent: false };
  if (x.passport === "review") return { key: "review", label: "🔎 راجع الجواز يدويًا", urgent: true };
  if (x.passport === "verified" && !x.signed) return { key: "sign", label: "✍️ ذكّره يوقّع الاتفاقية", urgent: idleDays > 1 };
  if (x.passport === "verified" && x.signed) return { key: "send", label: "📨 جاهز — ساعده يختار المدارس ويرسل", urgent: true };
  if (x.planId && !referralReady(p).missing.length) return { key: "passport", label: "🛂 ذكّره يرفع الجواز", urgent: idleDays > 1 };
  if (x.planId && (p.email || p.whatsapp)) return { key: "complete", label: `🧩 ناقص: ${referralReady(p).missing.join("، ")}`, urgent: false };
  if (x.planId) return { key: "contact", label: "📇 عنده خطة بدون تواصل", urgent: false };
  if (p.email || p.whatsapp) return { key: "no_plan", label: "💬 عندنا تواصله بدون خطة — اتصل به", urgent: true };
  return { key: "browsing", label: "👀 يتصفح فقط", urgent: false };
}

export type Suggestion = { nextAction: string; whatsapp: string; emailSubject: string; emailBody: string };

/** AI-drafted follow-up for one lead, in the student's language. */
export async function suggestReply(sessionId: string, stageLabel: string): Promise<Suggestion> {
  const [s] = await db.select().from(advisorSessions).where(eq(advisorSessions.id, sessionId)).limit(1);
  if (!s) throw new Error("not_found");
  const lang = s.lang === "en" ? "English" : "Arabic";
  const msgs = (s.messages as Anthropic.MessageParam[]) ?? [];
  const lines: string[] = [];
  for (const m of msgs.slice(-14)) {
    if (typeof m.content === "string") lines.push(`${m.role === "user" ? "Student" : "Nino"}: ${m.content}`);
    else for (const b of m.content) if (b.type === "text" && b.text.trim()) lines.push(`${m.role === "user" ? "Student" : "Nino"}: ${b.text}`);
  }
  const planUrl = s.planId ? `${SITE_URL}/plan/${s.planId}` : null;

  const client = new Anthropic({ maxRetries: 1, timeout: 40_000 });
  const msg = await client.messages.create({
    model: process.env.ADVISOR_MODEL || "claude-sonnet-5-5",
    max_tokens: 900,
    thinking: { type: "between_tools" } as unknown as Anthropic.ThinkingConfigParam,
    messages: [
      {
        role: "user",
        content: `You help Ahmed, founder of Nino Education (free service placing students in SACAA flight schools in South Africa; schools pay Nino), follow up with a lead.

Lead profile: ${JSON.stringify(s.profile)}
Readiness score: ${s.score}/100 (${s.tier})
Where they are: ${stageLabel}
Plan page: ${planUrl ?? "none yet"}
Last messages with the AI advisor:
${lines.join("\n").slice(-6000) || "(none)"}

Write a short, warm, human follow-up from Ahmed in ${lang}, moving them to the ONE next step. Use their first name. No hype, no invented prices or promises. Mention the plan page link if they have one.

Reply with ONLY JSON:
{"next_action": "one short line in Arabic telling Ahmed what to do", "whatsapp": "2-4 sentence WhatsApp message", "email_subject": "short subject", "email_body": "3-6 sentence email body, plain text"}`,
      },
    ],
  });
  const text = msg.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  const j = (() => {
    try {
      return JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    } catch {
      return {};
    }
  })();
  return {
    nextAction: String(j.next_action ?? "").slice(0, 300),
    whatsapp: String(j.whatsapp ?? "").slice(0, 1500),
    emailSubject: String(j.email_subject ?? "").slice(0, 150),
    emailBody: String(j.email_body ?? "").slice(0, 3000),
  };
}

/** Send a team message to the student by email and show it on their plan page. */
export async function sendTeamMessage(sessionId: string, subject: string, body: string) {
  const [s] = await db.select().from(advisorSessions).where(eq(advisorSessions.id, sessionId)).limit(1);
  const p = (s?.profile as StudentProfile) ?? {};
  if (!s || !p.email) return { sent: false, error: "no_email" };
  const lang = s.lang === "en" ? "en" : "ar";
  const r = await sendEmail({
    to: p.email,
    subject,
    react: StudentNoticeEmail({
      lang,
      title: subject,
      body,
      ctaUrl: s.planId ? `${SITE_URL}/plan/${s.planId}` : `${SITE_URL}${lang === "en" ? "/en" : ""}/consultation`,
      ctaLabel: s.planId ? (lang === "ar" ? "افتح خطتك" : "Open your plan") : lang === "ar" ? "احجز مكالمة" : "Book a call",
    }),
  });
  if (r.sent && s.applicationId) {
    await db.insert(applicationEvents).values({
      id: randomUUID(),
      applicationId: s.applicationId,
      type: "notice:team",
      message: `${subject} — ${body}`,
      createdAt: new Date().toISOString(),
    });
  }
  return r;
}

/** Plan facts the admin needs per lead. */
export async function leadFacts(planIds: string[]) {
  if (!planIds.length) return new Map<string, { signed: boolean; referralStatuses: string[] }>();
  const [plans, refs] = await Promise.all([
    db.select({ id: pilotPlans.id, signed: pilotPlans.studentSignedAt }).from(pilotPlans).where(inArray(pilotPlans.id, planIds)),
    db.select({ planId: referrals.planId, status: referrals.status }).from(referrals).where(inArray(referrals.planId, planIds)),
  ]);
  const set = new Set(planIds);
  const map = new Map<string, { signed: boolean; referralStatuses: string[] }>();
  for (const p of plans) if (set.has(p.id)) map.set(p.id, { signed: Boolean(p.signed), referralStatuses: [] });
  for (const r of refs) map.get(r.planId)?.referralStatuses.push(r.status);
  return map;
}
