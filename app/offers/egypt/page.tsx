import Link from "next/link";
import { BedDouble, PlaneLanding, PlaneTakeoff, Smartphone, BadgeCheck, LifeBuoy } from "lucide-react";
import { AudiencePage } from "@/components/AudiencePage";
import { NextStep } from "@/components/NextStep";
import { getLang } from "@/lib/i18n/get-lang";
import { buildMetadata } from "@/lib/seo";
import { getPublishedSchools } from "@/lib/schools";
import { EGYPT_OFFER } from "@/lib/offers";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const lang = await getLang();
  return buildMetadata({
    path: "/offers/egypt",
    lang,
    title: lang === "ar" ? "عرض المقيمين في مصر: الشهر الأول سكن مجاني لدراسة الطيران | نينو" : "Egypt Offer: First Month's Accommodation Free for Pilot Students Living in Egypt | Nino",
    description:
      lang === "ar"
        ? "للطلاب المقيمين في مصر من أي جنسية: سجّل عبر نينو في PPL أو CPL واحصل على الشهر الأول سكن مجانًا، مع استقبال وتوصيل المطار وشريحة اتصال. الشروط والأحكام."
        : "For students living in Egypt, of any nationality: register through Nino for a PPL or CPL and get your first month's accommodation free, plus airport pickup and drop-off and a SIM card. Terms apply.",
  });
}

export default async function EgyptOffer() {
  const lang = await getLang();
  const ar = lang === "ar";
  const schools = (await getPublishedSchools()).filter((s) => s.offerEligible);

  return (
    <AudiencePage
      lang={lang}
      kicker={EGYPT_OFFER.title[lang]}
      title={ar ? "سجّل عبر نينو: الشهر الأول سكن مجاني" : "Register through Nino: your first month's housing is free"}
      intro={EGYPT_OFFER.short[lang]}
      stepsTitle={ar ? "كيف تحصل على العرض" : "How to get the offer"}
      steps={
        ar
          ? [
              { title: "تحدث مع نينو", body: "اختر برنامج PPL أو CPL، وسيقترح لك نينو المدارس المشاركة في العرض." },
              { title: "خطة الطيار", body: "خطة مجانية بالمدرسة والتكلفة الكاملة، وتظهر لك أهليتك للعرض فورًا." },
              { title: "وثّق ووقّع وأرسل", body: "وثّق جوازك، وقّع اتفاقيتك، وأرسل ملفك للمدرسة عبر نينو." },
              { title: "سجّل وابدأ", body: "بعد تسجيلك ودفع أول قسط، يُفعّل العرض: سكنك في الشهر الأول علينا." },
            ]
          : [
              { title: "Talk to Nino", body: "Choose a PPL or CPL and Nino suggests participating schools." },
              { title: "Get your Pilot Plan", body: "A free plan with the school and full cost, showing straight away whether you qualify." },
              { title: "Verify, sign, send", body: "Verify your passport, sign your agreement and send your file to the school through Nino." },
              { title: "Enrol and start", body: "Once you enrol and pay the first instalment, the offer activates: your first month's housing is on us." },
            ]
      }
      benefitsTitle={ar ? "ما تحصل عليه" : "What you get"}
      benefits={
        ar
          ? [
              { icon: BedDouble, title: "الشهر الأول سكن مجاني", body: "للمقيمين في مصر من أي جنسية، في المدارس المشاركة." },
              { icon: PlaneLanding, title: "استقبال من المطار", body: "مجانًا لكل طلاب نينو." },
              { icon: PlaneTakeoff, title: "توصيل للمطار", body: "عند المغادرة، مجانًا لكل طلاب نينو." },
              { icon: Smartphone, title: "شريحة اتصال", body: "شريحة جنوب أفريقية جاهزة عند وصولك." },
              { icon: LifeBuoy, title: "دعم الأسبوع الأول", body: "البنك، المواصلات، وكل ما تحتاجه للبداية." },
              { icon: BadgeCheck, title: "مجاني بالكامل", body: "خدمة نينو مجانية للطالب؛ المدارس هي التي تدفع لنا." },
            ]
          : [
              { icon: BedDouble, title: "First month's housing free", body: "For students living in Egypt, any nationality, at participating schools." },
              { icon: PlaneLanding, title: "Airport pickup", body: "Free for every Nino student." },
              { icon: PlaneTakeoff, title: "Airport drop-off", body: "When you leave, free for every Nino student." },
              { icon: Smartphone, title: "SIM card", body: "A South African SIM ready when you land." },
              { icon: LifeBuoy, title: "First-week support", body: "Bank, transport and everything you need to settle in." },
              { icon: BadgeCheck, title: "Completely free", body: "Nino is free for students; schools pay us." },
            ]
      }
      faq={
        ar
          ? [
              { q: "أنا سوداني (أو من جنسية أخرى) ومقيم في مصر، هل العرض يشملني؟", a: "نعم. العرض للمقيمين في مصر من أي جنسية." },
              { q: "هل العرض لكل البرامج؟", a: "لا. لبرامج PPL أو CPL فقط، في المدارس المشاركة." },
              { q: "متى يُفعّل؟", a: "بعد تسجيلك في المدرسة عبر نينو ودفع أول قسط دراسي." },
              { q: "هل الخدمات الأخرى مجانية لمن لا يقيم في مصر؟", a: "نعم. الاستقبال والتوصيل من وإلى المطار وشريحة الاتصال والمساعدة في السكن مجانية لكل طلاب نينو من كل الدول. الشهر الأول المجاني خاص بالمقيمين في مصر." },
            ]
          : [
              { q: "I'm Sudanese (or another nationality) living in Egypt. Am I included?", a: "Yes. The offer is for anyone living in Egypt, of any nationality." },
              { q: "Is it for every programme?", a: "No. PPL or CPL only, at participating schools." },
              { q: "When does it activate?", a: "Once you enrol at the school through Nino and pay the first tuition instalment." },
              { q: "Are the other services free if I don't live in Egypt?", a: "Yes. Airport pickup and drop-off, a SIM card and accommodation help are free for every Nino student from every country. The free first month is for students living in Egypt." },
            ]
      }
    >
      <section className="bg-nino-cream px-5 py-16 sm:px-6">
        <div className="mx-auto max-w-3xl space-y-8">
          <div className="rounded-2xl bg-white p-6">
            <h2 className="font-display text-2xl">{ar ? "المدارس المشاركة" : "Participating schools"}</h2>
            {schools.length ? (
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {schools.map((s) => (
                  <li key={s.slug}>
                    <Link href={`${ar ? "" : "/en"}/schools/${s.slug}`} className="block rounded-xl border border-nino-line px-4 py-3 text-sm hover:border-nino-orange">
                      🎁 {ar ? s.nameAr : s.nameEn || s.nameAr}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-nino-ink/60">{ar ? "تُعلن المدارس المشاركة قريبًا. اسأل نينو للتفاصيل." : "Participating schools are announced soon. Ask Nino for details."}</p>
            )}
          </div>
          <div className="rounded-2xl bg-white p-6">
            <h2 className="font-display text-2xl">{ar ? "الشروط والأحكام" : "Terms and conditions"}</h2>
            <ol className="mt-4 list-inside list-decimal space-y-2 text-sm text-nino-ink/75">
              {EGYPT_OFFER.terms[lang].map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ol>
          </div>
          <NextStep
            lang={lang}
            source="offer:egypt"
            title={ar ? "شوف إذا كنت مؤهلًا خلال دقيقتين" : "See if you qualify in 2 minutes"}
            prompt={ar ? "أنا مقيم في مصر وعايز أعرف إذا كنت مؤهل لعرض الشهر الأول سكن مجاني. ساعدني أبدأ." : "I live in Egypt and want to know if I qualify for the free first month of housing. Help me start."}
          />
        </div>
      </section>
    </AudiencePage>
  );
}
