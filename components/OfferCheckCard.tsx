import Link from "next/link";
import { Check, Circle, Gift, X } from "lucide-react";
import { EGYPT_OFFER, type OfferCheck } from "@/lib/offers";

// Shows a student living in Egypt where they stand on the Egypt offer: what's
// done, what's still open, and what to change if they're not eligible.
export function OfferCheckCard({ lang, check, className = "" }: { lang: "ar" | "en"; check: OfferCheck; className?: string }) {
  if (!check.applies) return null;
  const ar = lang === "ar";
  const blocked = check.items.some((i) => i.ok === false);
  return (
    <div className={`rounded-2xl border-2 p-5 ${blocked ? "border-amber-300 bg-amber-50" : "border-green-400 bg-green-50"} ${className}`}>
      <p className="flex items-center gap-2 font-display text-lg">
        <Gift size={20} className="text-nino-orange" /> {EGYPT_OFFER.title[lang]}: {EGYPT_OFFER.headline[lang]}
      </p>
      <p className="mt-1 text-sm text-nino-ink/70">{EGYPT_OFFER.short[lang]}</p>
      <p className={`mt-3 text-sm font-semibold ${blocked ? "text-amber-800" : "text-green-800"}`}>
        {blocked
          ? ar
            ? "غير مؤهل حاليًا. عدّل التالي لتحصل على العرض:"
            : "Not eligible yet. Change the following to get the offer:"
          : ar
            ? "أنت مؤهل للعرض حتى الآن ✓ أكمل الخطوات المتبقية:"
            : "You qualify so far ✓ Complete the remaining steps:"}
      </p>
      <ul className="mt-2 space-y-1.5 text-sm">
        {check.items.map((i) => (
          <li key={i.en} className="flex items-start gap-2">
            {i.ok === true ? (
              <Check size={16} className="mt-0.5 shrink-0 text-green-600" />
            ) : i.ok === false ? (
              <X size={16} className="mt-0.5 shrink-0 text-red-600" />
            ) : (
              <Circle size={14} className="mt-1 shrink-0 text-nino-ink/35" />
            )}
            <span className={i.ok === false ? "font-medium text-red-700" : ""}>{ar ? i.ar : i.en}</span>
          </li>
        ))}
      </ul>
      <Link href={ar ? "/offers/egypt" : "/en/offers/egypt"} target="_blank" className="mt-3 inline-block text-xs text-nino-ink/60 underline">
        {ar ? "الشروط والأحكام" : "Terms and conditions apply"}
      </Link>
    </div>
  );
}
