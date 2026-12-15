import Link from "next/link";
import { notFound } from "next/navigation";
import { GuideArticle } from "@/components/GuideArticle";
import { getLang } from "@/lib/i18n/get-lang";
import { buildMetadata } from "@/lib/seo";
import { CITIES, COST_USD, NATIONALITIES, getNationality, type Nationality } from "@/lib/landing-data";
import { EgyptOfferBanner } from "@/components/EgyptOfferBanner";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ country: string }> };

const round = (n: number) => Math.round(n / 1000) * 1000;
const fmt = (n: number) => n.toLocaleString("en-US");

function localCost(n: Nationality, band: readonly [number, number]) {
  if (!n.peg) return null;
  return `${fmt(round(band[0] * n.peg.perUsd))} – ${fmt(round(band[1] * n.peg.perUsd))}`;
}

export async function generateMetadata({ params }: Props) {
  const n = getNationality((await params).country);
  if (!n) return {};
  const lang = await getLang();
  const ar = lang === "ar";
  return buildMetadata({
    path: `/pilot-training/${n.slug}`,
    lang,
    title: ar
      ? `دراسة الطيران في جنوب أفريقيا ${n.forPeople.ar}: التكلفة والرخصة 2026`
      : `Pilot Training in South Africa ${n.forPeople.en} (2026 Guide)`,
    description: ar
      ? `دليل دراسة الطيران في جنوب أفريقيا ${n.forPeople.ar}: التكلفة${n.peg ? ` بال${n.peg.nameAr}` : ""}، تحويل الرخصة في ${n.country.ar}، شركات الطيران التي توظف، والسفر. استشارة مجانية.`
      : `Studying aviation in South Africa ${n.forPeople.en.toLowerCase()}: cost${n.peg ? ` in ${n.peg.code}` : ""}, converting your licence in ${n.country.en}, which airlines hire, and travel. Free advice.`,
  });
}

export default async function NationalityPage({ params }: Props) {
  const n = getNationality((await params).country);
  if (!n) notFound();
  const lang = await getLang();
  const ar = lang === "ar";
  const p = (href: string) => (ar ? href : `/en${href}`);
  const cpl = localCost(n, COST_USD.cpl);
  const ppl = localCost(n, COST_USD.ppl);
  const cur = n.peg ? (ar ? n.peg.nameAr : n.peg.code) : "";

  const others = NATIONALITIES.filter((x) => x.slug !== n.slug && (ar ? x.arab : true));

  const faq = ar
    ? [
        { q: `كم تكلفة دراسة الطيران في جنوب أفريقيا ${n.forPeople.ar}؟`, a: `رخصة الطيار التجاري CPL من الصفر تكلف تقريبًا 40,000 إلى 100,000 دولار${cpl ? ` (حوالي ${cpl} ${cur})` : ""} حسب المدرسة والبرنامج، قبل السكن والمعيشة. هذا غالبًا أقل من أوروبا وأمريكا وأستراليا.` },
        { q: `هل رخصة الطيران من جنوب أفريقيا معترف بها في ${n.country.ar}؟`, a: n.authority.ar },
        { q: `هل أحتاج تأشيرة لدراسة الطيران في جنوب أفريقيا؟`, a: "نعم، تحتاج تأشيرة دراسة لجنوب أفريقيا، وتقدّم عليها من بلدك (أو بلد إقامتك) بعد الحصول على خطاب القبول من المدرسة. نساعدك في الأوراق، وتجد التفاصيل في دليل التأشيرة." },
        { q: "كم مدة دراسة الطيران؟", a: "من 12 إلى 18 شهرًا في الغالب من الصفر حتى رخصة CPL، حسب الطقس وتفرغك ونوع البرنامج." },
        { q: "هل خدمة نينو إديوكيشن مجانية؟", a: "نعم، مجانية تمامًا للطالب. المدرسة هي التي تدفع لنا." },
      ]
    : [
        { q: `How much does pilot training in South Africa cost ${n.forPeople.en.toLowerCase()}?`, a: `A CPL from zero costs roughly $40,000–100,000${cpl ? ` (about ${n.peg!.code} ${cpl})` : ""} depending on the school and programme, before housing and living costs. That's usually less than Europe, the US or Australia.` },
        { q: `Is a South African pilot licence recognised in ${n.country.en}?`, a: n.authority.en },
        { q: "Do I need a visa to train in South Africa?", a: "Yes, you need a South African study visa, which you apply for from your home country (or country of residence) once the school issues your acceptance letter. We help with the paperwork; details are in our visa guide." },
        { q: "How long does pilot training take?", a: "Usually 12–18 months from zero to a CPL, depending on weather, your availability and the programme." },
        { q: "Is Nino Education free?", a: "Yes, completely free for students. Schools pay us." },
      ];

  return (
    <GuideArticle
      path={`/pilot-training/${n.slug}`}
      lang={lang}
      kicker={ar ? n.country.ar : n.country.en.replace(/^the /, "The ")}
      title={ar ? `دراسة الطيران في جنوب أفريقيا ${n.forPeople.ar}` : `Pilot Training in South Africa ${n.forPeople.en}`}
      intro={
        ar
          ? `كل ما يحتاجه الطالب من ${n.country.ar} ليصبح طيارًا في جنوب أفريقيا: التكلفة${n.peg ? ` بال${n.peg.nameAr}` : ""}، تحويل الرخصة عند العودة، شركات الطيران التي توظف، والسفر.`
          : `Everything a student from ${n.country.en} needs to become a pilot in South Africa: cost${n.peg ? ` in ${n.peg.code}` : ""}, converting your licence back home, which airlines hire, and getting there.`
      }
      faqItems={faq}
      related={[
        { title: ar ? "تكلفة دراسة الطيران في جنوب أفريقيا" : "Pilot training cost in South Africa", href: "/guides/flight-training-cost-south-africa" },
        { title: ar ? "تأشيرة الدراسة في جنوب أفريقيا" : "South Africa study visa", href: "/guides/south-africa-study-visa" },
        { title: ar ? "كم راتب الطيار؟" : "Pilot salary 2026", href: "/guides/pilot-salary-and-jobs" },
      ]}
    >
      {n.slug === "egypt" && <EgyptOfferBanner lang={lang} />}
      <section id="why">
        <h2 className="font-display text-2xl text-nino-ink">
          {ar ? `لماذا يختار طلاب ${n.country.ar} جنوب أفريقيا؟` : `Why students from ${n.country.en} choose South Africa`}
        </h2>
        <ul className="mt-3 list-inside list-disc space-y-2">
          {ar ? (
            <>
              <li><strong>التكلفة:</strong> تدريب أرخص بكثير من أوروبا وأمريكا لنفس الرخصة.</li>
              <li><strong>الطقس:</strong> أيام طيران صافية كثيرة في السنة، فتنتهي أسرع.</li>
              <li><strong>الرخصة:</strong> رخصة SACAA وفق معايير منظمة الطيران المدني الدولي ICAO.</li>
              <li><strong>اللغة:</strong> التدريب بالإنجليزية، لغة الطيران في العالم.</li>
            </>
          ) : (
            <>
              <li><strong>Cost:</strong> far cheaper than Europe or the US for the same licence.</li>
              <li><strong>Weather:</strong> many clear flying days a year, so you finish sooner.</li>
              <li><strong>Licence:</strong> a SACAA licence built to ICAO standards.</li>
              <li><strong>Language:</strong> training in English, the language of aviation.</li>
            </>
          )}
        </ul>
      </section>

      <section id="cost">
        <h2 className="font-display text-2xl text-nino-ink">
          {ar ? `التكلفة${n.peg ? ` بال${n.peg.nameAr}` : ""}` : `Cost${n.peg ? ` in ${n.peg.code}` : ""}`}
        </h2>
        <div className="mt-4 overflow-x-auto rounded-xl border border-nino-line">
          <table className="w-full min-w-[420px] text-sm">
            <thead className="bg-nino-cream">
              <tr>
                <th className="p-3 text-start">{ar ? "الرخصة" : "Licence"}</th>
                <th className="p-3 text-start">{ar ? "بالدولار" : "USD"}</th>
                {n.peg && <th className="p-3 text-start">{ar ? `بال${n.peg.nameAr}` : n.peg.code}</th>}
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-nino-line">
                <td className="p-3">PPL</td>
                <td className="p-3">$15,000 – 25,000</td>
                {ppl && <td className="p-3">{ppl}</td>}
              </tr>
              <tr className="border-t border-nino-line">
                <td className="p-3">{ar ? "CPL من الصفر" : "CPL from zero"}</td>
                <td className="p-3">$40,000 – 100,000</td>
                {cpl && <td className="p-3">{cpl}</td>}
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm">
          {ar ? "رسوم التدريب فقط، قبل السكن والمعيشة. " : "Training fees only, before housing and living costs. "}
          <Link href={p("/calculator")} className="text-nino-orange hover:underline">
            {ar ? "احسب ميزانيتك الكاملة" : "Calculate your full budget"}
          </Link>
        </p>
      </section>

      <section id="licence">
        <h2 className="font-display text-2xl text-nino-ink">
          {ar ? `تحويل رخصتك في ${n.country.ar}` : `Converting your licence in ${n.country.en}`}
        </h2>
        <p className="mt-3">{n.authority[lang]}</p>
      </section>

      <section id="jobs">
        <h2 className="font-display text-2xl text-nino-ink">
          {ar ? "أين تعمل بعد التخرج؟" : "Where you can work after training"}
        </h2>
        <p className="mt-3">{n.airlines[lang]}</p>
        {n.salary && <p className="mt-3">{n.salary[lang]}</p>}
        <p className="mt-3">
          <Link href={p("/guides/pilot-salary-and-jobs")} className="text-nino-orange hover:underline">
            {ar ? "رواتب الطيارين بالتفصيل" : "Pilot salaries in detail"}
          </Link>
        </p>
      </section>

      <section id="travel">
        <h2 className="font-display text-2xl text-nino-ink">{ar ? "السفر والتأشيرة" : "Travel and visa"}</h2>
        <p className="mt-3">{n.route[lang]}</p>
        <p className="mt-3">
          {ar ? "تحتاج تأشيرة دراسة قبل السفر. " : "You need a study visa before you travel. "}
          <Link href={p("/guides/south-africa-study-visa")} className="text-nino-orange hover:underline">
            {ar ? "دليل تأشيرة الدراسة خطوة بخطوة" : "Study visa guide, step by step"}
          </Link>
        </p>
      </section>

      <section id="where">
        <h2 className="font-display text-2xl text-nino-ink">{ar ? "أين تتدرب؟" : "Where to train"}</h2>
        <ul className="mt-3 list-inside list-disc space-y-1">
          {CITIES.map((c) => (
            <li key={c.slug}>
              <Link href={p(`/flight-schools/${c.slug}`)} className="text-nino-orange hover:underline">
                {ar ? `مدارس الطيران في ${c.name.ar}` : `Flight schools in ${c.name.en}`}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="other-countries">
        <h2 className="font-display text-2xl text-nino-ink">{ar ? "أدلة لدول أخرى" : "Guides for other countries"}</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {others.map((x) => (
            <li key={x.slug}>
              <Link
                href={p(`/pilot-training/${x.slug}`)}
                className="inline-block rounded-full border border-nino-line px-3 py-1 text-sm hover:border-nino-orange"
              >
                {ar ? x.country.ar : x.country.en.replace(/^the /, "The ")}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </GuideArticle>
  );
}
