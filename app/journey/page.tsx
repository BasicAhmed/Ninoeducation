import { pageMetadata } from "@/lib/seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { JourneyTimeline } from "@/components/JourneyTimeline";
import { getLang } from "@/lib/i18n/get-lang";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { NextStep } from "@/components/NextStep";

export const generateMetadata = () => pageMetadata("/journey");

export default async function JourneyPage() {
  const lang = await getLang();
  const dict = dictionaries[lang];
  const t = dict.journey;

  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-nino-cream">
        <div className="mx-auto max-w-3xl px-6 pb-10 pt-28">
          <p className="font-mono text-xs uppercase tracking-widest text-nino-orange">
            {t.kicker}
          </p>
          <h1 className="mt-3 font-display text-4xl md:text-5xl">{t.title}</h1>
          <p className="mt-3 max-w-xl text-nino-ink/70">{t.subtitle}</p>

          <div className="mt-10">
            <JourneyTimeline lang={lang} />
          </div>
          <NextStep
            lang={lang}
            source="journey"
            className="mt-12"
            prompt={lang === "en" ? "I've read the journey steps. Help me start step one and build my Pilot Plan." : "قرأت خطوات الرحلة. ساعدني أبدأ الخطوة الأولى وأجهز خطة الطيار."}
          />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
