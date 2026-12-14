import Link from "next/link";
import { GuideArticle } from "@/components/GuideArticle";
import { pageMetadata } from "@/lib/seo";
import { getLang } from "@/lib/i18n/get-lang";
import type { Lang } from "@/lib/i18n/dictionaries";

export const generateMetadata = () =>
  pageMetadata("/guides/pilot-salary-and-jobs", { type: "article" });

type Row = { market: string; fo: string; captain: string };

// Reported monthly pay, gathered November–December 2026 from the
// sources listed on the page. Only Emirates publishes an official
// package; every other figure is a third-party estimate, and the page
// says so.
const TABLE: Record<Lang, Row[]> = {
  ar: [
    { market: "طيران الإمارات (رسمي)", fo: "32,100 درهم", captain: "48,000 درهم" },
    { market: "طيران الرياض", fo: "60,000 – 65,000 ريال", captain: "92,000 – 120,000 ريال" },
    { market: "الخطوط السعودية", fo: "18,000 – 30,000 ريال", captain: "33,000 – 80,000 ريال" },
    { market: "طيران ناس / طيران أديل", fo: "20,000 – 40,000 ريال", captain: "ضمن نفس النطاق حسب الأقدمية" },
    { market: "جنوب أفريقيا", fo: "60,000 – 85,000 راند", captain: "130,000 – 180,000 راند" },
    { market: "الهند (إنديغو)", fo: "1.8 – 3.5 لاك روبية", captain: "6 – 8 لاك روبية" },
  ],
  en: [
    { market: "Emirates (official)", fo: "AED 32,100", captain: "AED 48,000" },
    { market: "Riyadh Air", fo: "SAR 60,000 – 65,000", captain: "SAR 92,000 – 120,000" },
    { market: "Saudia", fo: "SAR 18,000 – 30,000", captain: "SAR 33,000 – 80,000" },
    { market: "flynas / flyadeal", fo: "SAR 20,000 – 40,000", captain: "Same band, by seniority" },
    { market: "South Africa", fo: "R60,000 – 85,000", captain: "R130,000 – 180,000" },
    { market: "India (IndiGo)", fo: "₹1.8 – 3.5 lakh", captain: "₹6 – 8 lakh" },
  ],
};

const SOURCES = [
  { label: "Airmans Ground — Pilot salaries in the Gulf (Nov 2026)", href: "https://www.airmansground.com/pilot-salaries-gulf-region-middle-east" },
  { label: "Crew Daily — Pilot salary in Saudi Arabia (updated Nov 2026)", href: "https://crewdaily.com/pilot-salary-in-saudi-arabia/" },
  { label: "CalcMyPay — Pilot salary in South Africa (Aug 2026)", href: "https://calcmypay.co.za/blog-pilot-salary-sa" },
  { label: "Airline Prep School — Pilot salary in India (Mar 2026)", href: "https://airlineprepschool.com/pilot-salary-in-india/" },
];

const FAQ_ITEMS = {
  ar: [
    { q: "كم راتب الطيار في الشهر؟", a: "يعتمد على الشركة والدولة والرتبة. في طيران الإمارات يبلغ الراتب الرسمي للطيار المساعد حوالي 32,100 درهم شهريًا والكابتن حوالي 48,000 درهم. في السعودية يتراوح راتب الطيار المساعد بين 18,000 و30,000 ريال في الخطوط السعودية، ويصل إلى 60,000 ريال أو أكثر في طيران الرياض حسب الأرقام المنشورة." },
    { q: "كم راتب الطيار المبتدئ بعد رخصة CPL؟", a: "أقل بكثير من رواتب شركات الطيران الكبرى. أغلب الطيارين يبدأون كمدربي طيران أو في شركات صغيرة لتجميع الساعات، وفي جنوب أفريقيا مثلًا يتراوح راتب مدرب الطيران بين 15,000 و25,000 راند شهريًا تقريبًا. الراتب يقفز عند الانتقال لشركة طيران كطيار مساعد." },
    { q: "كم راتب الكابتن الطيار؟", a: "الكابتن يحصل تقريبًا على ضعف الطيار المساعد أو أكثر. الأرقام المنشورة: حوالي 48,000 درهم في طيران الإمارات، و92,000 إلى 120,000 ريال في طيران الرياض، و130,000 إلى 180,000 راند في جنوب أفريقيا شهريًا." },
    { q: "هل يمكنني العمل في شركة طيران كبرى فور التخرج؟", a: "نادرًا. معظم الشركات الكبرى تطلب ساعات طيران أعلى بكثير من الحد الأدنى لـ CPL، أو تقبل الخريجين فقط عبر برامج Cadet خاصة. المسار الشائع هو تجميع الساعات أولًا." },
    { q: "هل رخصة SACAA مقبولة لدى شركات الطيران في الخليج؟", a: "رخصة SACAA معتمدة وفق معايير ICAO، لكن دول الخليج تطلب عادة تحويل الرخصة أو اعتمادها محليًا (مثل GCAA في الإمارات أو GACA في السعودية). تحقق من متطلبات بلدك المستهدف قبل التخرج." },
  ],
  en: [
    { q: "How much does a pilot earn per month?", a: "It depends on the airline, country and rank. Emirates publishes about AED 32,100 a month for a first officer and AED 48,000 for a captain. In Saudi Arabia, Saudia first officers are reported at SAR 18,000–30,000, while Riyadh Air is reported at SAR 60,000 or more." },
    { q: "What does a new pilot earn after a CPL?", a: "Much less than airline pay. Most new CPL holders start as flight instructors or with small operators to build hours. In South Africa, instructors earn roughly R15,000–25,000 a month. Pay jumps once you join an airline as a first officer." },
    { q: "How much does an airline captain earn?", a: "Roughly double a first officer or more. Reported figures: about AED 48,000 at Emirates, SAR 92,000–120,000 at Riyadh Air, and R130,000–180,000 in South Africa, per month." },
    { q: "Can I work at a major airline right after graduating?", a: "Rarely. Most major airlines want far more hours than the CPL minimum, or take new graduates only through cadet programmes. The usual path is to build hours first." },
    { q: "Is a SACAA licence accepted by Gulf airlines?", a: "A SACAA licence meets ICAO standards, but Gulf states usually require conversion or local validation (GCAA in the UAE, GACA in Saudi Arabia). Check your target country's rules before you graduate." },
  ],
};

function SalaryTable({ lang }: { lang: Lang }) {
  const ar = lang === "ar";
  return (
    <div className="mt-4 overflow-x-auto rounded-xl border border-nino-line">
      <table className="w-full min-w-[480px] text-sm">
        <thead className="bg-nino-cream text-start">
          <tr>
            <th className="p-3 text-start">{ar ? "الشركة / السوق" : "Airline / market"}</th>
            <th className="p-3 text-start">{ar ? "طيار مساعد (شهريًا)" : "First officer (monthly)"}</th>
            <th className="p-3 text-start">{ar ? "كابتن (شهريًا)" : "Captain (monthly)"}</th>
          </tr>
        </thead>
        <tbody>
          {TABLE[lang].map((r) => (
            <tr key={r.market} className="border-t border-nino-line">
              <td className="p-3 font-medium">{r.market}</td>
              <td className="p-3">{r.fo}</td>
              <td className="p-3">{r.captain}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Sources({ lang }: { lang: Lang }) {
  return (
    <section id="sources">
      <h2 className="font-display text-2xl text-nino-ink">{lang === "ar" ? "مصادر الأرقام" : "Where these numbers come from"}</h2>
      <p className="mt-3 text-sm">
        {lang === "ar"
          ? "رقم طيران الإمارات منشور رسميًا من الشركة. باقي الأرقام تقديرات منشورة من مصادر مستقلة وقد تختلف حسب الأسطول والأقدمية والبدلات. آخر مراجعة: ديسمبر 2026."
          : "The Emirates figure is the airline's published package. All other figures are third-party estimates and vary with fleet, seniority and allowances. Last reviewed: December 2026."}
      </p>
      <ul className="mt-3 list-inside list-disc space-y-1 text-sm">
        {SOURCES.map((s) => (
          <li key={s.href}>
            <a href={s.href} target="_blank" rel="noopener nofollow" className="text-nino-orange hover:underline">{s.label}</a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ArabicContent() {
  return (
    <>
      <section id="quick-answer">
        <h2 className="font-display text-2xl text-nino-ink">كم راتب الطيار؟ الإجابة السريعة</h2>
        <p className="mt-3">راتب الطيار يعتمد على ثلاثة أشياء: الشركة، الدولة، والرتبة (طيار مساعد أو كابتن). هذه أحدث رواتب الطيارين الشهرية المنشورة في الأسواق التي يعمل فيها أغلب خريجي مدارس الطيران في جنوب أفريقيا:</p>
        <SalaryTable lang="ar" />
        <p className="mt-3 text-sm text-nino-ink/60">الأرقام تقريبية وقبل أو بعد البدلات حسب المصدر. التفاصيل في قسم المصادر أسفل الصفحة.</p>
      </section>

      <section id="gulf">
        <h2 className="font-display text-2xl text-nino-ink">رواتب الطيارين في الخليج</h2>
        <p className="mt-3"><strong>الإمارات:</strong> طيران الإمارات تنشر باقتها رسميًا: حوالي 32,100 درهم شهريًا للطيار المساعد و48,000 درهم للكابتن، معفاة من الضرائب، على أساس متوسط 85 ساعة طيران شهريًا، مع بدلات سكن وتعليم.</p>
        <p className="mt-3"><strong>السعودية:</strong> راتب الطيار في الخطوط السعودية يبدأ تقريبًا من 18,000 إلى 30,000 ريال للطيار المساعد، ويصل إلى 80,000 ريال أو أكثر للكابتن الأقدم. طيران الرياض الجديدة تعرض الأعلى في المنطقة حسب الأرقام المنشورة: 60,000 إلى 65,000 ريال للطيار المساعد، و92,000 إلى 120,000 ريال للكابتن. طيران ناس وطيران أديل في حدود 20,000 إلى 40,000 ريال.</p>
      </section>

      <section id="beginner">
        <h2 className="font-display text-2xl text-nino-ink">كم راتب الطيار المبتدئ؟</h2>
        <p className="mt-3">هنا الصراحة مهمة: الأرقام أعلاه لطيارين يعملون في شركات طيران. خريج CPL الجديد يبدأ عادة كمدرب طيران أو في شركة طيران صغيرة لتجميع الساعات. في جنوب أفريقيا يتراوح راتب مدرب الطيران بين 15,000 و25,000 راند شهريًا تقريبًا، والطيار المساعد المبتدئ في شركة طيران بين 35,000 و50,000 راند.</p>
        <p className="mt-3">الاستثناء هو برامج Cadet في شركات مثل الإمارات والسعودية وطيران الرياض، التي توظف خريجين جدد وتكمل تدريبهم. القبول فيها تنافسي.</p>
      </section>

      <section id="typical-path">
        <h2 className="font-display text-2xl text-nino-ink">المسار المهني والراتب خطوة بخطوة</h2>
        <ul className="mt-3 list-inside list-disc space-y-2">
          <li><strong>بعد CPL مباشرة:</strong> مدرب طيران أو طيران صغير لتجميع الساعات.</li>
          <li><strong>بعد 500 إلى 1500 ساعة:</strong> طيار مساعد في شركة إقليمية أو منخفضة التكلفة.</li>
          <li><strong>مع الخبرة:</strong> شركات الطيران الكبرى، ثم الترقية إلى كابتن، وهنا يتضاعف الراتب تقريبًا.</li>
        </ul>
      </section>

      <section id="what-affects-pay">
        <h2 className="font-display text-2xl text-nino-ink">ما الذي يحدد راتب الطيار؟</h2>
        <ul className="mt-3 list-inside list-disc space-y-2">
          <li><strong>ساعات الطيران:</strong> أكبر عامل في التوظيف والراتب.</li>
          <li><strong>الرتبة:</strong> الكابتن يحصل تقريبًا على ضعف الطيار المساعد.</li>
          <li><strong>نوع الطائرة:</strong> الطائرات عريضة البدن أعلى أجرًا من الضيقة.</li>
          <li><strong>الدولة:</strong> رواتب الخليج معفاة من الضرائب، وهذا يرفع صافي الدخل بشكل كبير.</li>
        </ul>
      </section>

      <section id="how-to-improve-chances">
        <h2 className="font-display text-2xl text-nino-ink">كيف تصل لهذه الرواتب أسرع؟</h2>
        <p className="mt-3">
          اختر مدرسة معتمدة وموثوقة (راجع{" "}<Link href="/guides/how-to-choose-a-flight-school" className="text-nino-orange hover:underline">دليل اختيار مدرسة الطيران</Link>)، أضف تصنيفات IR و ME المطلوبة في سوق العمل، وابدأ تجميع الساعات فور التخرج. ولمعرفة كم ستستثمر للوصول لهذا الراتب، راجع{" "}<Link href="/guides/flight-training-cost-south-africa" className="text-nino-orange hover:underline">تكلفة دراسة الطيران في جنوب أفريقيا</Link>.
        </p>
      </section>

      <section id="start">
        <h2 className="font-display text-2xl text-nino-ink">أول خطوة</h2>
        <p className="mt-3">
          كل هذا يبدأ برخصتك الأولى.{" "}<Link href="/apply" className="text-nino-orange hover:underline">قدّم طلبك المجاني اليوم</Link>{" "}ونرشح لك المدرسة المناسبة لميزانيتك.
        </p>
      </section>

      <Sources lang="ar" />
    </>
  );
}

function EnglishContent() {
  return (
    <>
      <section id="quick-answer">
        <h2 className="font-display text-2xl text-nino-ink">How Much Do Pilots Earn? The Quick Answer</h2>
        <p className="mt-3">Pilot salary depends on three things: the airline, the country and the rank (first officer or captain). These are the latest published monthly figures for the markets most South African flight school graduates aim for:</p>
        <SalaryTable lang="en" />
        <p className="mt-3 text-sm text-nino-ink/60">Figures are approximate; some include allowances and some don&apos;t. Details in the sources section below.</p>
      </section>

      <section id="gulf">
        <h2 className="font-display text-2xl text-nino-ink">Pilot Salaries in the Gulf</h2>
        <p className="mt-3"><strong>UAE:</strong> Emirates publishes its package: about AED 32,100 a month for a first officer and AED 48,000 for a captain, tax-free, based on an average of 85 flying hours a month, plus housing and education allowances.</p>
        <p className="mt-3"><strong>Saudi Arabia:</strong> Saudia first officers are reported at SAR 18,000–30,000 a month, rising to SAR 80,000 or more for senior captains. Riyadh Air reports the highest pay in the region: SAR 60,000–65,000 for first officers and SAR 92,000–120,000 for captains. flynas and flyadeal sit around SAR 20,000–40,000.</p>
      </section>

      <section id="beginner">
        <h2 className="font-display text-2xl text-nino-ink">What Does a New Pilot Earn?</h2>
        <p className="mt-3">To be straight with you: the figures above are for airline pilots. A new CPL holder usually starts as a flight instructor or with a small operator to build hours. In South Africa, instructors earn roughly R15,000–25,000 a month, and junior airline first officers R35,000–50,000.</p>
        <p className="mt-3">The exception is cadet programmes at airlines like Emirates, Saudia and Riyadh Air, which hire new graduates and finish their training. Entry is competitive.</p>
      </section>

      <section id="typical-path">
        <h2 className="font-display text-2xl text-nino-ink">Career Path and Pay, Step by Step</h2>
        <ul className="mt-3 list-inside list-disc space-y-2">
          <li><strong>Right after the CPL:</strong> instructing or small operators, building hours.</li>
          <li><strong>After 500–1,500 hours:</strong> first officer at a regional or low-cost airline.</li>
          <li><strong>With experience:</strong> major airlines, then command, where pay roughly doubles.</li>
        </ul>
      </section>

      <section id="what-affects-pay">
        <h2 className="font-display text-2xl text-nino-ink">What Decides a Pilot&apos;s Salary?</h2>
        <ul className="mt-3 list-inside list-disc space-y-2">
          <li><strong>Flight hours:</strong> the biggest factor in hiring and pay.</li>
          <li><strong>Rank:</strong> captains earn roughly double a first officer.</li>
          <li><strong>Aircraft:</strong> wide-body pays more than narrow-body.</li>
          <li><strong>Country:</strong> Gulf salaries are tax-free, which lifts take-home pay a lot.</li>
        </ul>
      </section>

      <section id="how-to-improve-chances">
        <h2 className="font-display text-2xl text-nino-ink">How to Get There Faster</h2>
        <p className="mt-3">
          Pick an approved, trustworthy school (see{" "}<Link href="/en/guides/how-to-choose-a-flight-school" className="text-nino-orange hover:underline">how to choose a flight school</Link>), add the IR and ME ratings employers want, and start building hours the day you graduate. To see what it costs to get there, read{" "}<Link href="/en/guides/flight-training-cost-south-africa" className="text-nino-orange hover:underline">pilot training cost in South Africa</Link>.
        </p>
      </section>

      <section id="start">
        <h2 className="font-display text-2xl text-nino-ink">The First Step</h2>
        <p className="mt-3">
          It all starts with your first licence.{" "}<Link href="/en/apply" className="text-nino-orange hover:underline">Submit your free application today</Link>{" "}and we&apos;ll match you to a school that fits your budget.
        </p>
      </section>

      <Sources lang="en" />
    </>
  );
}

export default async function JobsSalaryGuidePage() {
  const lang: Lang = await getLang();
  const kicker = lang === "ar" ? "بعد التخرج" : "After Graduation";
  const title = lang === "ar" ? "كم راتب الطيار؟ رواتب الطيارين في 2026" : "Pilot Salary in 2026: What Pilots Really Earn";
  const intro = lang === "ar"
    ? "راتب الطيار المساعد في طيران الإمارات حوالي 32,100 درهم شهريًا والكابتن 48,000 درهم. هذه رواتب الطيارين في الخليج وجنوب أفريقيا والهند بالأرقام، مع صراحة عن راتب الطيار المبتدئ."
    : "An Emirates first officer earns about AED 32,100 a month and a captain AED 48,000. Here is pilot pay across the Gulf, South Africa and India in numbers, plus an honest look at what new pilots earn.";
  const related = lang === "ar"
    ? [
        { title: "كم تستغرق دراسة الطيران حتى الاحتراف؟", href: "/guides/how-long-to-become-a-pilot" },
        { title: "الفرق بين PPL و CPL", href: "/guides/ppl-vs-cpl" },
        { title: "دراسة الطيران في جنوب أفريقيا: الدليل الشامل", href: "/guides/study-aviation-in-south-africa" },
      ]
    : [
        { title: "How Long Does It Take to Become a Professional Pilot?", href: "/en/guides/how-long-to-become-a-pilot" },
        { title: "PPL vs CPL", href: "/en/guides/ppl-vs-cpl" },
        { title: "Studying Aviation in South Africa: The Complete Guide", href: "/en/guides/study-aviation-in-south-africa" },
      ];

  return (
    <GuideArticle path="/guides/pilot-salary-and-jobs" lang={lang} kicker={kicker} title={title} intro={intro} faqItems={FAQ_ITEMS[lang]} related={related}>
      {lang === "ar" ? <ArabicContent /> : <EnglishContent />}
    </GuideArticle>
  );
}
