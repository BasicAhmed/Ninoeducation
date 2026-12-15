import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { applications, flightSchools, referrals, studentDocuments } from "@/db/schema";
import { getPlan } from "@/lib/advisor/plans";
import { readiness } from "@/lib/advisor/profile";
import { referralFacts } from "@/lib/advisor/referrals";
import { cheapestFit } from "@/lib/advisor/matching";
import type { PassportChecks } from "@/lib/advisor/passport";
import { ReferralResponse } from "@/components/advisor/ReferralResponse";
import { WHATSAPP_NUMBER } from "@/lib/constants";

// A school's private page for one referral. English only. Contact
// details appear only after the school accepts the referral terms.

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false }, title: "Student referral — Nino Education" };

export default async function ReferralPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9]{20,40}$/.test(token)) notFound();
  const [ref] = await db.select().from(referrals).where(eq(referrals.token, token)).limit(1);
  if (!ref) notFound();

  if (!ref.viewedAt) {
    await db
      .update(referrals)
      .set({ viewedAt: new Date().toISOString(), status: ref.status === "sent" ? "viewed" : ref.status })
      .where(eq(referrals.id, ref.id));
  }

  const [school] = await db.select().from(flightSchools).where(eq(flightSchools.id, ref.schoolId));
  const plan = await getPlan(ref.planId);
  if (!plan || !school) notFound();
  const [doc] = await db.select().from(studentDocuments).where(eq(studentDocuments.planId, ref.planId)).limit(1);
  const facts = referralFacts(plan.profile, ref.referenceCode ?? "", readiness(plan.profile, await cheapestFit(plan.profile)).score, (doc?.checks as PassportChecks) ?? null);

  const accepted = Boolean(ref.termsAcceptedAt);
  const [app] = accepted && ref.applicationId ? await db.select().from(applications).where(eq(applications.id, ref.applicationId)) : [];

  const rows: [string, string][] = [
    ["Reference", facts.referenceCode],
    ["Student", accepted && app ? app.fullName : facts.firstName],
    ["Nationality", facts.nationality],
    ["Age", facts.age ? String(facts.age) : "—"],
    ["Programme", facts.goal],
    ["Current level", facts.currentLevel],
    ["Training budget", facts.budget],
    ["Funding", facts.funding],
    ["English", facts.english],
    ["Medical (self-reported)", facts.medical],
    ["Wants to start", facts.start],
    ["Needs accommodation", facts.accommodation],
    ["Passport", facts.passportVerified ? `Verified by Nino ✓${facts.passportValidUntil ? ` · valid until ${facts.passportValidUntil}` : ""}` : "Not verified"],
    ["Nino readiness score", `${facts.readiness}/100`],
  ];

  return (
    <main className="min-h-screen bg-nino-cream px-5 py-12 sm:px-6" dir="ltr" lang="en">
      <div className="mx-auto max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-widest text-nino-orange">Nino Education · Student referral</p>
        <h1 className="mt-2 font-display text-3xl">
          {facts.firstName} chose {school.nameEn || school.nameAr}
        </h1>
        <p className="mt-2 text-nino-ink/70">Referred {new Date(ref.sentAt).toUTCString().slice(5, 16)} · {facts.referenceCode}</p>

        <dl className="mt-8 divide-y divide-nino-line rounded-2xl bg-white px-5">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-3 text-sm">
              <dt className="text-nino-ink/55">{k}</dt>
              <dd className="text-end font-medium">{v}</dd>
            </div>
          ))}
        </dl>

        <section className="mt-6 rounded-2xl bg-white p-5 text-sm leading-relaxed">
          <h2 className="font-semibold">Referral terms</h2>
          <p className="mt-2 text-nino-ink/75">
            Referral fee for this student: <strong className="text-nino-orange">{ref.commissionPct}% of the first tuition payment</strong> (excluding
            any registration or application deposit), payable to Nino Education within 30 days of that payment. The fee applies if this student
            enrols at your school within 24 months of this referral ({facts.referenceCode}), whether they contact you through Nino or directly.
            No fee is due if the student does not enrol.
          </p>
        </section>

        {accepted && app ? (
          <section className="mt-6 rounded-2xl bg-nino-ink p-6 text-white">
            <h2 className="font-display text-xl">Student contact</h2>
            <p className="mt-1 text-sm text-white/60">
              Terms accepted by {ref.termsAcceptedBy} on {new Date(ref.termsAcceptedAt!).toUTCString()}.
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-white/60">Name</dt>
                <dd>{app.fullName}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-white/60">Email</dt>
                <dd>
                  <a href={`mailto:${app.email}`} className="underline">{app.email}</a>
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-white/60">WhatsApp</dt>
                <dd>
                  <a href={`https://wa.me/${(app.whatsapp ?? app.phone).replace(/\D/g, "")}`} className="underline">{app.whatsapp ?? app.phone}</a>
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-xs text-white/60">
              Please quote {facts.referenceCode} in all communication. Questions: WhatsApp +{WHATSAPP_NUMBER}.
            </p>
          </section>
        ) : (
          <ReferralResponse token={token} status={ref.status} />
        )}
      </div>
    </main>
  );
}
