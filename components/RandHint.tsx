"use client";

import { useEffect, useState } from "react";
import { zar } from "@/lib/currency";

/** "≈ R696 000 – R1 218 000" for visitors in South Africa; nothing for others. */
export function RandHint({ min, max, className = "" }: { min: number; max?: number; className?: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShow(/(?:^|;\s*)nino_cc=ZA/.test(document.cookie)));
    return () => cancelAnimationFrame(id);
  }, []);
  if (!show) return null;
  return (
    <span dir="ltr" className={`block text-xs font-normal opacity-70 ${className}`}>
      ≈ {zar(min)}
      {max && max !== min ? ` – ${zar(max)}` : ""}
    </span>
  );
}
