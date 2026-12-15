import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { flightSchools, referrals } from "@/db/schema";
import { EMPTY_STATS, marketStats, monthLabel, monthRange, previousMonth, statsBySchool } from "@/lib/school-ops/signals";
import { COUNTRIES } from "@/lib/countries";
import { SchoolPortalForm } from "@/components/SchoolPortalForm";

// A flight school's private dashboard, linked from every report and
// campaign email: demand numbers, its referrals, and a form to keep
// fees, intake and admissions email current.

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false }, title: "School dashboard — Nino Education" };

const STATUS: Record<string, string> = {
  sent: "Waiting for you",
  pending_email: "Waiting for you",
  viewed: "Viewed",
  interested: "Accepted",
  needs_info: "Needs info",
  declined: "Declined",
  enrolled: "Enrolled",
  invoiced: "Invoiced",
  paid: "Paid",
};

export default async function SchoolPortal({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(token)) notFound();
  const [school] = await db.select().from(flightSchools).where(eq(flightSchools.portalToken, token)).limit(1);
  if (!school) notFound();

  const now = new Date();
  const thisMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const last = previousMonth(now);
  const cur = monthRange(thisMonth);
  const prev = monthRange(last);
  const [curStats, prevStats, market, refs] = await Promise.all([
    statsBySchool(cur.from, cur.to),
    statsBySchool(prev.from, prev.to),
    marketStats(prev.from, cur.to),
    db.select().from(referrals).where(eq(referrals.schoolId, school.id)).orderBy(desc(referrals.sentAt)).limit(30),
  ]);
  const c = curStats.get(school.slug) ?? EMPTY_STATS;
  const p = prevStats.get(school.slug) ?? EMPTY_STATS;
  const name = school.nameEn || school.nameAr;
  const country = (code: string) => COUNTRIES.find((x) => x.code === code)?.nameEn ?? code;

  const rows: [string, number, number][] = [
    ["Profile views", c.profileViews, p.profileViews],
    ["AI advisor matches", c.matched, p.matched],
    ["Shortlisted in Pilot Plans", c.inPlans, p.inPlans],
    ["Passport-verified students", c.verifiedInterested, p.verifiedInterested],
    ["Referrals sent to you", c.referrals, p.referrals],
    ["Enrolled", c.enrolled, p.enrolled],
  ];

  return (
    <main className="min-h-screen bg-nino-cream px-5 py-12 sm:px-6" dir="ltr" lang="en">
      <div className="mx-auto max-w-3xl">
        <p className="font-mono text-xs uppercase tracking-widest text-nino-orange">Nino Education · School dashboard</p>
        <h1 className="mt-2 font-display text-3xl">{name}</h1>
        <p className="mt-2 text-sm text-nino-ink/60">
          Fees last confirmed {new Date(school.lastPricingUpdate).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
        </p>

        <section className="mt-8 overflow-hidden rounded-2xl bg-white">
          <table className="w-full text-sm">
            <thead className="bg-nino-ink text-white">
              <tr>
                <th className="px-4 py-3 text-start font-medium">Student demand</th>
                <th className="px-4 py-3 text-end font-medium">{monthLabel(thisMonth)}</th>
                <th className="px-4 py-3 text-end font-medium">{monthLabel(last)}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-nino-line">
              {rows.map(([k, a, b]) => (
                <tr key={k}>
                  <td className="px-4 py-3 text-nino-ink/70">{k}</td>
                  <td className="px-4 py-3 text-end font-display text-lg">{a}</td>
                  <td className="px-4 py-3 text-end text-nino-ink/55">{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        {(c.countries.length > 0 || p.countries.length > 0) && (
          <p className="mt-3 text-sm text-nino-ink/60">
            Interested students from: {[...new Set([...c.countries, ...p.countries].map((x) => country(x.code)))].join(", ")}
          </p>
        )}
        {market.students > 0 && (
          <p className="mt-2 text-sm text-nino-ink/60">
            Across Nino since {monthLabel(last)}: {market.students} Pilot Plans, {market.verified} verified passports, {market.cplShare}% aiming for a full CPL
            {market.avgBudget ? `, average budget $${market.avgBudget.toLocaleString("en-US")}` : ""}.
          </p>
        )}

        {refs.length > 0 && (
          <section className="mt-10">
            <h2 className="font-display text-2xl">Your referrals</h2>
            <div className="mt-4 divide-y divide-nino-line rounded-2xl bg-white">
              {refs.map((r) => (
                <a key={r.id} href={`/r/${r.token}`} className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-nino-cream/60">
                  <span className="font-mono">{r.referenceCode ?? r.id.slice(0, 8)}</span>
                  <span className="text-nino-ink/55">{r.sentAt.slice(0, 10)}</span>
                  <span className="rounded-full bg-nino-cream px-3 py-1 text-xs">{STATUS[r.status] ?? r.status}</span>
                </a>
              ))}
            </div>
          </section>
        )}

        <section className="mt-10">
          <h2 className="font-display text-2xl">Your details on Nino</h2>
          <p className="mt-1 text-sm text-nino-ink/60">Students compare schools by these numbers before shortlisting. Changes go live immediately.</p>
          <div className="mt-4">
            <SchoolPortalForm
              token={token}
              values={{
                priceMinUsd: school.priceMinUsd,
                priceMaxUsd: school.priceMaxUsd,
                durationMonthsMin: school.durationMonthsMin,
                durationMonthsMax: school.durationMonthsMax,
                nextIntakeDate: school.nextIntakeDate,
                seatsAvailable: school.seatsAvailable,
                contactEmail: school.contactEmail,
                contactName: school.contactName,
                phone: school.phone,
                websiteUrl: school.websiteUrl,
                hasAccommodation: school.hasAccommodation,
              }}
            />
          </div>
        </section>

        <p className="mt-10 text-center text-xs text-nino-ink/45">
          Nino is free for your school: commission applies only to the first tuition payment of students who enrol through Nino, never to deposits.{" "}
          <a href={`/s/${token}/unsubscribe`} className="underline">
            Email preferences
          </a>
        </p>
      </div>
    </main>
  );
}
