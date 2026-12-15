"use client";

import Link from "next/link";
import { track } from "@vercel/analytics";
import { AskNino } from "@/components/advisor/AskNino";

// The conversion block every flow ends on: talk to Nino (who builds the
// Pilot Plan and registers the student) or apply directly. `prompt`
// carries what the visitor just did, so Nino picks up from there.

const T = {
  ar: { title: "خطوتك التالية", body: "نينو يكمل معك من هنا: يجهز خطة طيار بالمدارس والتكلفة، ويسجلك مجانًا.", ask: "اسأل نينو", apply: "قدّم مجانًا" },
  en: { title: "Your next step", body: "Nino picks up from here: a Pilot Plan with schools and full cost, and free registration.", ask: "Ask Nino", apply: "Apply free" },
};

export function NextStep({
  lang,
  prompt,
  source,
  title,
  body,
  tone = "dark",
  className = "",
}: {
  lang: "ar" | "en";
  prompt: string;
  source: string;
  title?: string;
  body?: string;
  tone?: "dark" | "light";
  className?: string;
}) {
  const t = T[lang];
  const dark = tone === "dark";
  return (
    <div className={`rounded-[24px] p-6 sm:p-8 ${dark ? "bg-nino-ink text-white" : "border-2 border-nino-orange bg-white"} ${className}`}>
      <h3 className="font-display text-2xl">{title ?? t.title}</h3>
      <p className={`mt-2 text-sm leading-relaxed ${dark ? "text-white/70" : "text-nino-ink/65"}`}>{body ?? t.body}</p>
      <div className="mt-5 flex flex-wrap gap-2.5" onClick={() => track("next_step_click", { source })}>
        <AskNino
          prompt={prompt}
          fallbackHref={lang === "en" ? "/en/apply" : "/apply"}
          className="inline-flex items-center gap-2 rounded-full bg-nino-orange px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#ff6a24] active:scale-95"
        >
          {t.ask}
        </AskNino>
        <Link
          href={lang === "en" ? "/en/apply" : "/apply"}
          className={`rounded-full px-6 py-3 text-sm font-semibold transition active:scale-95 ${dark ? "border border-white/40 hover:bg-white/10" : "border border-nino-ink/20 hover:bg-nino-cream"}`}
        >
          {t.apply}
        </Link>
      </div>
    </div>
  );
}
