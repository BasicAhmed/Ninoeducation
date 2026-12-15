"use client";

import { useState, useTransition } from "react";
import { setSupportStatusAction } from "@/lib/advisor/actions";

export function SupportToggle({ planId, status }: { planId: string; status: string }) {
  const [pending, start] = useTransition();
  const [s, setS] = useState(status);
  const suspended = s === "suspended";
  return (
    <button
      disabled={pending}
      onClick={() => {
        if (suspended) {
          start(async () => {
            await setSupportStatusAction(planId, "active");
            setS("active");
          });
          return;
        }
        const note = prompt("سبب إيقاف الدعم (يظهر لك فقط):");
        if (note === null) return;
        start(async () => {
          await setSupportStatusAction(planId, "suspended", note);
          setS("suspended");
        });
      }}
      className={`rounded-full px-3 py-1.5 text-xs ${suspended ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"} disabled:opacity-50`}
    >
      {suspended ? "⏯ أعد الدعم" : "⛔ أوقف الدعم (غير جاد)"}
    </button>
  );
}
