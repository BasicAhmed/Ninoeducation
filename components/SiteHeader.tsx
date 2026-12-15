import { localHref } from "@/lib/i18n/href";
import Image from "next/image";
import Link from "next/link";
import { MobileNav } from "@/components/MobileNav";
import { LanguageToggle } from "@/components/LanguageToggle";
import { getLang } from "@/lib/i18n/get-lang";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { AskNino } from "@/components/advisor/AskNino";

// tone="light" is for pages that open on a dark photo (the home hero):
// white nav text and controls instead of ink.
export async function SiteHeader({ tone = "dark" }: { tone?: "dark" | "light" } = {}) {
  const light = tone === "light";
  const lang = await getLang();
  const t = dictionaries[lang].nav;

  return (
    <header className="absolute inset-x-0 top-0 z-20 bg-transparent">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link href={localHref(lang, "/")}>
          <Image
            src="/brand/nino-icon-color.svg"
            alt="نينو إديوكيشن"
            width={52}
            height={52}
            priority
          />
        </Link>
        <nav className={`hidden gap-8 text-sm font-medium md:flex ${light ? "text-white/85" : ""}`}>
          <Link href={localHref(lang, "/schools")} className="hover:text-nino-orange">
            {t.schools}
          </Link>
          <Link href={localHref(lang, "/accommodation")} className="hover:text-nino-orange">
            {t.accommodation}
          </Link>
          <Link href={localHref(lang, "/quiz")} className="hover:text-nino-orange">
            {t.quiz}
          </Link>
          <Link href={localHref(lang, "/calculator")} className="hover:text-nino-orange">
            {t.calculator}
          </Link>
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageToggle lang={lang} tone={tone} />
          <MobileNav lang={lang} tone={tone} />
          <AskNino
            fallbackHref={localHref(lang, "/apply")}
            className={`hidden items-center gap-1.5 rounded-full border px-4 py-2.5 text-sm font-medium transition sm:inline-flex ${tone === "light" ? "border-white/40 text-white hover:bg-white/10" : "border-nino-ink/20 hover:border-nino-orange hover:text-nino-orange"}`}
          >
            {lang === "en" ? "Ask Nino" : "اسأل نينو"}
          </AskNino>
          <Link
            href={localHref(lang, "/apply")}
            className="rounded-full bg-nino-orange px-4 py-2.5 text-xs font-medium text-nino-white transition hover:bg-nino-ink sm:px-5 sm:text-sm"
          >
            {t.apply}
          </Link>
        </div>
      </div>
    </header>
  );
}
