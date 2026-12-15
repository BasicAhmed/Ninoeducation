"use client";

import { Sparkles } from "lucide-react";

export function OpenAdvisorButton({ label, sessionId }: { label: string; sessionId?: string | null }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent("nino:open-advisor", { detail: { sessionId: sessionId ?? undefined } }))}
      className="mt-4 inline-flex items-center gap-2 rounded-full bg-nino-ink px-5 py-2.5 text-sm font-medium text-white"
    >
      <Sparkles size={16} className="text-nino-orange" /> {label}
    </button>
  );
}
