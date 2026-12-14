import Link from "next/link";
import { GuideArticle } from "@/components/GuideArticle";
import { pageMetadata } from "@/lib/seo";
import { getLang } from "@/lib/i18n/get-lang";
import type { Lang } from "@/lib/i18n/dictionaries";

export const generateMetadata = () =>
  pageMetadata("/guides/pilot-requirements", { type: "article" });

const FAQ_ITEMS = {
  ar: [
    { q: "ما هي شروط دراسة الطيران؟", a: "عمر 17 سنة على الأقل لرخصة PPL و18 لرخصة CPL، شهادة طبية من الدرجة الأولى (Class 1) للطيار التجاري، إنجليزية بمستوى ICAO 4، شهادة الثانوية، وجواز سفر وتأشيرة دراسة للطلاب الدوليين." },
    { q: "هل يشترط القسم العلمي لدراسة الطيران؟", a: "في جنوب أفريقيا لا يوجد شرط رسمي لتخصص معين في الثانوية، لكن الرياضيات والفيزياء تساعدك كثيرًا في مواد الملاحة والأداء. شركات الطيران قد تشترطها لاحقًا في التوظيف، فاسأل الشركة التي تستهدفها." },
    { q: "هل النظارة تمنع دراسة الطيران؟", a: "لا في أغلب الحالات. كثير من الطيارين يلبسون نظارات أو عدسات. المهم أن يكون النظر قابلًا للتصحيح ضمن الحدود الطبية. الفحص الطبي هو من يحسم ذلك." },
    { q: "ما هو أقصى عمر لدراسة الطيران؟", a: "لا يوجد حد أقصى للحصول على الرخصة طالما اجتزت الفحص الطبي. لكن شركات الطيران لها حدود عمر في التوظيف، والتقاعد الإلزامي في الطيران التجاري الدولي عند 65 سنة." },
    { q: "هل أحتاج IELTS لدراسة الطيران؟", a: "SACAA تشترط اختبار كفاءة لغة إنجليزية للطيران (ICAO Level 4 على الأقل)، وليس IELTS بالتحديد. بعض المدارس تطلب مستوى إنجليزي معين قبل القبول، فاسألنا عن متطلبات كل مدرسة." },
  ],
  en: [
    { q: "What are the requirements to become a pilot in South Africa?", a: "At least 17 for a PPL and 18 for a CPL, a Class 1 medical for commercial flying, ICAO Level 4 English, a high school certificate, and for international students a passport and a study visa." },
    { q: "Do I need maths and physics to study aviation?", a: "South Africa doesn't formally require specific school subjects, but maths and physics help a lot with navigation and performance. Airlines may ask for them when you apply for jobs, so check with your target airline." },
    { q: "Can I become a pilot if I wear glasses?", a: "Usually yes. Many pilots wear glasses or contact lenses. What matters is that your vision corrects within medical limits, and the medical exam decides that." },
    { q: "Is there a maximum age to learn to fly?", a: "There's no upper age limit for the licence if you pass the medical. Airlines do have hiring age limits, and international commercial flying has mandatory retirement at 65." },
    { q: "Do I need IELTS to train as a pilot?", a: "SACAA requires an aviation English proficiency test (ICAO Level 4 or higher), not IELTS specifically. Some schools ask for a minimum English level before admission, so ask us about each school." },
  ],
};

type Row = [string, string, string];

const TABLE: Record<Lang, { head: Row; rows: Row[] }> = {
  ar: {
    head: ["الشرط", "PPL (طيار خاص)", "CPL (طيار تجاري)"],
    rows: [
      ["الحد الأدنى للعمر", "17 سنة", "18 سنة"],
      ["الفحص الطبي", "Class 2", "Class 1"],
      ["ساعات الطيران", "45 ساعة على الأقل", "200 ساعة إجمالية"],
      ["الامتحانات النظرية", "8 مواد SACAA", "8 مواد SACAA بمستوى أعلى"],
      ["اللغة الإنجليزية", "ICAO Level 4", "ICAO Level 4"],
    ],
  },
  en: {
    head: ["Requirement", "PPL (private)", "CPL (commercial)"],
    rows: [
      ["Minimum age", "17", "18"],
      ["Medical", "Class 2", "Class 1"],
      ["Flight hours", "45 minimum", "200 total"],
      ["Theory exams", "8 SACAA subjects", "8 SACAA subjects, higher level"],
      ["English", "ICAO Level 4", "ICAO Level 4"],
    ],
  },
};

function Table({ lang }: { lang: Lang }) {
  const { head, rows } = TABLE[lang];
  return (
    <div className="mt-4 overflow-x-auto rounded-xl border border-nino-line">
      <table className="w-full min-w-[420px] text-sm">
        <thead className="bg-nino-cream">
          <tr>{head.map((h) => <th key={h} className="p-3 text-start">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]} className="border-t border-nino-line">
              {r.map((c, i) => <td key={i} className={`p-3 ${i === 0 ? "font-medium" : ""}`}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ArabicContent() {
  return (
    <>
      <section id="summary">
        <h2 className="font-display text-2xl text-nino-ink">شروط دراسة الطيران باختصار</h2>
        <p className="mt-3">هذه شروط هيئة الطيران المدني الجنوب أفريقية (SACAA) للحصول على رخصة الطيار:</p>
        <Table lang="ar" />
      </section>

      <section id="age">
        <h2 className="font-display text-2xl text-nino-ink">شرط العمر</h2>
        <p className="mt-3">تحصل على رخصة PPL من عمر 17 سنة، وعلى رخصة CPL من عمر 18. يمكنك بدء التدريب قبل ذلك، لكن الرخصة تصدر عند بلوغ العمر المطلوب. لا يوجد حد أقصى للعمر للحصول على الرخصة.</p>
      </section>

      <section id="medical">
        <h2 className="font-display text-2xl text-nino-ink">الشروط الطبية</h2>
        <p className="mt-3">الطيار التجاري يحتاج شهادة طبية من الدرجة الأولى (Class 1) من طبيب طيران معتمد من SACAA. الفحص يشمل النظر، السمع، القلب، والصحة العامة. النظارة لا تمنعك عادة إذا كان النظر يصحح ضمن الحدود.</p>
        <p className="mt-3"><strong>نصيحتنا:</strong> اعمل الفحص الطبي قبل أن تدفع أي رسوم تدريب. التفاصيل في{" "}<Link href="/guides/sacaa-medical-requirements" className="text-nino-orange hover:underline">دليل الفحص الطبي للطيارين</Link>.</p>
      </section>

      <section id="education">
        <h2 className="font-display text-2xl text-nino-ink">الشهادة الدراسية والتخصص</h2>
        <p className="mt-3">تحتاج شهادة الثانوية العامة. SACAA لا تشترط تخصصًا معينًا، لكن الرياضيات والفيزياء مهمة جدًا لفهم الملاحة والأداء والأرصاد، وبعض شركات الطيران تطلبها عند التوظيف.</p>
      </section>

      <section id="english">
        <h2 className="font-display text-2xl text-nino-ink">شرط اللغة الإنجليزية</h2>
        <p className="mt-3">كل التدريب والاتصال اللاسلكي بالإنجليزية. تحتاج اجتياز اختبار كفاءة اللغة الإنجليزية للطيران بمستوى ICAO 4 على الأقل. إذا كانت إنجليزيتك ضعيفة، ابدأ بتقويتها قبل السفر، لأنها أكثر سبب يطيل مدة التدريب عند الطلاب العرب.</p>
      </section>

      <section id="international">
        <h2 className="font-display text-2xl text-nino-ink">شروط إضافية للطلاب الدوليين</h2>
        <ul className="mt-3 list-inside list-disc space-y-2">
          <li>جواز سفر ساري لمدة التدريب كاملة.</li>
          <li>خطاب قبول من مدرسة طيران معتمدة.</li>
          <li>تأشيرة دراسة لجنوب أفريقيا، مع إثبات قدرة مالية وتأمين طبي.</li>
        </ul>
        <p className="mt-3">التفاصيل في{" "}<Link href="/guides/south-africa-study-visa" className="text-nino-orange hover:underline">دليل تأشيرة الدراسة</Link>.</p>
      </section>

      <section id="next">
        <h2 className="font-display text-2xl text-nino-ink">هل تنطبق عليك الشروط؟</h2>
        <p className="mt-3"><Link href="/apply" className="text-nino-orange hover:underline">قدّم طلبك المجاني</Link>{" "}ونراجع وضعك ونرشح لك المدرسة المناسبة، أو{" "}<Link href="/consultation" className="text-nino-orange hover:underline">احجز مكالمة مجانية</Link>{" "}إذا عندك سؤال عن حالتك.</p>
      </section>
    </>
  );
}

function EnglishContent() {
  return (
    <>
      <section id="summary">
        <h2 className="font-display text-2xl text-nino-ink">Pilot Requirements at a Glance</h2>
        <p className="mt-3">These are the South African Civil Aviation Authority (SACAA) requirements for a pilot licence:</p>
        <Table lang="en" />
      </section>

      <section id="age">
        <h2 className="font-display text-2xl text-nino-ink">Age</h2>
        <p className="mt-3">You can hold a PPL from 17 and a CPL from 18. You can start training earlier, but the licence is issued once you reach the age. There is no upper age limit for the licence itself.</p>
      </section>

      <section id="medical">
        <h2 className="font-display text-2xl text-nino-ink">Medical</h2>
        <p className="mt-3">A commercial pilot needs a Class 1 medical from a SACAA-approved aviation doctor. It covers vision, hearing, heart and general health. Glasses usually don&apos;t stop you if your vision corrects within limits.</p>
        <p className="mt-3"><strong>Our advice:</strong> get the medical done before you pay any training fees. Details in the{" "}<Link href="/en/guides/sacaa-medical-requirements" className="text-nino-orange hover:underline">pilot medical guide</Link>.</p>
      </section>

      <section id="education">
        <h2 className="font-display text-2xl text-nino-ink">Education</h2>
        <p className="mt-3">You need a high school certificate. SACAA doesn&apos;t require specific subjects, but maths and physics matter a lot for navigation, performance and meteorology, and some airlines ask for them when hiring.</p>
      </section>

      <section id="english">
        <h2 className="font-display text-2xl text-nino-ink">English</h2>
        <p className="mt-3">All training and radio work is in English. You need to pass an aviation English proficiency test at ICAO Level 4 or higher. If your English is weak, work on it before you travel: it&apos;s the most common reason training takes longer.</p>
      </section>

      <section id="international">
        <h2 className="font-display text-2xl text-nino-ink">Extra Requirements for International Students</h2>
        <ul className="mt-3 list-inside list-disc space-y-2">
          <li>A passport valid for your whole training period.</li>
          <li>An acceptance letter from an approved flight school.</li>
          <li>A South African study visa, with proof of funds and medical insurance.</li>
        </ul>
        <p className="mt-3">Details in the{" "}<Link href="/en/guides/south-africa-study-visa" className="text-nino-orange hover:underline">study visa guide</Link>.</p>
      </section>

      <section id="next">
        <h2 className="font-display text-2xl text-nino-ink">Do You Meet the Requirements?</h2>
        <p className="mt-3"><Link href="/en/apply" className="text-nino-orange hover:underline">Submit your free application</Link>{" "}and we&apos;ll review your situation and match you to a school, or{" "}<Link href="/en/consultation" className="text-nino-orange hover:underline">book a free call</Link>{" "}if you have a question about your case.</p>
      </section>
    </>
  );
}

export default async function PilotRequirementsPage() {
  const lang: Lang = await getLang();
  const ar = lang === "ar";
  return (
    <GuideArticle
      path="/guides/pilot-requirements"
      lang={lang}
      kicker={ar ? "قبل أن تبدأ" : "Before You Start"}
      title={ar ? "شروط دراسة الطيران 2026: العمر والطب والدراسة واللغة" : "Requirements to Become a Pilot in South Africa (2026)"}
      intro={
        ar
          ? "شروط دراسة الطيران في جنوب أفريقيا: عمر 17 سنة لرخصة PPL و18 لرخصة CPL، فحص طبي Class 1، إنجليزية ICAO 4، وشهادة الثانوية. هذه كل الشروط بالتفصيل."
          : "To become a pilot in South Africa you need to be 17 for a PPL and 18 for a CPL, hold a Class 1 medical, speak ICAO Level 4 English and have a high school certificate. Here is every requirement in detail."
      }
      faqItems={FAQ_ITEMS[lang]}
      related={
        ar
          ? [
              { title: "الفحص الطبي للطيارين", href: "/guides/sacaa-medical-requirements" },
              { title: "تكلفة دراسة الطيران في جنوب أفريقيا", href: "/guides/flight-training-cost-south-africa" },
              { title: "كم سنة دراسة الطيران؟", href: "/guides/how-long-to-become-a-pilot" },
            ]
          : [
              { title: "SACAA medical requirements", href: "/en/guides/sacaa-medical-requirements" },
              { title: "Pilot training cost in South Africa", href: "/en/guides/flight-training-cost-south-africa" },
              { title: "How long pilot training takes", href: "/en/guides/how-long-to-become-a-pilot" },
            ]
      }
    >
      {ar ? <ArabicContent /> : <EnglishContent />}
    </GuideArticle>
  );
}
