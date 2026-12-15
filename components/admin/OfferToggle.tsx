"use client";

import { useState, useTransition } from "react";
import { setOfferEligibleAction } from "@/lib/school-ops/admin-actions";

export function OfferToggle({ slug, on }: { slug: string; on: boolean }) {
  const [v, setV] = useState(on);
  const [pending, start] = useTransition();
  return (
    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs">
      <input
        type="checkbox"
        checked={v}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.checked;
          setV(next);
          start(() => setOfferEligibleAction(slug, next));
        }}
        className="accent-nino-orange"
      />
      🇪🇬
    </label>
  );
}
