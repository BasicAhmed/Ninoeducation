"use client";
import { localHref } from "@/lib/i18n/href";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { dictionaries, type Lang } from "@/lib/i18n/dictionaries";

export function MobileCTA({ lang, advisor = false }: { lang: Lang; advisor?: boolean }) {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const t = dictionaries[lang].sticky;

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // /admin has its own nav; /apply has its own step-navigation bar —
  // showing this generic bar on top of either would just clash.
  if (pathname?.startsWith("/admin") || pathname?.startsWith("/apply") || pathname?.startsWith("/r/") || pathname?.startsWith("/s/") || /^(\/en)?\/for-schools/.test(pathname ?? "")) return null;

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-50 flex items-center gap-3 border-t border-white/10 bg-gradient-to-r from-nino-ink via-[#1a0f0a] to-[#3d1608] px-4 py-3 transition-transform duration-300 md:hidden ${
        visible ? "translate-y-0" : "translate-y-full"
      }`}
      style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
    >
      {advisor ? (
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("nino:open-advisor"))}
          className="flex-1 rounded-full border border-white/25 px-4 py-2.5 text-center text-sm font-medium text-white"
        >
          {lang === "ar" ? "اسأل نينو ✨" : "Ask Nino ✨"}
        </button>
      ) : (
        <Link
          href={localHref(lang, "/quiz")}
          className="flex-1 rounded-full border border-white/25 px-4 py-2.5 text-center text-sm font-medium text-white"
        >
          {t.quiz}
        </Link>
      )}
      <Link
        href={localHref(lang, "/apply")}
        className="flex-[1.4] rounded-full bg-gradient-to-r from-nino-orange to-[#ff7a3d] px-4 py-2.5 text-center text-sm font-medium text-white shadow-lg shadow-black/30"
      >
        {t.apply}
      </Link>
    </div>
  );
}
