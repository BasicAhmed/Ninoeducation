"use client";

import { Sparkles } from "lucide-react";
import type { Lang } from "@/lib/i18n/dictionaries";
import { AskNino } from "./AskNino";
import { QuickLead } from "@/components/QuickLead";

const T = {
  ar: {
    kicker: "مستشارك الذكي · مجاني",
    title: "اسأل نينو، واحصل على خطة طيار مخصصة لك",
    body: "يرد فورًا بالعربي، يرشح لك المدارس المناسبة لميزانيتك، ويجهز لك خطة PDF كاملة بالتكلفة والجدول الزمني.",
    cta: "ابدأ المحادثة",
    chips: ["كم تكلفة دراسة الطيران؟", "أي مدرسة تناسب ميزانيتي؟", "هل تنطبق علي الشروط؟"],
  },
  en: {
    kicker: "Your AI advisor · Free",
    title: "Ask Nino and get your personal Pilot Plan",
    body: "Instant answers, schools matched to your budget, and a full PDF plan with costs and timeline.",
    cta: "Start the conversation",
    chips: ["How much does pilot training cost?", "Which school fits my budget?", "Do I meet the requirements?"],
  },
};

/**
 * The site's main call to action: open the AI advisor, optionally with a
 * question about this page. Falls back to the short lead form when the
 * advisor isn't enabled.
 */
export function AdvisorCTA({ lang, enabled, topic, tone = "light" }: { lang: Lang; enabled: boolean; topic?: string; tone?: "light" | "dark" }) {
  if (!enabled) return <QuickLead lang={lang} interest={topic ?? ""} tone={tone} />;
  const t = T[lang];
  const consult = lang === "en" ? "/en/consultation" : "/consultation";
  const chips = topic ? [topic, ...t.chips.slice(0, 2)] : t.chips;
  const dark = tone === "dark";
  return (
    <div className={`overflow-hidden rounded-3xl p-6 md:p-8 ${dark ? "bg-nino-ink text-white" : "border border-nino-line bg-white"}`}>
      <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-nino-orange">
        <Sparkles size={14} /> {t.kicker}
      </p>
      <p className="mt-3 font-display text-2xl md:text-3xl">{t.title}</p>
      <p className={`mt-2 text-sm ${dark ? "text-white/65" : "text-nino-ink/65"}`}>{t.body}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {chips.map((c) => (
          <AskNino
            key={c}
            prompt={c}
            fallbackHref={consult}
            icon={false}
            className={`rounded-full border px-3.5 py-2 text-sm transition ${dark ? "border-white/20 hover:border-nino-orange" : "border-nino-orange/40 hover:border-nino-orange"}`}
          >
            {c}
          </AskNino>
        ))}
      </div>
      <AskNino
        fallbackHref={consult}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-nino-orange px-6 py-3.5 font-medium text-white transition hover:brightness-110"
      >
        {t.cta}
      </AskNino>
    </div>
  );
}
