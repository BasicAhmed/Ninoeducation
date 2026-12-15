import Link from "next/link";
import { notFound } from "next/navigation";
import { GuideArticle } from "@/components/GuideArticle";
import { getLang } from "@/lib/i18n/get-lang";
import { buildMetadata } from "@/lib/seo";
import { SA_GUIDES, getSaGuide } from "@/lib/sa-guides";
import { getPublishedSchools } from "@/lib/schools";
import { zar } from "@/lib/currency";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  const g = getSaGuide(topic);
  if (!g) return {};
  const lang = await getLang();
  return buildMetadata({ path: `/become-a-pilot/${g.slug}`, lang, title: g.metaTitle[lang], description: g.description[lang] });
}

export default async function SaGuidePage({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  const g = getSaGuide(topic);
  if (!g) notFound();
  const lang = await getLang();
  const ar = lang === "ar";
  const p = (href: string) => (ar ? href : `/en${href}`);
  const schools = (await getPublishedSchools()).filter((s) => s.licenses.includes("CPL")).sort((a, b) => a.priceMinUsd - b.priceMinUsd).slice(0, 5);

  return (
    <GuideArticle
      path={`/become-a-pilot/${g.slug}`}
      lang={lang}
      kicker={ar ? "للجنوب أفريقيين" : "For South Africans"}
      title={g.title[lang]}
      intro={g.intro[lang]}
      faqItems={g.faq.map((f) => ({ q: f.q[lang], a: f.a[lang] }))}
      nextPrompt={g.prompt[lang]}
      related={[
        { title: ar ? "كيف تصبح طيارًا في جنوب أفريقيا" : "How to become a pilot in South Africa", href: "/become-a-pilot" },
        ...SA_GUIDES.filter((x) => x.slug !== g.slug).map((x) => ({ title: x.title[lang], href: `/become-a-pilot/${x.slug}` })),
      ]}
    >
      {g.sections.map((s) => (
        <section key={s.h.en}>
          <h2 className="font-display text-2xl text-nino-ink">{s.h[lang]}</h2>
          {s.p?.map((x) => (
            <p key={x.en} className="mt-3">
              {x[lang]}
            </p>
          ))}
          {s.list && (
            <ul className="mt-3 list-inside list-disc space-y-2">
              {s.list.map((x) => (
                <li key={x.en}>{x[lang]}</li>
              ))}
            </ul>
          )}
        </section>
      ))}

      {schools.length > 0 && (
        <section>
          <h2 className="font-display text-2xl text-nino-ink">{ar ? "مدارس CPL بأسعارها الحالية" : "CPL schools and their current fees"}</h2>
          <ul className="mt-3 space-y-2">
            {schools.map((s) => (
              <li key={s.slug}>
                <Link href={p(`/schools/${s.slug}`)} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-nino-line px-4 py-3 hover:border-nino-orange">
                  <span className="font-medium">{ar ? s.nameAr : s.nameEn || s.nameAr}</span>
                  <span className="text-sm text-nino-ink/65">
                    {ar ? "من" : "from"} ≈ {zar(s.priceMinUsd)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {g.sources && (
        <p className="text-xs text-nino-ink/50">
          {ar ? "المصادر: " : "Sources: "}
          {g.sources.map((s, i) => (
            <span key={s.url}>
              {i ? " · " : ""}
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline">
                {s.label}
              </a>
            </span>
          ))}
        </p>
      )}
    </GuideArticle>
  );
}
