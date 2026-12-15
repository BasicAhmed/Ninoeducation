import { AskNino } from "@/components/advisor/AskNino";
import { localHref } from "@/lib/i18n/href";
import { CITIES, NATIONALITIES } from "@/lib/landing-data";
import Link from "next/link";
import { WHATSAPP_COMMUNITY_LINK } from "@/lib/constants";
import { getLang } from "@/lib/i18n/get-lang";
import { dictionaries } from "@/lib/i18n/dictionaries";

export async function SiteFooter() {
  const lang = await getLang();
  const t = dictionaries[lang].footer;
  const nav = dictionaries[lang].nav;

  return (
    <footer className="border-t border-nino-line bg-nino-white text-nino-ink/70">
      <div className="mx-auto max-w-6xl px-6 py-12 text-sm">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <p className="font-display text-lg text-nino-ink">{t.brand}</p>
            <p className="mt-2 max-w-xs">{t.tagline}</p>
          </div>
          <div>
            <p className="font-medium text-nino-ink">{t.linksHeading}</p>
            <ul className="mt-2 grid grid-cols-2 gap-x-6 gap-y-2">
              <li>
                <Link href={localHref(lang, "/schools")} className="hover:text-nino-orange">
                  {nav.schools}
                </Link>
              </li>
              <li>
                <Link href={localHref(lang, "/accommodation")} className="hover:text-nino-orange">
                  {nav.accommodation}
                </Link>
              </li>
              <li>
                <Link href={localHref(lang, "/apply")} className="hover:text-nino-orange">
                  {nav.apply}
                </Link>
              </li>
              <li>
                <Link href={localHref(lang, "/track")} className="hover:text-nino-orange">
                  {t.track}
                </Link>
              </li>
              <li>
                <Link href={localHref(lang, "/guides/study-aviation-in-south-africa")} className="hover:text-nino-orange">
                  {t.guide}
                </Link>
              </li>
              <li>
                <Link href={localHref(lang, "/journey")} className="hover:text-nino-orange">
                  {t.journeyLink}
                </Link>
              </li>
              <li>
                <Link href={localHref(lang, "/about")} className="hover:text-nino-orange">
                  {t.aboutLink}
                </Link>
              </li>
              <li>
                <Link href={localHref(lang, "/dashboard")} className="hover:text-nino-orange">
                  {t.dashboardLink}
                </Link>
              </li>
              <li>
                <Link href={localHref(lang, "/scholarships")} className="hover:text-nino-orange">
                  {t.scholarshipsLink}
                </Link>
              </li>
              <li>
                <Link href={localHref(lang, "/consultation")} className="hover:text-nino-orange">
                  {t.consultationLink}
                </Link>
              </li>
              {(
                [
                  ["/become-a-pilot", lang === "en" ? "For South Africans" : "للجنوب أفريقيين"],
                  ["/for-parents", lang === "en" ? "For parents" : "لأولياء الأمور"],
                  ["/for-schools", lang === "en" ? "For flight schools" : "لمدارس الطيران"],
                ] as const
              ).map(([href, label]) => (
                <li key={href}>
                  <Link href={localHref(lang, href)} className="hover:text-nino-orange">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-medium text-nino-ink">{t.contactHeading}</p>
            <AskNino fallbackHref={localHref(lang, "/consultation")} icon={false} className="mt-2 inline-block hover:text-nino-orange">
              {lang === "en" ? "Ask Nino AI" : "اسأل نينو (مستشار ذكي)"}
            </AskNino>
            <a
              href={WHATSAPP_COMMUNITY_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 block hover:text-nino-orange"
            >
              {t.communityLink}
            </a>
          </div>
        </div>
        {/* Every city and nationality page, linked from every page —
            the main way search engines find and value them. */}
        <div className="mt-10 grid gap-6 border-t border-nino-line pt-6 md:grid-cols-2">
          <div>
            <p className="font-medium text-nino-ink">{lang === "ar" ? "مدارس الطيران حسب المدينة" : "Flight schools by city"}</p>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {CITIES.map((c) => (
                <li key={c.slug}>
                  <Link href={localHref(lang, `/flight-schools/${c.slug}`)} className="hover:text-nino-orange">
                    {c.name[lang]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-medium text-nino-ink">{lang === "ar" ? "دراسة الطيران حسب بلدك" : "Pilot training by country"}</p>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {NATIONALITIES.map((n) => (
                <li key={n.slug}>
                  <Link href={localHref(lang, `/pilot-training/${n.slug}`)} className="hover:text-nino-orange">
                    {lang === "ar" ? n.country.ar : n.country.en.replace(/^the /, "The ")}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="mt-6 border-t border-nino-line pt-6 text-xs text-nino-ink/40">
          © {new Date().getFullYear()} {t.rights}
        </p>
      </div>
    </footer>
  );
}
