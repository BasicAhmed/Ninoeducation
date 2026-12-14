import Link from "next/link";
import { GuideArticle } from "@/components/GuideArticle";
import { pageMetadata } from "@/lib/seo";
import { getLang } from "@/lib/i18n/get-lang";
import type { Lang } from "@/lib/i18n/dictionaries";

export const generateMetadata = () =>
  pageMetadata("/guides/best-country-to-study-aviation", { type: "article" });

// Zero-to-CPL training cost estimates (USD) from The Flying Engineer's
// 2026 country comparison, except Egypt (Dirasa Abroad). Training only,
// before living costs.
type Row = { ar: string; en: string; cost: string; noteAr: string; noteEn: string };

const ROWS: Row[] = [
  { ar: "الفلبين", en: "Philippines", cost: "$35,000 – 50,000", noteAr: "رخيصة، لكن موسم الأعاصير يؤخر التدريب.", noteEn: "Cheap, but typhoon season delays training." },
  { ar: "أستراليا", en: "Australia", cost: "$38,000 – 50,000", noteAr: "جودة عالية، لكن المعيشة والتأشيرة مكلفة.", noteEn: "High quality, but living costs and visas are expensive." },
  { ar: "جنوب أفريقيا", en: "South Africa", cost: "$40,000 – 55,000", noteAr: "طقس صافٍ، معيشة رخيصة، ورخصة وفق ICAO. البرامج المتكاملة في بعض المدارس أغلى.", noteEn: "Clear weather, low living costs, ICAO-standard licence. Integrated programmes at some schools cost more." },
  { ar: "كندا", en: "Canada", cost: "$45,000 – 55,000", noteAr: "شتاء طويل يقلل أيام الطيران.", noteEn: "Long winters cut flying days." },
  { ar: "مصر", en: "Egypt", cost: "$50,000 – 60,000", noteAr: "قريبة للطلاب العرب، والتكلفة تختلف حسب الأكاديمية.", noteEn: "Close for Arab students; cost varies by academy." },
  { ar: "الهند", en: "India", cost: "$54,000 – 66,000", noteAr: "انتظار طويل في كثير من المدارس.", noteEn: "Long waiting times at many schools." },
  { ar: "أمريكا", en: "USA", cost: "$70,000 – 130,000", noteAr: "مدارس ممتازة، لكن التكلفة والتأشيرة (M-1) أصعب.", noteEn: "Excellent schools, but higher cost and M-1 visa hurdles." },
  { ar: "بريطانيا", en: "UK", cost: "$100,000 – 140,000", noteAr: "الأغلى، وطقس متقلب.", noteEn: "The most expensive, with changeable weather." },
];

const SOURCES = [
  { label: "The Flying Engineer — CPL cost by country (2026)", href: "https://theflyingengineer.com/commercial-pilot-training-costs-by-country/" },
  { label: "Dirasa Abroad — Studying aviation in Egypt", href: "https://www.dirasaabroad.com/study-aviation-in-egypt/" },
];

const FAQ_ITEMS = {
  ar: [
    { q: "ما هي أفضل دولة لدراسة الطيران؟", a: "لا توجد دولة أفضل للجميع. للطالب العربي أو الهندي الذي يريد رخصة معترفًا بها بتكلفة معقولة، جنوب أفريقيا من أفضل الخيارات: تكلفة CPL حوالي 40,000 إلى 55,000 دولار، طقس صافٍ معظم السنة، ومعيشة أرخص من أوروبا وأمريكا." },
    { q: "ما هي أرخص دولة لدراسة الطيران؟", a: "الفلبين من الأرخص (حوالي 35,000 إلى 50,000 دولار)، تليها أستراليا وجنوب أفريقيا. لكن احسب المعيشة والوقت الضائع بسبب الطقس، لا رسوم التدريب فقط." },
    { q: "هل دراسة الطيران في جنوب أفريقيا أفضل من مصر؟", a: "التكلفة متقاربة، لكن جنوب أفريقيا فيها عدد كبير من المدارس والمطارات وطقس طيران ممتاز، والتدريب بالإنجليزية بالكامل. مصر أقرب ثقافيًا وجغرافيًا. القرار يعتمد على ميزانيتك والبلد الذي تريد العمل فيه." },
    { q: "هل رخصة جنوب أفريقيا معترف بها دوليًا؟", a: "رخصة SACAA مبنية على معايير ICAO، وتُحوّل في أغلب الدول عبر إجراءات تحويل لدى هيئة الطيران في البلد المستهدف." },
  ],
  en: [
    { q: "Which is the best country to study aviation?", a: "No country is best for everyone. For an Arab or Indian student who wants a recognised licence at a sensible cost, South Africa is one of the strongest options: a CPL costs around $40,000–55,000, the weather is clear most of the year, and living costs are lower than Europe or the US." },
    { q: "What is the cheapest country for pilot training?", a: "The Philippines is among the cheapest (about $35,000–50,000), followed by Australia and South Africa. But count living costs and weather delays too, not just training fees." },
    { q: "Is South Africa better than Egypt for pilot training?", a: "Costs are similar, but South Africa has far more schools and airfields, excellent flying weather, and training entirely in English. Egypt is closer culturally and geographically. It depends on your budget and where you want to work." },
    { q: "Is a South African licence recognised internationally?", a: "A SACAA licence is built to ICAO standards and can be converted in most countries through the local aviation authority's conversion process." },
  ],
};

function CostTable({ lang }: { lang: Lang }) {
  const ar = lang === "ar";
  return (
    <div className="mt-4 overflow-x-auto rounded-xl border border-nino-line">
      <table className="w-full min-w-[520px] text-sm">
        <thead className="bg-nino-cream">
          <tr>
            <th className="p-3 text-start">{ar ? "الدولة" : "Country"}</th>
            <th className="p-3 text-start">{ar ? "تكلفة CPL من الصفر" : "CPL from zero"}</th>
            <th className="p-3 text-start">{ar ? "ملاحظة" : "Note"}</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.en} className={`border-t border-nino-line ${r.en === "South Africa" ? "bg-nino-orange/10 font-medium" : ""}`}>
              <td className="p-3">{ar ? r.ar : r.en}</td>
              <td className="p-3">{r.cost}</td>
              <td className="p-3">{ar ? r.noteAr : r.noteEn}</td>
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
      <h2 className="font-display text-2xl text-nino-ink">{lang === "ar" ? "مصادر الأرقام" : "Sources"}</h2>
      <p className="mt-3 text-sm">
        {lang === "ar"
          ? "تقديرات رسوم التدريب فقط، منشورة في 2026، وتختلف حسب المدرسة وسعر الصرف. آخر مراجعة: ديسمبر 2026."
          : "Training-fee estimates only, published in 2026; they vary by school and exchange rate. Last reviewed: December 2026."}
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
      <section id="compare">
        <h2 className="font-display text-2xl text-nino-ink">مقارنة تكلفة دراسة الطيران حسب الدولة</h2>
        <p className="mt-3">تكلفة رخصة الطيار التجاري CPL من الصفر في أشهر دول تدريب الطيارين، من الأرخص للأغلى:</p>
        <CostTable lang="ar" />
      </section>

      <section id="how-to-choose">
        <h2 className="font-display text-2xl text-nino-ink">كيف تختار الدولة المناسبة؟</h2>
        <ul className="mt-3 list-inside list-disc space-y-2">
          <li><strong>التكلفة الكاملة:</strong> رسوم التدريب + السكن + المعيشة + التأشيرة. دولة رسومها أرخص قد تكون أغلى إذا طالت مدة التدريب.</li>
          <li><strong>الطقس:</strong> كل يوم لا تطير فيه يطيل الدراسة ويرفع التكلفة.</li>
          <li><strong>الاعتراف بالرخصة:</strong> اختر رخصة مبنية على معايير ICAO يمكن تحويلها في بلد عملك.</li>
          <li><strong>التأشيرة:</strong> بعض الدول تأشيرتها صعبة للطلاب العرب.</li>
          <li><strong>اللغة والبيئة:</strong> التدريب بالإنجليزية يجهزك لسوق العمل الدولي.</li>
        </ul>
      </section>

      <section id="why-south-africa">
        <h2 className="font-display text-2xl text-nino-ink">لماذا جنوب أفريقيا؟</h2>
        <p className="mt-3">جنوب أفريقيا تجمع التوازن الأفضل لأغلب الطلاب العرب والهنود: تكلفة متوسطة، طقس طيران صافٍ معظم السنة، عشرات المدارس المعتمدة من SACAA، مطاعم حلال وجالية مسلمة كبيرة، ورحلات مباشرة من دبي والدوحة.</p>
        <p className="mt-3">
          اعرف التفاصيل في{" "}<Link href="/guides/study-aviation-in-south-africa" className="text-nino-orange hover:underline">دليل دراسة الطيران في جنوب أفريقيا</Link>، أو{" "}<Link href="/schools" className="text-nino-orange hover:underline">قارن مدارس الطيران وأسعارها</Link>.
        </p>
      </section>

      <Sources lang="ar" />
    </>
  );
}

function EnglishContent() {
  return (
    <>
      <section id="compare">
        <h2 className="font-display text-2xl text-nino-ink">Pilot Training Cost by Country</h2>
        <p className="mt-3">The cost of a Commercial Pilot Licence from zero in the most popular training countries, cheapest first:</p>
        <CostTable lang="en" />
      </section>

      <section id="how-to-choose">
        <h2 className="font-display text-2xl text-nino-ink">How to Choose the Right Country</h2>
        <ul className="mt-3 list-inside list-disc space-y-2">
          <li><strong>Total cost:</strong> training + housing + living + visa. Cheaper fees can end up costing more if training drags on.</li>
          <li><strong>Weather:</strong> every day you can&apos;t fly adds time and money.</li>
          <li><strong>Licence recognition:</strong> choose an ICAO-standard licence you can convert where you want to work.</li>
          <li><strong>Visa:</strong> some countries are hard to get a student visa for.</li>
          <li><strong>Language:</strong> training in English prepares you for the international job market.</li>
        </ul>
      </section>

      <section id="why-south-africa">
        <h2 className="font-display text-2xl text-nino-ink">Why South Africa?</h2>
        <p className="mt-3">South Africa offers the best balance for most Arab and Indian students: mid-range cost, clear flying weather most of the year, dozens of SACAA-approved schools, halal food and a large Muslim community, and direct flights from Dubai and Doha.</p>
        <p className="mt-3">
          Read the{" "}<Link href="/en/guides/study-aviation-in-south-africa" className="text-nino-orange hover:underline">complete guide to pilot training in South Africa</Link>, or{" "}<Link href="/en/schools" className="text-nino-orange hover:underline">compare flight schools and their fees</Link>.
        </p>
      </section>

      <Sources lang="en" />
    </>
  );
}

export default async function BestCountryPage() {
  const lang: Lang = await getLang();
  const ar = lang === "ar";
  return (
    <GuideArticle
      path="/guides/best-country-to-study-aviation"
      lang={lang}
      kicker={ar ? "مقارنة الدول" : "Country Comparison"}
      title={ar ? "أفضل دولة لدراسة الطيران 2026: مقارنة التكلفة" : "Best Country to Study Aviation in 2026: Cost Compared"}
      intro={
        ar
          ? "أين تدرس الطيران؟ قارنا تكلفة رخصة CPL في 8 دول من الفلبين (35,000 دولار) حتى بريطانيا (140,000 دولار)، مع الطقس والتأشيرة والاعتراف بالرخصة."
          : "Where should you train? We compared the cost of a CPL in 8 countries, from the Philippines ($35,000) to the UK ($140,000), along with weather, visas and licence recognition."
      }
      faqItems={FAQ_ITEMS[lang]}
      related={
        ar
          ? [
              { title: "دراسة الطيران في جنوب أفريقيا", href: "/guides/study-aviation-in-south-africa" },
              { title: "تكلفة دراسة الطيران في جنوب أفريقيا", href: "/guides/flight-training-cost-south-africa" },
              { title: "شروط دراسة الطيران", href: "/guides/pilot-requirements" },
            ]
          : [
              { title: "Pilot training in South Africa", href: "/en/guides/study-aviation-in-south-africa" },
              { title: "Pilot training cost in South Africa", href: "/en/guides/flight-training-cost-south-africa" },
              { title: "Requirements to become a pilot", href: "/en/guides/pilot-requirements" },
            ]
      }
    >
      {ar ? <ArabicContent /> : <EnglishContent />}
    </GuideArticle>
  );
}
