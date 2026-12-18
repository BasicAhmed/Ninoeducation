import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { Check, Download, MessageCircle, Phone } from "lucide-react";
import { db } from "@/db/client";
import { applications, referrals, studentDocuments } from "@/db/schema";
import { studentClauses } from "@/lib/advisor/agreement";
import { planUpdates } from "@/lib/advisor/notify";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ensureInviteCode, getPlan } from "@/lib/advisor/plans";
import { readiness, referralReady } from "@/lib/advisor/profile";
import { cheapestFit } from "@/lib/advisor/matching";
import { PassportUpload } from "@/components/advisor/PassportUpload";
import type { PassportChecks } from "@/lib/advisor/passport";
import { SendToSchools } from "@/components/advisor/SendToSchools";
import { ParentInvite } from "@/components/advisor/ParentInvite";
import { InviteFriends } from "@/components/advisor/InviteFriends";
import { AfterAcceptance } from "@/components/advisor/AfterAcceptance";
import { OfferCheckCard } from "@/components/OfferCheckCard";
import { FreeServices } from "@/components/FreeServices";
import { egyptOfferCheck } from "@/lib/offers";
import { getPublishedSchools } from "@/lib/schools";
import { ACCEPTED, fileKindsFor, type AfterAcceptance as AfterData } from "@/lib/advisor/after";
import { planFiles } from "@/db/schema";
import { REWARD_USD, inviteStats } from "@/lib/advisor/rewards";
import { sendBlocks, schoolAffordable } from "@/lib/advisor/serious";
import { OpenAdvisorButton } from "@/components/advisor/OpenAdvisorButton";
import { isLocal, zar } from "@/lib/currency";
import { SITE_URL } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false }, title: "Pilot Plan — Nino Education" };

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

const T = {
  ar: {
    kicker: "خطة الطيار",
    pdf: "تحميل PDF",
    share: "أرسلها لأهلك",
    shareText: (n: string, url: string) => `هذه خطة الطيار الخاصة بي من نينو إديوكيشن: المدارس المناسبة، التكلفة الكاملة والجدول الزمني ✈️\n${url}\n— ${n}`,
    call: "احجز مكالمة مجانية",
    journey: "رحلتك",
    updates: "آخر التحديثات",
    stages: ["الخطة جاهزة", "التسجيل", "توثيق الجواز", "توقيع الاتفاقية", "إرسال للمدارس", "رد المدرسة", "التسجيل في المدرسة"],
    schools: "المدارس المناسبة لك",
    from: "من",
    months: "شهر",
    housing: "سكن متاح",
    view: "صفحة المدرسة",
    budget: "ميزانيتك الكاملة",
    tuition: "رسوم التدريب",
    housingCost: "السكن",
    living: "المعيشة",
    extras: "التأشيرة والفحص الطبي والمصاريف",
    extrasLocal: "الفحص الطبي والاختبارات والمواد",
    parentsTextLocal:
      "نينو إديوكيشن خدمة مجانية للطالب؛ المدرسة هي التي تدفع لنا. نرشح المدارس حسب احتياج ابنك وميزانيته، ونتابع معه من التقديم حتى التسجيل.",
    total: "الإجمالي التقديري",
    next: "خطواتك القادمة",
    finish: "أكمل ملفك مع نينو",
    finishText: "باقي معلومات بسيطة ونقدر نرسل ملفك للمدارس:",
    finishBtn: "أكمل المحادثة",
    parents: "لولي الأمر",
    parentsText:
      "نينو إديوكيشن خدمة مجانية للطالب؛ المدرسة هي التي تدفع لنا. نرشح المدارس حسب احتياج ابنك وميزانيته، ونتابع معه القبول والتأشيرة والوصول. تواصل معنا مباشرة لأي سؤال.",
    missing: {
      name: "الاسم", email: "الإيميل", whatsapp: "واتساب", country: "البلد", age: "العمر", licenceGoal: "الرخصة المطلوبة",
      budgetUsd: "الميزانية", funding: "مصدر التمويل", english: "مستوى الإنجليزية", medical: "الحالة الطبية", startMonths: "موعد البدء",
    } as Record<string, string>,
  },
  en: {
    kicker: "Pilot Plan",
    pdf: "Download PDF",
    share: "Send to your family",
    shareText: (n: string, url: string) => `Here's my Pilot Plan from Nino Education: matched schools, full cost and timeline ✈️\n${url}\n— ${n}`,
    call: "Book a free call",
    journey: "Your journey",
    updates: "Latest updates",
    stages: ["Plan ready", "Registered", "Passport verified", "Agreement signed", "Sent to schools", "School response", "Enrolled"],
    schools: "Schools that fit you",
    from: "From",
    months: "months",
    housing: "Housing available",
    view: "School page",
    budget: "Your full budget",
    tuition: "Training fees",
    housingCost: "Housing",
    living: "Living costs",
    extras: "Visa, medical and admin",
    extrasLocal: "Medical, exams and materials",
    parentsTextLocal:
      "Nino Education is free for students; schools pay us. We recommend schools based on your child's needs and budget, and support them from application to enrolment. Contact us directly with any question.",
    total: "Estimated total",
    next: "Your next steps",
    finish: "Finish your profile with Nino",
    finishText: "A few details left before we can send your profile to schools:",
    finishBtn: "Continue the chat",
    parents: "For parents",
    parentsText:
      "Nino Education is free for students; schools pay us. We recommend schools based on your child's needs and budget, and support them through admission, visa and arrival. Contact us directly with any question.",
    missing: {
      name: "Name", email: "Email", whatsapp: "WhatsApp", country: "Country", age: "Age", licenceGoal: "Licence goal",
      budgetUsd: "Budget", funding: "Funding", english: "English level", medical: "Medical", startMonths: "Start date",
    } as Record<string, string>,
  },
};

export default async function PlanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const plan = await getPlan(id);
  if (!plan) notFound();
  const t = T[plan.lang];
  const ar = plan.lang === "ar";
  const url = `${SITE_URL}/plan/${plan.id}`;

  const [docs, refs, apps] = await Promise.all([
    db.select().from(studentDocuments).where(eq(studentDocuments.planId, id)),
    db.select().from(referrals).where(eq(referrals.planId, id)),
    plan.applicationId
      ? db.select({ referenceCode: applications.referenceCode }).from(applications).where(eq(applications.id, plan.applicationId))
      : Promise.resolve([] as { referenceCode: string | null }[]),
  ]);
  const referenceCode = apps[0]?.referenceCode ?? null;
  const updates = await planUpdates(plan.applicationId).catch(() => []);
  const passportStatus = plan.profile.passportVerified ? "verified" : docs.some((d) => d.status === "review") ? "review" : null;
  const verifiedDoc = docs.filter((d) => d.status === "verified").sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const pd = (verifiedDoc?.checks as PassportChecks | undefined)?.data;
  const passportDetails = pd ? { name: pd.fullName, number: pd.passportNumber, nationality: pd.nationality, birthDate: pd.birthDate, expiryDate: pd.expiryDate } : null;
  const ready = referralReady(plan.profile);
  const { score } = readiness(plan.profile, await cheapestFit(plan.profile));
  const [inviteCode, invites, files] = await Promise.all([
    ensureInviteCode(plan.id),
    inviteStats(plan.id),
    db.select().from(planFiles).where(eq(planFiles.planId, plan.id)),
  ]);
  const accepted = refs.some((r) => ACCEPTED.includes(r.status));
  const allSchools = (plan.profile.residence ?? plan.profile.country) === "EG" ? await getPublishedSchools() : [];
  const egyptCheck = egyptOfferCheck({
    residence: plan.profile.residence,
    country: plan.profile.country,
    goal: plan.profile.licenceGoal,
    schools: plan.schools.map((s) => ({ slug: s.slug, offerEligible: s.offerEligible })),
    eligibleSchoolNames: allSchools.filter((s) => s.offerEligible).map((s) => (ar ? s.nameAr : s.nameEn || s.nameAr)),
    passportVerified: passportStatus === "verified",
    sentThroughNino: refs.length > 0,
    stage: "plan",
  });
  const missingInfo = ready.missing.filter((m) => m !== "passportVerified");

  const stageDone = [
    true,
    Boolean(plan.applicationId),
    passportStatus === "verified",
    Boolean(plan.studentSignedAt),
    refs.length > 0,
    refs.some((r) => ["interested", "needs_info", "enrolled", "paid", "invoiced"].includes(r.status)),
    refs.some((r) => ["enrolled", "paid", "invoiced"].includes(r.status)),
  ];
  const top = plan.schools[0];
  // South Africans: rand amounts, no visa.
  const local = isLocal(plan.profile);
  const money = (n: number) => (local ? `≈ ${zar(n)}` : usd(n));

  return (
    <>
      <SiteHeader />
      <main dir={ar ? "rtl" : "ltr"} lang={plan.lang} className="flex-1 bg-nino-cream">
        <section className="bg-nino-ink px-5 pb-12 pt-28 text-white sm:px-6">
          <div className="mx-auto max-w-3xl">
            <p className="font-mono text-xs uppercase tracking-widest text-nino-orange">{t.kicker}</p>
            <h1 className="mt-2 font-display text-4xl md:text-5xl">{plan.studentName}</h1>
            {plan.summary && <p className="mt-4 max-w-2xl text-white/75">{plan.summary}</p>}
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={`/plan/${plan.id}/pdf`} className="inline-flex items-center gap-2 rounded-full bg-nino-orange px-5 py-2.5 text-sm font-medium">
                <Download size={16} /> {t.pdf}
              </a>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(t.shareText(plan.studentName, url))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-medium"
              >
                <MessageCircle size={16} /> {t.share}
              </a>
              <Link href={ar ? "/consultation" : "/en/consultation"} className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-2.5 text-sm">
                <Phone size={16} /> {t.call}
              </Link>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-3xl space-y-10 px-5 py-10 sm:px-6">
          {/* Journey tracker */}
          <section>
            <h2 className="font-display text-2xl">{t.journey}</h2>
            <ol className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-7">
              {t.stages.map((s, i) => (
                <li key={s} className={`rounded-xl p-3 text-center text-xs ${stageDone[i] ? "bg-nino-ink text-white" : "border border-nino-line bg-white text-nino-ink/50"}`}>
                  <span className={`mx-auto mb-1 flex h-6 w-6 items-center justify-center rounded-full ${stageDone[i] ? "bg-nino-orange" : "bg-nino-cream"}`}>
                    {stageDone[i] ? <Check size={14} /> : i + 1}
                  </span>
                  {s}
                </li>
              ))}
            </ol>
          </section>

          {/* Updates: every automatic message the student has received */}
          {updates.length > 0 && (
            <section className="rounded-2xl bg-white p-6">
              <h2 className="font-display text-xl">{t.updates}</h2>
              <ol className="mt-4 space-y-4 border-s-2 border-nino-orange/30 ps-5">
                {updates.map((u, i) => (
                  <li key={i} className="relative">
                    <span className={`absolute -start-[27px] top-1.5 h-3 w-3 rounded-full ${i === 0 ? "bg-nino-orange" : "bg-nino-line"}`} />
                    <p className="text-sm leading-relaxed">{u.message}</p>
                    <p className="mt-0.5 text-xs text-nino-ink/45">
                      {new Date(u.createdAt).toLocaleString(ar ? "ar-EG" : "en-GB", { dateStyle: "medium", timeStyle: "short" })}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Finish profile */}
          {missingInfo.length > 0 && (
            <section className="rounded-2xl border border-nino-orange/40 bg-white p-6">
              <h2 className="font-display text-xl">{t.finish}</h2>
              <p className="mt-2 text-sm text-nino-ink/70">
                {t.finishText} {missingInfo.map((m) => t.missing[m] ?? m).join("، ")}
              </p>
              <OpenAdvisorButton label={t.finishBtn} sessionId={plan.sessionId} />
            </section>
          )}

          {/* Egypt offer: where this student stands */}
          <OfferCheckCard lang={plan.lang} check={egyptCheck} />

          {/* After a school says yes: documents, deposit, arrival */}
          {accepted && (
            <AfterAcceptance
              planId={plan.id}
              lang={plan.lang}
              kinds={fileKindsFor(plan.profile)}
              files={files.map((f) => ({ kind: f.kind, status: f.status, note: f.note, createdAt: f.createdAt }))}
              after={(plan.afterAcceptance as AfterData | null) ?? null}
              local={local}
              flyrateUrl={process.env.FLYRATE_URL || null}
              egyptOffer={egyptCheck.applies && egyptCheck.eligible && refs.some((r) => ACCEPTED.includes(r.status) && plan.schools.some((s) => s.offerEligible && s.id === r.schoolId))}
            />
          )}

          {/* Passport */}
          {plan.applicationId && (
            <PassportUpload planId={plan.id} lang={plan.lang} status={passportStatus} details={passportDetails} />
          )}

          {/* Send to schools */}
          {passportStatus === "verified" && (
            <SendToSchools
              planId={plan.id}
              lang={plan.lang}
              ready={ready.ok}
              schools={plan.schools.map((s) => ({ slug: s.slug, name: ar ? s.nameAr : s.name, emailOnFile: Boolean(s.contactEmail), affordable: schoolAffordable(plan.profile, s) }))}
              blocks={sendBlocks(plan.profile, score)}
              suspended={plan.supportStatus === "suspended"}
              sent={refs.map((r) => ({ schoolId: r.schoolId, status: r.status }))}
              schoolIds={Object.fromEntries(plan.schools.map((s) => [s.slug, s.id]))}
              signedBy={plan.studentSignedName}
              studentName={plan.studentName}
              clauses={studentClauses(plan.lang, { name: plan.studentName, referenceCode: referenceCode ?? "" }, plan.studentSignedAt)}
            />
          )}

          {/* Schools */}
          <section>
            <h2 className="font-display text-2xl">{t.schools}</h2>
            <div className="mt-4 space-y-4">
              {plan.schools.map((s, i) => (
                <article key={s.slug} className="rounded-2xl border border-nino-line bg-white p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-lg font-semibold">
                      {i + 1}. {ar ? s.nameAr : s.name}
                    </h3>
                    <span className="font-semibold text-nino-orange">
                      {t.from} {money(s.priceMinUsd)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-nino-ink/60">
                    {s.city} · {s.airport} · {s.durationMonths} {t.months}
                    {s.hasAccommodation ? ` · ${t.housing}` : ""}
                  </p>
                  {s.reason && <p className="mt-3 text-[15px] leading-relaxed">{s.reason}</p>}
                  <Link href={`${ar ? "" : "/en"}/schools/${s.slug}`} className="mt-3 inline-block text-sm text-nino-orange underline">
                    {t.view}
                  </Link>
                </article>
              ))}
            </div>
          </section>

          {/* Budget */}
          {top && (
            <section className="rounded-2xl bg-white p-6">
              <h2 className="font-display text-2xl">{t.budget}</h2>
              <p className="mt-1 text-sm text-nino-ink/60">
                {ar ? top.nameAr : top.name} · {top.budget.months} {t.months}
              </p>
              <dl className="mt-4 divide-y divide-nino-line text-[15px]">
                {[
                  [t.tuition, `${money(top.budget.tuitionMin)} – ${money(top.budget.tuitionMax)}`],
                  [t.housingCost, money(top.budget.housing)],
                  [t.living, money(top.budget.living)],
                  [local ? t.extrasLocal : t.extras, money(top.budget.extras)],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between py-2.5">
                    <dt>{k}</dt>
                    <dd dir="ltr">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-3 flex justify-between rounded-xl bg-nino-ink px-4 py-3 text-white">
                <span className="font-semibold">{t.total}</span>
                <span dir="ltr" className="font-semibold text-nino-orange">
                  {money(top.budget.totalMin)} – {money(top.budget.totalMax)}
                </span>
              </div>
            </section>
          )}

          {plan.nextSteps.length > 0 && (
            <section>
              <h2 className="font-display text-2xl">{t.next}</h2>
              <ol className="mt-4 space-y-2">
                {plan.nextSteps.map((s, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-nino-orange text-xs text-white">{i + 1}</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <FreeServices lang={plan.lang} compact />

          {inviteCode && (
            <InviteFriends
              lang={ar ? "ar" : "en"}
              url={`${SITE_URL}${ar ? "" : "/en"}/?invite=${inviteCode}`}
              reward={REWARD_USD}
              joined={invites.joined}
              earnedUsd={invites.earnedUsd}
            />
          )}

          <section className="rounded-2xl bg-nino-ink p-6 text-white">
            <h2 className="font-display text-xl">{t.parents}</h2>
            <p className="mt-2 text-white/75">{local ? t.parentsTextLocal : t.parentsText}</p>
            <ParentInvite planId={plan.id} lang={ar ? "ar" : "en"} current={{ name: plan.profile.parentName, email: plan.profile.parentEmail }} />
            <OpenAdvisorButton label={ar ? "اسأل نينو أي سؤال" : "Ask Nino anything"} sessionId={plan.sessionId} />
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

