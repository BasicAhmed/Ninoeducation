"use client";

import { useEffect } from "react";

/** Counts one profile view per school per browser session (for the school's monthly report). */
export function SchoolViewBeacon({ slug }: { slug: string }) {
  useEffect(() => {
    const key = `nino:viewed:${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    fetch("/api/signal", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug }), keepalive: true }).catch(() => {});
  }, [slug]);
  return null;
}
