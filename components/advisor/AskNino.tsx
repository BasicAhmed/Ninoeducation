"use client";

import { Sparkles } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Opens the AI advisor (full-screen, growing out of this button) and
 * optionally asks it a question straight away. If the advisor isn't
 * enabled on the site, falls back to a normal link.
 */
export function AskNino({
  prompt,
  fallbackHref,
  className,
  children,
  icon = true,
}: {
  prompt?: string;
  fallbackHref: string;
  className?: string;
  children: ReactNode;
  icon?: boolean;
}) {
  return (
    <a
      href={fallbackHref}
      onClick={(e) => {
        if (!(window as unknown as { __ninoAdvisor?: boolean }).__ninoAdvisor) return;
        e.preventDefault();
        const r = e.currentTarget.getBoundingClientRect();
        window.dispatchEvent(
          new CustomEvent("nino:open-advisor", { detail: { prompt, x: r.left + r.width / 2, y: r.top + r.height / 2 } }),
        );
      }}
      className={className}
    >
      {icon && <Sparkles size={16} className="shrink-0" />}
      {children}
    </a>
  );
}
