import Link from "next/link";
import { Gift } from "lucide-react";
import { EGYPT_OFFER } from "@/lib/offers";

export function EgyptOfferBanner({ lang, className = "" }: { lang: "ar" | "en"; className?: string }) {
  return (
    <Link
      href={lang === "ar" ? "/offers/egypt" : "/en/offers/egypt"}
      className={`flex items-center gap-4 rounded-2xl bg-gradient-to-r from-nino-orange to-[#ff7a3d] p-5 text-white shadow-lg transition hover:-translate-y-0.5 ${className}`}
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20">
        <Gift size={26} />
      </span>
      <span>
        <span className="block text-xs font-semibold uppercase tracking-wider text-white/80">🇪🇬 {EGYPT_OFFER.title[lang]}</span>
        <span className="block font-display text-lg leading-snug">{EGYPT_OFFER.headline[lang]}</span>
        <span className="block text-xs text-white/85">{lang === "ar" ? "+ استقبال وتوصيل المطار وشريحة اتصال · الشروط تنطبق" : "+ airport pickup & drop-off and a SIM card · Terms apply"}</span>
      </span>
    </Link>
  );
}
