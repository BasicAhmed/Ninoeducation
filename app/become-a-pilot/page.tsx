import Link from "next/link";
import { GuideArticle } from "@/components/GuideArticle";
import { AskNino } from "@/components/advisor/AskNino";
import { getLang } from "@/lib/i18n/get-lang";
import { buildMetadata } from "@/lib/seo";
import { getPublishedSchools } from "@/lib/schools";
import { CITIES } from "@/lib/landing-data";
import { zar, ZAR_PER_USD } from "@/lib/currency";

// For South Africans training at home: rand costs, matric subjects,
// bursaries and loans, and local careers. No visa section.

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const lang = await getLang();
  return buildMetadata({
    path: "/become-a-pilot",
    lang,
    title: lang === "ar" ? "كيف تصبح طيارًا في جنوب أفريقيا (للجنوب أفريقيين) 2026" : "How to Become a Pilot in South Africa (2026): Cost in Rand, Bursaries, Schools",
    description:
      lang === "ar"
        ? "دليل للجنوب أفريقيين: التكلفة بالراند، المواد المطلوبة، المنح والقروض، ومدارس SACAA المناسبة. مستشار ذكي مجاني."
        : "For South Africans: what a CPL costs in rand, matric subjects you need, bursaries and loans, SACAA schools near you and what pilots earn. Free AI advisor and free school matching.",
  });
}

export default async function BecomeAPilot() {
  const lang = await getLang();
  const ar = lang === "ar";
  const p = (href: string) => (ar ? href : `/en${href}`);
  const schools = await getPublishedSchools();
  const cpl = schools.filter((s) => s.licenses.includes("CPL"));
  const lo = cpl.length ? Math.min(...cpl.map((s) => s.priceMinUsd)) : 40000;
  const hi = cpl.length ? Math.max(...cpl.map((s) => s.priceMaxUsd)) : 60000;

  const faq = ar
    ? [
        { q: "كم تكلفة رخصة الطيار التجاري في جنوب أفريقيا بالراند؟", a: `في المدارس على نينو، من حوالي ${zar(lo)} إلى ${zar(hi)} من الصفر حتى CPL، حسب المدرسة والبرنامج (بسعر صرف تقريبي R${ZAR_PER_USD} للدولار).` },
        { q: "هل توجد منح لدراسة الطيران؟", a: "نعم: منحة SACAA للطيارين المتدربين (للمواطنين 18–35 مع رياضيات وفيزياء بمستوى 5 فما فوق وحاجة مالية)، ومنح TETA وبعض منح المدارس الممولة من صناديق المهارات، وبرامج الطيارين المتدربين لدى الشركات عند فتحها." },
        { q: "هل خدمة نينو مجانية؟", a: "نعم، مجانية تمامًا للطالب. المدرسة هي التي تدفع لنا." },
      ]
    : [
        { q: "How much does a commercial pilot licence cost in South Africa in rand?", a: `At the schools on Nino, roughly ${zar(lo)} to ${zar(hi)} from zero to CPL, depending on the school and programme (at about R${ZAR_PER_USD} per US dollar). Living at home keeps the rest of the budget low.` },
        { q: "What subjects do I need to become a pilot?", a: "Grade 12 (matric). Mathematics and Physical Science are strongly recommended and are required by most bursaries. You also need a SACAA Class 1 medical for the commercial licence and ICAO English Level 4." },
        { q: "Are there bursaries for pilot training in South Africa?", a: "Yes, but they are competitive: the SACAA cadet pilot bursary (South African citizens aged 18–35, matric Maths and Physical Science at level 5 or higher, proven financial need), TETA-funded and other SETA/NSF bursaries that some schools run, and airline or operator cadet programmes when they open. Most students combine family funding, a loan, or train part-time." },
        { q: "How long does it take?", a: "Full-time, 12–18 months from zero to CPL. Part-time (PPL first, then hour-building) takes longer but spreads the cost." },
        { q: "Is Nino Education free?", a: "Yes, completely free for students. Partner schools pay us a referral fee, and our recommendations are based on your needs and budget." },
      ];

  return (
    <GuideArticle
      path="/become-a-pilot"
      lang={lang}
      kicker={ar ? "للجنوب أفريقيين" : "For South Africans"}
      title={ar ? "كيف تصبح طيارًا في جنوب أفريقيا" : "How to become a pilot in South Africa"}
      intro={
        ar
          ? "تتدرب في بلدك بدون تأشيرة ولا سفر: التكلفة بالراند، المواد المطلوبة، المنح والقروض، والمدارس القريبة منك."
          : "Train at home with no visa and no flights to pay for. What it costs in rand, what you need from school, how people actually fund it, and which SACAA schools fit you."
      }
      faqItems={faq}
      nextPrompt={ar ? "أنا من جنوب أفريقيا وأريد أن أصبح طيارًا. من أين أبدأ؟" : "I'm South African and I want to become a pilot. Where do I start?"}
      related={[
        { title: ar ? "شروط الطيار" : "Pilot requirements", href: "/guides/pilot-requirements" },
        { title: ar ? "رواتب الطيارين" : "Pilot salaries and jobs", href: "/guides/pilot-salary-and-jobs" },
        { title: ar ? "منح دراسة الطيران" : "Pilot bursaries in South Africa", href: "/become-a-pilot/bursaries" },
        { title: ar ? "تكلفة رخصة PPL" : "PPL cost in rand", href: "/become-a-pilot/ppl-cost" },
        { title: ar ? "الدراسة الجزئية" : "Train part-time while working", href: "/become-a-pilot/part-time" },
        { title: ar ? "المواد المطلوبة من الثانوية" : "Matric subjects and requirements", href: "/become-a-pilot/requirements" },
      ]}
    >
      <section id="start">
        <div className="rounded-2xl bg-nino-ink p-5 text-white">
          <p className="font-display text-xl">{ar ? "اعرف خطتك خلال دقيقتين" : "Get your plan in 2 minutes"}</p>
          <p className="mt-1 text-sm text-white/70">
            {ar
              ? "مستشار نينو الذكي يسألك عن ميزانيتك وهدفك، ويقترح المدارس المناسبة بالأسعار الحقيقية بالراند."
              : "Nino's AI advisor asks about your goal and budget, then matches you with real SACAA schools and their actual fees in rand. Free."}
          </p>
          <AskNino
            prompt={ar ? "أنا من جنوب أفريقيا وأريد أن أصبح طيارًا. من أين أبدأ؟" : "I'm South African and I want to become a pilot. Where do I start?"}
            fallbackHref={p("/consultation")}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-nino-orange px-5 py-2.5 text-sm font-medium"
          >
            {ar ? "اسأل نينو" : "Ask Nino"}
          </AskNino>
        </div>
      </section>

      <section id="steps">
        <h2 className="font-display text-2xl text-nino-ink">{ar ? "الطريق خطوة بخطوة" : "The route, step by step"}</h2>
        <ol className="mt-3 list-inside list-decimal space-y-2">
          {(ar
            ? [
                "أنهِ الثانوية (Matric)، ويفضل مع الرياضيات والعلوم الفيزيائية.",
                "احصل على الفحص الطبي SACAA (Class 2 للرخصة الخاصة، Class 1 للتجارية) لدى طبيب طيران معتمد.",
                "رخصة الطيار الخاص PPL: من عمر 17، حوالي 45 ساعة طيران أو أكثر.",
                "رخصة الطيار التجاري CPL: من عمر 18، 200 ساعة إجمالًا و8 اختبارات نظرية SACAA.",
                "أضف تقييم الطيران بالأجهزة والمحركات المتعددة، ثم ATPL النظري.",
                "ابدأ العمل كمدرب طيران لبناء الساعات، ثم الطيران العارض أو شركات الطيران.",
              ]
            : [
                "Finish matric, ideally with Mathematics and Physical Science.",
                "Get a SACAA medical from an approved aviation doctor (Class 2 for the PPL, Class 1 for the CPL). Do this first: it decides everything else.",
                "Private Pilot Licence (PPL): from age 17, 45+ flying hours.",
                "Commercial Pilot Licence (CPL): from age 18, 200 hours total and 8 SACAA theory exams.",
                "Add an Instrument Rating and Multi-Engine rating, then ATPL theory.",
                "Most new CPL holders instruct to build hours, then move to charter, medevac, mining charter or the airlines.",
              ]
          ).map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ol>
      </section>

      <section id="cost">
        <h2 className="font-display text-2xl text-nino-ink">{ar ? "التكلفة بالراند" : "What it costs in rand"}</h2>
        <div className="mt-4 overflow-x-auto rounded-xl border border-nino-line">
          <table className="w-full text-sm">
            <thead className="bg-nino-cream">
              <tr>
                <th className="p-3 text-start">{ar ? "البند" : "Item"}</th>
                <th className="p-3 text-start">{ar ? "تقريبًا" : "Approx."}</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-nino-line">
                <td className="p-3">{ar ? "CPL من الصفر (المدارس على نينو)" : "CPL from zero (schools on Nino)"}</td>
                <td className="p-3">
                  {zar(lo)} – {zar(hi)}
                </td>
              </tr>
              <tr className="border-t border-nino-line">
                <td className="p-3">PPL</td>
                <td className="p-3">R180 000 – R280 000</td>
              </tr>
              <tr className="border-t border-nino-line">
                <td className="p-3">{ar ? "الفحص الطبي والاختبارات والمواد" : "Medical, exams and materials"}</td>
                <td className="p-3">≈ {zar(900)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-nino-ink/70">
          {ar
            ? `أسعار المدارس محدّثة من المدارس نفسها، محوّلة بسعر R${ZAR_PER_USD} تقريبًا للدولار. `
            : `School fees come from the schools and are kept up to date, converted at about R${ZAR_PER_USD} to the dollar. Living at home means no housing cost. `}
          <Link href={p("/schools")} className="text-nino-orange hover:underline">
            {ar ? "قارن كل المدارس" : "Compare every school"}
          </Link>
        </p>
      </section>

      <section id="funding">
        <h2 className="font-display text-2xl text-nino-ink">{ar ? "كيف يمول الطلاب التدريب" : "How South Africans pay for it"}</h2>
        <ul className="mt-3 list-inside list-disc space-y-2">
          {ar ? (
            <>
              <li><strong>منحة SACAA:</strong> للمواطنين 18–35، رياضيات وعلوم فيزيائية بمستوى 5 فما فوق، مع حاجة مالية. تفتح تقريبًا مرة في السنة.</li>
              <li><strong>منح TETA وصناديق المهارات:</strong> بعض المدارس تدير منحًا ممولة.</li>
              <li><strong>برامج الطيارين المتدربين:</strong> لدى شركات الطيران والمشغلين عند فتحها.</li>
              <li><strong>قروض الطلاب والقروض الشخصية</strong> من البنوك، أو تمويل العائلة.</li>
              <li><strong>الدراسة الجزئية:</strong> PPL أولًا ثم بناء الساعات على مراحل.</li>
            </>
          ) : (
            <>
              <li><strong>SACAA cadet pilot bursary:</strong> South African citizens aged 18–35, matric Maths and Physical Science at level 5+, proven financial need. Opens about once a year; watch sacaa.co.za.</li>
              <li><strong>TETA and other SETA/NSF bursaries:</strong> some schools run funded places. Ask Nino which schools currently have them.</li>
              <li><strong>Airline and operator cadet programmes:</strong> competitive, and only open some years.</li>
              <li><strong>Student or personal loans</strong> from the banks, often with a parent as surety, or family funding.</li>
              <li><strong>Part-time:</strong> PPL first while working, then build hours in stages. Slower, but no lump sum.</li>
            </>
          )}
        </ul>
      </section>

      <section id="careers">
        <h2 className="font-display text-2xl text-nino-ink">{ar ? "العمل بعد التخرج" : "Careers at home"}</h2>
        <p className="mt-3">
          {ar
            ? "أغلب الخريجين يبدأون كمدربي طيران (حوالي R15,000–25,000 شهريًا) لبناء الساعات، ثم الطيران العارض والإسعاف الجوي وشركات الطيران، حيث يتقاضى مساعد الطيار حوالي R60,000–85,000 شهريًا."
            : "Most new commercial pilots start as flight instructors (about R15,000–25,000 a month) to build hours, then move into charter, medevac, mining and agricultural flying, or the airlines, where First Officers report about R60,000–85,000 a month. A SACAA licence is ICAO-compliant, so many later fly abroad too."}
        </p>
      </section>

      <section id="where">
        <h2 className="font-display text-2xl text-nino-ink">{ar ? "أين تتدرب؟" : "Schools near you"}</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {CITIES.map((c) => (
            <li key={c.slug}>
              <Link href={p(`/flight-schools/${c.slug}`)} className="block rounded-xl border border-nino-line px-4 py-3 hover:border-nino-orange">
                {ar ? `مدارس الطيران في ${c.name.ar}` : `Flight schools in ${c.name.en}`}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </GuideArticle>
  );
}
