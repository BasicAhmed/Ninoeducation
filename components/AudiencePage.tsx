import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

// Shared layout for the "Nino for…" pages (schools, parents): dark hero,
// numbered steps, benefit grid, FAQ with schema, and a closing block.

export type Step = { title: string; body: string };
export type Benefit = { icon: LucideIcon; title: string; body: string };

export function AudiencePage({
  lang,
  kicker,
  title,
  intro,
  heroCta,
  stats,
  stepsTitle,
  steps,
  benefitsTitle,
  benefits,
  faq,
  children,
}: {
  lang: "ar" | "en";
  kicker: string;
  title: string;
  intro: string;
  heroCta?: ReactNode;
  stats?: { value: string; label: string }[];
  stepsTitle: string;
  steps: Step[];
  benefitsTitle: string;
  benefits: Benefit[];
  faq: { q: string; a: string }[];
  children?: ReactNode;
}) {
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <SiteHeader />
      <main className="flex-1" dir={lang === "ar" ? "rtl" : "ltr"}>
        <section className="bg-nino-ink px-5 pb-16 pt-32 text-white sm:px-6">
          <div className="mx-auto max-w-5xl">
            <p className="font-mono text-xs uppercase tracking-widest text-nino-orange">{kicker}</p>
            <h1 className="mt-3 max-w-3xl font-display text-4xl leading-tight md:text-6xl">{title}</h1>
            <p className="mt-5 max-w-2xl text-lg text-white/70">{intro}</p>
            {heroCta && <div className="mt-8 flex flex-wrap gap-3">{heroCta}</div>}
            {stats && stats.length > 0 && (
              <dl className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-4">
                {stats.map((s) => (
                  <div key={s.label} className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4">
                    <dt className="font-display text-3xl">{s.value}</dt>
                    <dd className="mt-1 text-xs text-white/55">{s.label}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </section>

        <section className="bg-nino-cream px-5 py-20 sm:px-6">
          <div className="mx-auto max-w-5xl">
            <h2 className="font-display text-3xl md:text-4xl">{stepsTitle}</h2>
            <ol className="mt-10 grid gap-4 md:grid-cols-2">
              {steps.map((s, i) => (
                <li key={s.title} className="flex h-full gap-4 rounded-[22px] bg-white p-6">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-nino-orange font-display text-white">{i + 1}</span>
                    <div>
                      <h3 className="font-display text-lg">{s.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-nino-ink/65">{s.body}</p>
                    </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="bg-nino-white px-5 py-20 sm:px-6">
          <div className="mx-auto max-w-5xl">
            <h2 className="font-display text-3xl md:text-4xl">{benefitsTitle}</h2>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {benefits.map(({ icon: Icon, title, body }) => (
                <div key={title} className="rounded-[22px] border border-nino-line p-6">
                  <Icon className="text-nino-orange" size={26} />
                  <h3 className="mt-4 font-display text-lg">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-nino-ink/65">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {children}

        <section className="bg-nino-white px-5 py-20 sm:px-6">
          <div className="mx-auto max-w-3xl">
            <h2 className="font-display text-3xl">{lang === "ar" ? "أسئلة شائعة" : "Questions"}</h2>
            <div className="mt-6 divide-y divide-nino-line rounded-2xl border border-nino-line">
              {faq.map((f) => (
                <details key={f.q} className="group px-5 py-4">
                  <summary className="cursor-pointer list-none font-medium marker:hidden">{f.q}</summary>
                  <p className="mt-2 text-sm leading-relaxed text-nino-ink/70">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
