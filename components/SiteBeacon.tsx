"use client";

import { useEffect } from "react";

// Once per browser session: counts the visit for the admin funnel and
// remembers a friend's invite code (?invite=CODE) for 60 days, so the
// friend gets credit when this visitor builds a Pilot Plan.
export function SiteBeacon({ lang }: { lang: string }) {
  useEffect(() => {
    try {
      const params = new URLSearchParams(location.search);
      const invite = params.get("invite")?.toUpperCase();
      if (invite && /^[A-Z0-9]{6,12}$/.test(invite)) {
        document.cookie = `nino_invite=${invite}; path=/; max-age=${60 * 86400}; samesite=lax`;
      }
      if (sessionStorage.getItem("nino:visit") || location.pathname.startsWith("/admin")) return;
      sessionStorage.setItem("nino:visit", "1");
      const source =
        params.get("utm_source") || (invite ? "invite" : "") || (document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : "direct");
      fetch("/api/visit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ landing: location.pathname.slice(0, 120), source: source.slice(0, 60), lang }),
        keepalive: true,
      }).catch(() => {});
    } catch {}
  }, [lang]);
  return null;
}
