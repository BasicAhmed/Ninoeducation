import Link from "next/link";
import { ArrowLeft, ArrowRight, Building2, Globe2, HeartHandshake, MapPinned, Sparkles } from "lucide-react";
import { localHref } from "@/lib/i18n/href";
import type { Lang } from "@/lib/i18n/dictionaries";

// One platform, four audiences. Each card is a door into the part of
// Nino built for that person; the numbers under it are live counts.

const COPY = {
  ar: {
    title: "منظومة واحدة لكل من في رحلة الطيار",
    body: "الطالب، أهله، والمدرسة: كلهم على نفس المنصة، بنفس البيانات، وكل خطوة تصل لكل طرف تلقائيًا.",
    cards: [
      { title: "الطلاب الدوليون", body: "مستشار ذكي، خطة طيار بصيغة PDF، توثيق الجواز، ومتابعة حتى التسجيل والتأشيرة.", cta: "ابدأ مع نينو", href: "/journey" },
      { title: "الجنوب أفريقيون", body: "تدرّب في بلدك: التكلفة بالراند، المنح والقروض، والمدارس القريبة منك.", cta: "كيف تصبح طيارًا", href: "/become-a-pilot" },
      { title: "أولياء الأمور", body: "خطة واضحة بالأرقام، اتفاقية موقعة، وتحديثات بكل خطوة يعرفها ابنك.", cta: "دليل ولي الأمر", href: "/for-parents" },
      { title: "مدارس الطيران", body: "طلاب موثّقون جاهزون، لوحة للمدرسة، تقارير شهرية، وعمولة فقط عند التسجيل.", cta: "انضم كمدرسة شريكة", href: "/for-schools" },
    ],
    stats: ["مدرسة معتمدة من SACAA", "مدن تدريب", "دولة لها دليل خاص", "مستشار ذكي على مدار الساعة"],
  },
  en: {
    title: "One ecosystem for everyone in a pilot's journey",
    body: "Students, parents and flight schools on one platform, working from the same data, with every step reaching everyone automatically.",
    cards: [
      { title: "International students", body: "AI advisor, a Pilot Plan PDF, passport verification and support through enrolment and visa.", cta: "Start with Nino", href: "/journey" },
      { title: "South Africans", body: "Train at home: costs in rand, bursaries and loans, and the schools near you.", cta: "How to become a pilot", href: "/become-a-pilot" },
      { title: "Parents", body: "A clear plan with real numbers, a signed agreement, and an update at every step.", cta: "Parents' guide", href: "/for-parents" },
      { title: "Flight schools", body: "Verified, ready students, a school dashboard, monthly reports, and commission only on enrolment.", cta: "Become a partner school", href: "/for-schools" },
    ],
    stats: ["SACAA-approved schools", "training regions", "country guides", "AI advisor, 24/7"],
  },
} as const;

const ICONS = [Globe2, MapPinned, HeartHandshake, Building2];

export function Ecosystem({ lang, schools, cities, countries }: { lang: Lang; schools: number; cities: number; countries: number }) {
  const t = COPY[lang];
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;
  const values = [schools, cities, countries];
  return (
    <div>
      <div className="max-w-2xl">
        <h2 className="font-display text-3xl leading-snug md:text-[2.6rem]">{t.title}</h2>
        <p className="mt-3 text-nino-ink/65">{t.body}</p>
      </div>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {t.cards.map((c, i) => {
          const Icon = ICONS[i];
          return (
            <Link
              key={c.href}
              href={localHref(lang, c.href)}
              className={`group flex flex-col rounded-[26px] p-6 transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_-20px_rgba(11,13,15,0.3)] ${i === 3 ? "bg-nino-ink text-white" : "bg-white"}`}
            >
              <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${i === 3 ? "bg-nino-orange" : "bg-nino-orange/10 text-nino-orange"}`}>
                <Icon size={22} />
              </span>
              <h3 className="mt-5 font-display text-xl">{c.title}</h3>
              <p className={`mt-2 flex-1 text-sm leading-relaxed ${i === 3 ? "text-white/65" : "text-nino-ink/65"}`}>{c.body}</p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-nino-orange">
                {c.cta} <Arrow size={15} className="transition group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
              </span>
            </Link>
          );
        })}
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {t.stats.map((label, i) => (
          <div key={label} className="rounded-2xl border border-nino-line bg-white/60 px-5 py-4">
            <dt className="font-display text-3xl">{i < 3 ? values[i] : <Sparkles className="text-nino-orange" size={28} />}</dt>
            <dd className="mt-1 text-xs text-nino-ink/60">{label}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
