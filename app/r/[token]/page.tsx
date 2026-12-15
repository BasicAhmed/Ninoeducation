import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { applications, flightSchools, referrals, studentDocuments } from "@/db/schema";
import { getPlan } from "@/lib/advisor/plans";
import { readiness } from "@/lib/advisor/profile";
import { referralFacts } from "@/lib/advisor/referrals";
import { cheapestFit } from "@/lib/advisor/matching";
import { notifyStudent } from "@/lib/advisor/notify";
import type { PassportChecks } from "@/lib/advisor/passport";
import { ReferralResponse } from "@/components/advisor/ReferralResponse";
import { agreementClauses } from "@/lib/advisor/agreement";
import { WHATSAPP_NUMBER } from "@/lib/constants";
import { recordSignals } from "@/lib/school-ops/signals";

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
  if (!ref.viewedAt) await recordSignals([school.slug], "referral_viewed", { planId: ref.planId, verified: true, country: plan.profile.country });
  if (!ref.viewedAt) await notifyStudent(ref.planId, "school_viewed", { school: plan.lang === "ar" ? school.nameAr : school.nameEn || school.nameAr });
  const [doc] = await db.select().from(studentDocuments).where(eq(studentDocuments.planId, ref.planId)).limit(1);
  const facts = referralFacts(plan.profile, ref.referenceCode ?? "", readiness(plan.profile, await cheapestFit(plan.profile)).score, (doc?.checks as PassportChecks) ?? null, plan.studentSignedAt);
  const commitmentAt = (plan.sendCommitment as { at?: string } | null)?.at ?? null;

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
    ["Student agreement", facts.studentSignedAt ? `Signed with Nino ✓ (${facts.studentSignedAt.slice(0, 10)})` : "—"],
    ["Seriousness declaration", commitmentAt ? `Funds ready, will enrol on time, replies within 48 h ✓ (${commitmentAt.slice(0, 10)})` : "—"],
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

        {!accepted && (
          <p className="mt-6 rounded-2xl bg-white p-5 text-sm">
            Referral fee for this student: <strong className="text-nino-orange">{ref.commissionPct}% of the first tuition payment</strong> (not the
            deposit), only if they enrol. Sign the agreement below to see their contact details.
          </p>
        )}

        {accepted && app ? (
          <section className="mt-6 rounded-2xl bg-nino-ink p-6 text-white">
            <h2 className="font-display text-xl">Student contact</h2>
            <p className="mt-1 text-sm text-white/60">
              Agreement signed by {ref.termsAcceptedBy}
              {ref.signerRole ? `, ${ref.signerRole}` : ""} on {new Date(ref.termsAcceptedAt!).toUTCString()}.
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
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {ref.signaturePng && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={ref.signaturePng} alt="Signature" className="h-14 rounded-lg bg-white px-2" />
              )}
              <a href={`/r/${token}/agreement`} className="rounded-full bg-nino-orange px-5 py-2.5 text-sm font-medium">
                Download signed agreement (PDF)
              </a>
            </div>
            {ref.agreementHash && <p className="mt-3 break-all font-mono text-[10px] text-white/40">SHA-256 {ref.agreementHash}</p>}
            <p className="mt-4 text-xs text-white/60">
              Please quote {facts.referenceCode} in all communication. Questions: WhatsApp +{WHATSAPP_NUMBER}.
            </p>
          </section>
        ) : (
          <ReferralResponse token={token} status={ref.status} clauses={agreementClauses({ schoolName: school.nameEn || school.nameAr, referenceCode: facts.referenceCode, commissionPct: ref.commissionPct })} />
        )}
      </div>
    </main>
  );
}
