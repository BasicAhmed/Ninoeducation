import { randomBytes, randomUUID } from "crypto";
import { and, eq, gte, inArray, isNotNull, lt, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { advisorSessions, flightSchools, pilotPlans, referrals, schoolCampaigns, schoolEmails, studentDocuments } from "@/db/schema";
import { sendEmail } from "@/lib/email";
import { ADMIN_NOTIFICATION_EMAIL, SITE_URL } from "@/lib/constants";
import { COUNTRIES } from "@/lib/countries";
import { SchoolReportEmail, type MarketNumbers, type ReportNumbers } from "@/emails/SchoolReport";
import { AdvisorAdminAlertEmail } from "@/emails/AdvisorAdminAlert";
import { EMPTY_STATS, marketStats, monthLabel, monthRange, statsBySchool, type SchoolStats } from "./signals";

// Automated school communication: monthly reports, fee/intake update
// requests when a school's info goes stale, admin-written campaigns, and
// the admin's weekly digest. Every school email is logged once per
// (school, kind, period), so a re-run never double-sends.

type School = typeof flightSchools.$inferSelect;
const DAY = 86_400_000;

const countryName = (code: string) => COUNTRIES.find((c) => c.code === code)?.nameEn ?? code;

export async function ensurePortalToken(school: Pick<School, "id" | "portalToken">) {
  if (school.portalToken) return school.portalToken;
  const token = randomBytes(18).toString("base64url");
  await db.update(flightSchools).set({ portalToken: token }).where(eq(flightSchools.id, school.id));
  return token;
}
export const portalUrl = (token: string) => `${SITE_URL}/s/${token}`;
export const unsubscribeUrl = (token: string) => `${SITE_URL}/s/${token}/unsubscribe`;

/** Schools we can email: published, has an admissions email, not opted out. */
export async function reachableSchools() {
  return db
    .select()
    .from(flightSchools)
    .where(and(eq(flightSchools.status, "published"), isNotNull(flightSchools.contactEmail), eq(flightSchools.emailOptOut, false)));
}

function toReport(s: SchoolStats): ReportNumbers {
  return { ...s, countries: s.countries.map((c) => countryName(c.code)) };
}
function toMarket(m: Awaited<ReturnType<typeof marketStats>>): MarketNumbers {
  return { ...m, topCountries: m.topCountries.map((c) => countryName(c.code)) };
}

/** Send once per (school, kind, period); returns "sent" | "skipped" | "failed". */
async function sendOnce(school: School, kind: string, period: string, subject: string, react: React.ReactElement, testTo?: string) {
  if (testTo) {
    const r = await sendEmail({ to: testTo, subject: `[TEST] ${subject}`, react, replyTo: ADMIN_NOTIFICATION_EMAIL });
    return r.sent ? "sent" : "failed";
  }
  const id = randomUUID();
  // Claim the slot first: the unique index makes concurrent runs safe.
  const claimed = await db
    .insert(schoolEmails)
    .values({ id, schoolSlug: school.slug, kind, period, subject, toEmail: school.contactEmail!, status: "sending", createdAt: new Date().toISOString() })
    .onConflictDoNothing()
    .returning({ id: schoolEmails.id });
  if (!claimed.length) return "skipped";
  const r = await sendEmail({ to: school.contactEmail!, subject, react, replyTo: ADMIN_NOTIFICATION_EMAIL });
  await db.update(schoolEmails).set({ status: r.sent ? "sent" : "failed", error: r.error ?? null }).where(eq(schoolEmails.id, id));
  if (!r.sent) await db.delete(schoolEmails).where(eq(schoolEmails.id, id)); // allow a retry later
  return r.sent ? "sent" : "failed";
}

const staleNote = (s: School) =>
  Date.now() - new Date(s.lastPricingUpdate).getTime() > 120 * DAY
    ? `Your fees on Nino were last confirmed ${new Date(s.lastPricingUpdate).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}. Students compare prices before shortlisting, so please confirm them (takes 1 minute).`
    : undefined;

// ---------------- Monthly report ----------------

export async function sendMonthlyReports(period: string, opts: { slug?: string; testTo?: string } = {}) {
  const { from, to } = monthRange(period);
  const [bySchool, market] = await Promise.all([statsBySchool(from, to), marketStats(from, to)]);
  let schools = (await reachableSchools()).filter((s) => !opts.slug || s.slug === opts.slug);
  // A test sends one sample: the school with the most demand.
  if (opts.testTo) schools = schools.sort((a, b) => (bySchool.get(b.slug)?.matched ?? 0) - (bySchool.get(a.slug)?.matched ?? 0)).slice(0, 1);
  const out = { sent: 0, skipped: 0, failed: 0 };
  for (const school of schools) {
    const stats = bySchool.get(school.slug) ?? EMPTY_STATS;
    const token = await ensurePortalToken(school);
    const name = school.nameEn || school.nameAr;
    const label = monthLabel(period);
    const headline =
      stats.verifiedInterested > 0
        ? `${stats.verifiedInterested} passport-verified ${stats.verifiedInterested === 1 ? "student" : "students"} looked at ${name}`
        : stats.matched + stats.inPlans > 0
          ? `${stats.matched + stats.inPlans} students were matched with ${name}`
          : `${market.students} students planned their pilot training on Nino`;
    const r = await sendOnce(
      school,
      "monthly_report",
      period,
      `${name}: your Nino report for ${label}`,
      SchoolReportEmail({
        schoolName: name,
        heading: headline,
        intro: `Here is how international students found and shortlisted ${name} through Nino Education in ${label}.`,
        period: label,
        stats: toReport(stats),
        market: toMarket(market),
        portalUrl: portalUrl(token),
        unsubscribeUrl: unsubscribeUrl(token),
        staleNote: staleNote(school),
      }),
      opts.testTo,
    );
    out[r]++;
  }
  return out;
}

// ---------------- Campaigns ----------------

export const CAMPAIGN_TEMPLATES = {
  demand: {
    label: "طلب الطلاب (أرقام حقيقية)",
    subject: "{verified} passport-verified students are looking at flight schools — is {school} ready?",
    body: `Hello {school} admissions team,

In {month}, {students} international students built a Pilot Plan with Nino Education's AI advisor, and {verified} of them have already verified their passport. Most come from the Middle East, Africa and South Asia and are aiming for a full CPL.

{school} appeared in {schoolMatches} of those matches. Students see your fees, next intake and accommodation when they compare, so accurate details win the shortlist.

Nino is free for students and for you: you only pay a commission on the first tuition payment of students who actually enrol through us. Never on deposits.

Please take one minute to confirm your details on your private dashboard below.`,
  },
  info_update: {
    label: "طلب تحديث الأسعار والمواعيد",
    subject: "Please confirm {school}'s 2027 fees and next intake",
    body: `Hello {school} team,

Students on Nino compare schools by total cost and start date before they shortlist. We want {school} to be shown with the right numbers.

Could you confirm your current CPL programme fees, next intake date and admissions email on your private dashboard? It takes about a minute and updates the site instantly.

Thank you.`,
  },
  intro: {
    label: "تعريف بنينو وشراكة",
    subject: "Free verified student referrals for {school}",
    body: `Hello {school} admissions team,

Nino Education helps international students (mainly from the Gulf, North Africa and India) choose and enrol in SACAA flight schools. Our AI advisor builds each student a Pilot Plan, verifies their passport and budget, and only then introduces them to schools that fit.

For {school} this means pre-qualified students with a verified passport, a realistic budget and a signed commitment, sent straight to your admissions inbox.

There is no cost to join. Our commission is a percentage of the first tuition payment of students who enrol through us, never the registration deposit, and you see the exact rate on each referral before accepting.

Your school's dashboard is below.`,
  },
  custom: { label: "رسالة حرة", subject: "", body: "" },
} as const;
export type CampaignTemplate = keyof typeof CAMPAIGN_TEMPLATES;

function fill(text: string, vars: Record<string, string | number>) {
  return text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

export async function campaignVars(period: string) {
  const { from, to } = monthRange(period);
  const [bySchool, market] = await Promise.all([statsBySchool(from, to), marketStats(from, to)]);
  return { bySchool, market, month: monthLabel(period) };
}

export async function sendCampaign(input: { template: CampaignTemplate; subject: string; body: string; period: string; testTo?: string; includeStats?: boolean }) {
  const { bySchool, market, month } = await campaignVars(input.period);
  const campaignId = input.testTo ? "test" : randomUUID();
  const schools = await reachableSchools();
  const out = { sent: 0, skipped: 0, failed: 0, total: schools.length };
  for (const school of input.testTo ? schools.slice(0, 1) : schools) {
    const s = bySchool.get(school.slug) ?? EMPTY_STATS;
    const name = school.nameEn || school.nameAr;
    const vars = { school: name, month, students: market.students, verified: market.verified, schoolMatches: s.matched + s.inPlans, schoolViews: s.profileViews };
    const token = await ensurePortalToken(school);
    const subject = fill(input.subject, vars);
    const r = await sendOnce(
      school,
      "campaign",
      campaignId,
      subject,
      SchoolReportEmail({
        schoolName: name,
        heading: subject,
        body: fill(input.body, vars),
        stats: input.includeStats ? toReport(s) : undefined,
        market: toMarket(market),
        portalUrl: portalUrl(token),
        unsubscribeUrl: unsubscribeUrl(token),
        ctaLabel: "Confirm your details",
        staleNote: staleNote(school),
      }),
      input.testTo,
    );
    out[r]++;
  }
  if (!input.testTo) {
    await db.insert(schoolCampaigns).values({
      id: campaignId,
      template: input.template,
      subject: input.subject,
      body: input.body,
      sentCount: out.sent,
      createdAt: new Date().toISOString(),
    });
  }
  return out;
}

// ---------------- Stale info requests ----------------

/** Schools whose fees are older than 120 days get one update request per quarter. */
export async function sendStaleInfoRequests(limit = 10) {
  const quarter = (() => {
    const d = new Date();
    return `${d.getUTCFullYear()}-Q${Math.floor(d.getUTCMonth() / 3) + 1}`;
  })();
  const cutoff = new Date(Date.now() - 120 * DAY).toISOString();
  const schools = (await reachableSchools()).filter((s) => s.lastPricingUpdate < cutoff).slice(0, limit);
  let sent = 0;
  for (const school of schools) {
    const name = school.nameEn || school.nameAr;
    const token = await ensurePortalToken(school);
    const r = await sendOnce(
      school,
      "info_request",
      quarter,
      `Please confirm ${name}'s current fees and next intake`,
      SchoolReportEmail({
        schoolName: name,
        heading: "Are your fees and intake dates still right?",
        body: `Students on Nino compare schools by total cost and start date before shortlisting.\n\nPlease confirm ${name}'s current CPL fees, next intake and admissions email. It takes a minute and the site updates instantly.`,
        portalUrl: portalUrl(token),
        unsubscribeUrl: unsubscribeUrl(token),
        ctaLabel: "Confirm in 1 minute",
        staleNote: staleNote(school),
      }),
    );
    if (r === "sent") sent++;
  }
  return sent;
}

// ---------------- Admin weekly digest ----------------

export async function sendAdminDigest() {
  const since = new Date(Date.now() - 7 * DAY).toISOString();
  const count = async (q: Promise<{ n: number }[]>) => Number((await q)[0]?.n ?? 0);
  const n = sql<number>`count(*)::int`;
  const [plans, verified, hot, refsSent, refsAccepted, enrolled, reviews, unanswered, noEmail, stale, commission] = await Promise.all([
    count(db.select({ n }).from(pilotPlans).where(gte(pilotPlans.createdAt, since))),
    count(db.select({ n }).from(studentDocuments).where(and(gte(studentDocuments.createdAt, since), eq(studentDocuments.status, "verified")))),
    count(db.select({ n }).from(advisorSessions).where(and(gte(advisorSessions.updatedAt, since), eq(advisorSessions.tier, "hot")))),
    count(db.select({ n }).from(referrals).where(gte(referrals.sentAt, since))),
    count(db.select({ n }).from(referrals).where(and(gte(referrals.updatedAt, since), inArray(referrals.status, ["interested", "enrolled"])))),
    count(db.select({ n }).from(referrals).where(and(gte(referrals.updatedAt, since), eq(referrals.status, "enrolled")))),
    count(db.select({ n }).from(studentDocuments).where(eq(studentDocuments.status, "review"))),
    count(db.select({ n }).from(referrals).where(and(inArray(referrals.status, ["sent", "viewed"]), lt(referrals.sentAt, new Date(Date.now() - 3 * DAY).toISOString())))),
    count(db.select({ n }).from(flightSchools).where(and(eq(flightSchools.status, "published"), sql`${flightSchools.contactEmail} is null`))),
    count(db.select({ n }).from(flightSchools).where(and(eq(flightSchools.status, "published"), lt(flightSchools.lastPricingUpdate, new Date(Date.now() - 120 * DAY).toISOString())))),
    db.select({ n: sql<number>`coalesce(sum(${referrals.commissionUsd}),0)::int` }).from(referrals).where(inArray(referrals.status, ["enrolled", "invoiced"])),
  ]);
  return sendEmail({
    to: ADMIN_NOTIFICATION_EMAIL,
    subject: `📊 نينو أسبوعيًا: ${plans} خطة · ${verified} جواز موثّق · ${refsSent} إحالة`,
    react: AdvisorAdminAlertEmail({
      title: "ملخص الأسبوع",
      lines: [
        ["خطط طيار جديدة", String(plans)],
        ["جوازات موثّقة", String(verified)],
        ["طلاب ساخنون نشطون", String(hot)],
        ["إحالات أُرسلت", String(refsSent)],
        ["مدارس قبلت / مهتمة", String(refsAccepted)],
        ["تسجيلات", String(enrolled)],
        ["عمولات مستحقة (لم تُدفع)", `$${Number(commission[0]?.n ?? 0).toLocaleString("en-US")}`],
        ["⚠️ جوازات تنتظر مراجعتك", String(reviews)],
        ["⚠️ إحالات بلا رد منذ 3 أيام", String(unanswered)],
        ["⚠️ مدارس بدون إيميل", String(noEmail)],
        ["⚠️ مدارس أسعارها قديمة", String(stale)],
      ],
      ctaUrl: `${SITE_URL}/admin`,
      ctaLabel: "افتح لوحة التحكم",
    }),
  });
}
