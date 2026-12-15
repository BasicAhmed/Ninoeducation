import { BedDouble, PlaneLanding, PlaneTakeoff, Smartphone, LifeBuoy } from "lucide-react";
import { FREE_SERVICES } from "@/lib/offers";

const ICONS = [PlaneLanding, PlaneTakeoff, Smartphone, BedDouble, LifeBuoy];

/** What every Nino student gets free on arrival, from every country. */
export function FreeServices({ lang, tone = "light", compact = false }: { lang: "ar" | "en"; tone?: "light" | "dark"; compact?: boolean }) {
  const dark = tone === "dark";
  return (
    <div className={`rounded-[24px] p-6 ${dark ? "bg-nino-ink text-white" : "bg-white"}`}>
      <p className="font-mono text-xs uppercase tracking-widest text-nino-orange">{lang === "ar" ? "مجانًا لكل طلاب نينو" : "Free for every Nino student"}</p>
      <h3 className={`mt-2 font-display ${compact ? "text-xl" : "text-2xl md:text-3xl"}`}>
        {lang === "ar" ? "من لحظة وصولك، نحن معك" : "From the moment you land, we've got you"}
      </h3>
      <ul className={`mt-5 grid gap-3 ${compact ? "" : "sm:grid-cols-2 lg:grid-cols-5"}`}>
        {FREE_SERVICES[lang].map((s, i) => {
          const Icon = ICONS[i];
          return (
            <li key={s} className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm ${dark ? "bg-white/5" : "bg-nino-cream"} ${compact ? "" : "lg:flex-col lg:items-start"}`}>
              <Icon size={20} className="shrink-0 text-nino-orange" />
              {s}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
