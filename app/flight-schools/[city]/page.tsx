import Link from "next/link";
import { notFound } from "next/navigation";
import { GuideArticle } from "@/components/GuideArticle";
import { SchoolCard } from "@/components/SchoolCard";
import { getPublishedSchools } from "@/lib/schools";
import { getLang } from "@/lib/i18n/get-lang";
import { buildMetadata } from "@/lib/seo";
import { CITIES, getCity } from "@/lib/landing-data";
import { formatUsdRange } from "@/lib/currency";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ city: string }> };

export async function generateMetadata({ params }: Props) {
  const city = getCity((await params).city);
  if (!city) return {};
  const lang = await getLang();
  const n = city.name[lang];
  return buildMetadata({
    path: `/flight-schools/${city.slug}`,
    lang,
    title:
      lang === "ar"
        ? `مدارس الطيران في ${n} 2026: الأسعار والمطارات`
        : `Flight Schools in ${n} 2026: Fees, Airfields & Weather`,
    description:
      lang === "ar"
        ? `قائمة مدارس الطيران في ${n} مع أسعار PPL و CPL، مطارات التدريب، الطقس وتكلفة المعيشة. قارن المدارس وقدّم مجانًا.`
        : `Flight schools in ${n} with PPL and CPL prices, training airfields, weather and cost of living. Compare schools and apply free.`,
  });
}

export default async function CityPage({ params }: Props) {
  const city = getCity((await params).city);
  if (!city) notFound();
  const lang = await getLang();
  const ar = lang === "ar";
  const n = city.name[lang];

  const all = await getPublishedSchools();
  const schools = all.filter((s) => city.matchAr.includes(s.city.trim()));
  const prices = schools.length
    ? formatUsdRange(Math.min(...schools.map((s) => s.priceMinUsd)), Math.max(...schools.map((s) => s.priceMaxUsd)))
    : null;

  const others = CITIES.filter((c) => c.slug !== city.slug);
  const p = (href: string) => (ar ? href : `/en${href}`);

  const faq = ar
    ? [
        { q: `كم عدد مدارس الطيران في ${n}؟`, a: schools.length ? `نعرض حاليًا ${schools.length} مدرسة طيران معتمدة من SACAA في ${n} ومحيطها، مع أسعار ${prices}.` : `نضيف مدارس ${n} باستمرار. تواصل معنا ونرسل لك الخيارات المتاحة حاليًا.` },
        { q: `هل ${n} مكان جيد لدراسة الطيران؟`, a: `${city.weather.ar} ${city.living.ar}` },
        { q: `ما هي مطارات التدريب في ${n}؟`, a: city.airfields.ar },
        { q: "هل خدمة نينو إديوكيشن مجانية؟", a: "نعم. المدرسة هي التي تدفع لنا، وليس الطالب، ولا نتقاضى أكثر لترشيح مدرسة معينة." },
      ]
    : [
        { q: `How many flight schools are in ${n}?`, a: schools.length ? `We currently list ${schools.length} SACAA-approved flight schools in and around ${n}, priced ${prices}.` : `We're adding ${n} schools continuously. Contact us and we'll send you the options available now.` },
        { q: `Is ${n} a good place to learn to fly?`, a: `${city.weather.en} ${city.living.en}` },
        { q: `Which airfields do ${n} flight schools use?`, a: city.airfields.en },
        { q: "Is Nino Education free?", a: "Yes. Schools pay us, not students, and we aren't paid more to recommend any particular school." },
      ];

  return (
    <GuideArticle
      path={`/flight-schools/${city.slug}`}
      lang={lang}
      kicker={city.province[lang]}
      title={ar ? `مدارس الطيران في ${n}` : `Flight Schools in ${n}`}
      intro={
        ar
          ? `كل مدارس الطيران المعتمدة من SACAA في ${n}${prices ? ` بأسعار ${prices}` : ""}، مع مطارات التدريب والطقس وتكلفة المعيشة، لتقارن قبل أن تقرر.`
          : `Every SACAA-approved flight school in ${n}${prices ? `, priced ${prices}` : ""}, with training airfields, weather and cost of living so you can compare before you decide.`
      }
      faqItems={faq}
      related={[
        { title: ar ? "تكلفة دراسة الطيران في جنوب أفريقيا" : "Pilot training cost in South Africa", href: "/guides/flight-training-cost-south-africa" },
        { title: ar ? "كيف تختار مدرسة طيران" : "How to choose a flight school", href: "/guides/how-to-choose-a-flight-school" },
        { title: ar ? "سكن طلاب الطيران" : "Student accommodation", href: "/guides/student-accommodation-south-africa" },
      ]}
    >
      <section id="schools">
        <h2 className="font-display text-2xl text-nino-ink">
          {ar ? `مدارس الطيران في ${n}` : `Flight schools in ${n}`}
        </h2>
        {schools.length ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            {schools.map((s) => (
              <SchoolCard key={s.id} school={s} lang={lang} />
            ))}
          </div>
        ) : (
          <p className="mt-3">
            {ar ? "نحدّث هذه القائمة الآن. " : "We're updating this list. "}
            <Link href={p("/schools")} className="text-nino-orange hover:underline">
              {ar ? "تصفح كل مدارس الطيران في جنوب أفريقيا" : "Browse every flight school in South Africa"}
            </Link>
          </p>
        )}
      </section>

      <section id="airfields">
        <h2 className="font-display text-2xl text-nino-ink">{ar ? "مطارات التدريب" : "Training airfields"}</h2>
        <p className="mt-3">{city.airfields[lang]}</p>
        <p className="mt-3">{city.altitude[lang]}</p>
      </section>

      <section id="weather">
        <h2 className="font-display text-2xl text-nino-ink">{ar ? `الطقس والطيران في ${n}` : `Weather and flying in ${n}`}</h2>
        <p className="mt-3">{city.weather[lang]}</p>
      </section>

      <section id="living">
        <h2 className="font-display text-2xl text-nino-ink">{ar ? "الحياة والوصول" : "Living there and getting there"}</h2>
        <p className="mt-3">{city.living[lang]}</p>
        <p className="mt-3">{city.arrival[lang]}</p>
      </section>

      <section id="other-cities">
        <h2 className="font-display text-2xl text-nino-ink">{ar ? "مدن تدريب أخرى" : "Other training locations"}</h2>
        <ul className="mt-3 list-inside list-disc space-y-1">
          {others.map((c) => (
            <li key={c.slug}>
              <Link href={p(`/flight-schools/${c.slug}`)} className="text-nino-orange hover:underline">
                {ar ? `مدارس الطيران في ${c.name.ar}` : `Flight schools in ${c.name.en}`}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </GuideArticle>
  );
}
