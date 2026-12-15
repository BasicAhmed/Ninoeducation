"use client";
import { localHref } from "@/lib/i18n/href";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { dictionaries, type Lang } from "@/lib/i18n/dictionaries";

export function MobileNav({ lang, tone = "dark" }: { lang: Lang; tone?: "dark" | "light" }) {
  const [open, setOpen] = useState(false);
  const t = dictionaries[lang].nav;

  const links = [
    { href: "/schools", label: t.schools },
    { href: "/accommodation", label: t.accommodation },
    { href: "/quiz", label: t.quiz },
    { href: "/calculator", label: t.calculator },
    { href: "/become-a-pilot", label: lang === "en" ? "For South Africans" : "للجنوب أفريقيين" },
    { href: "/for-parents", label: lang === "en" ? "For parents" : "لأولياء الأمور" },
    { href: "/for-schools", label: lang === "en" ? "For flight schools" : "لمدارس الطيران" },
  ];

  return (
    <div className="md:hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? t.closeMenu : t.openMenu}
        aria-expanded={open}
        className={`flex h-10 w-10 items-center justify-center rounded-full border ${
          tone === "light" ? "border-white/30 text-white" : "border-nino-ink/15 text-nino-ink"
        }`}
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      {open && (
        <div className="absolute inset-x-0 top-full border-b border-nino-line bg-nino-cream shadow-lg">
          <nav className="mx-auto flex max-w-6xl flex-col gap-1 px-6 py-4">
            {links.map((l) => (
              <Link
                key={l.href}
                href={localHref(lang, l.href)}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-3 text-base font-medium hover:bg-nino-white"
              >
                {l.label}
              </Link>
            ))}
            <Link
              href={localHref(lang, "/apply")}
              onClick={() => setOpen(false)}
              className="mt-2 rounded-full bg-nino-orange px-4 py-3 text-center text-sm font-medium text-white hover:bg-nino-ink"
            >
              {t.apply}
            </Link>
          </nav>
        </div>
      )}
    </div>
  );
}
