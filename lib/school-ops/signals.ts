import { randomUUID } from "crypto";
import { and, gte, lt, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { schoolSignals } from "@/db/schema";

export type SignalKind = "profile_view" | "matched" | "in_plan" | "referral_sent" | "referral_viewed" | "enrolled";

/** Record demand for one or more schools. Never throws: signals are best-effort. */
export async function recordSignals(
  slugs: string[],
  kind: SignalKind,
  meta: { planId?: string | null; verified?: boolean; country?: string | null } = {},
) {
  const unique = [...new Set(slugs.filter(Boolean))];
  if (!unique.length) return;
  const now = new Date().toISOString();
  try {
    await db.insert(schoolSignals).values(
      unique.map((schoolSlug) => ({
        id: randomUUID(),
        schoolSlug,
        kind,
        planId: meta.planId ?? null,
        verified: Boolean(meta.verified),
        country: meta.country ?? null,
        createdAt: now,
      })),
    );
  } catch (err) {
    console.error("[signals] insert failed:", err);
  }
}

export type SchoolStats = {
  profileViews: number;
  matched: number;
  inPlans: number;
  verifiedInterested: number; // distinct passport-verified students who matched/shortlisted
  referrals: number;
  referralViews: number;
  enrolled: number;
  countries: { code: string; n: number }[];
};

export const EMPTY_STATS: SchoolStats = { profileViews: 0, matched: 0, inPlans: 0, verifiedInterested: 0, referrals: 0, referralViews: 0, enrolled: 0, countries: [] };

/** Per-school counts for a period [from, to). */
export async function statsBySchool(from: string, to: string): Promise<Map<string, SchoolStats>> {
  const rows = await db
    .select({
      slug: schoolSignals.schoolSlug,
      kind: schoolSignals.kind,
      // One student matched five times in a chat counts once.
      n: sql<number>`count(distinct coalesce(${schoolSignals.planId}, ${schoolSignals.id}))::int`,
      verifiedStudents: sql<number>`count(distinct ${schoolSignals.planId}) filter (where ${schoolSignals.verified})::int`,
    })
    .from(schoolSignals)
    .where(and(gte(schoolSignals.createdAt, from), lt(schoolSignals.createdAt, to)))
    .groupBy(schoolSignals.schoolSlug, schoolSignals.kind);

  const countries = await db
    .select({ slug: schoolSignals.schoolSlug, code: schoolSignals.country, n: sql<number>`count(distinct coalesce(${schoolSignals.planId}, ${schoolSignals.id}))::int` })
    .from(schoolSignals)
    .where(and(gte(schoolSignals.createdAt, from), lt(schoolSignals.createdAt, to), sql`${schoolSignals.country} is not null`, sql`${schoolSignals.kind} <> 'profile_view'`))
    .groupBy(schoolSignals.schoolSlug, schoolSignals.country);

  const map = new Map<string, SchoolStats>();
  const get = (slug: string) => {
    if (!map.has(slug)) map.set(slug, { ...EMPTY_STATS, countries: [] });
    return map.get(slug)!;
  };
  for (const r of rows) {
    const s = get(r.slug);
    if (r.kind === "profile_view") s.profileViews += r.n;
    if (r.kind === "matched") s.matched += r.n;
    if (r.kind === "in_plan") s.inPlans += r.n;
    if (r.kind === "referral_sent") s.referrals += r.n;
    if (r.kind === "referral_viewed") s.referralViews += r.n;
    if (r.kind === "enrolled") s.enrolled += r.n;
    if (r.kind === "matched" || r.kind === "in_plan") s.verifiedInterested = Math.max(s.verifiedInterested, r.verifiedStudents);
  }
  for (const c of countries) if (c.code) get(c.slug).countries.push({ code: c.code, n: c.n });
  for (const s of map.values()) s.countries.sort((a, b) => b.n - a.n).splice(5);
  return map;
}

/** Whole-market numbers for the same period (what all students looked for). */
export async function marketStats(from: string, to: string) {
  const [row] = await db.execute<{ students: number; verified: number; avg_budget: number | null; cpl: number }>(sql`
    select count(*)::int as students,
           count(*) filter (where (profile->>'passportVerified')::boolean)::int as verified,
           round(avg(nullif(profile->>'budgetUsd','')::numeric))::int as avg_budget,
           count(*) filter (where profile->>'licenceGoal' in ('CPL','CPL_IR','ATPL_INTEGRATED'))::int as cpl
    from pilot_plans where created_at >= ${from} and created_at < ${to}`);
  const top = await db.execute<{ code: string; n: number }>(sql`
    select profile->>'country' as code, count(*)::int as n from pilot_plans
    where created_at >= ${from} and created_at < ${to} and profile->>'country' is not null
    group by 1 order by 2 desc limit 5`);
  return {
    students: Number(row?.students ?? 0),
    verified: Number(row?.verified ?? 0),
    avgBudget: row?.avg_budget ? Number(row.avg_budget) : null,
    cplShare: row?.students ? Math.round((Number(row.cpl) / Number(row.students)) * 100) : 0,
    topCountries: [...top].map((r) => ({ code: r.code, n: Number(r.n) })),
  };
}

/** [from, to) ISO strings for a calendar month, e.g. "2026-11". */
export function monthRange(period: string) {
  const [y, m] = period.split("-").map(Number);
  return { from: new Date(Date.UTC(y, m - 1, 1)).toISOString(), to: new Date(Date.UTC(y, m, 1)).toISOString() };
}

export function previousMonth(d = new Date()) {
  const p = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1));
  return `${p.getUTCFullYear()}-${String(p.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(period: string) {
  const { from } = monthRange(period);
  return new Date(from).toLocaleString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
}
