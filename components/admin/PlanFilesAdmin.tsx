"use client";

import { useState, useTransition } from "react";
import { planFileUrlAction, reviewPlanFileAction } from "@/lib/advisor/actions";
import { FILE_KINDS } from "@/lib/advisor/after";

type F = { id: string; kind: string; status: string; createdAt: string };

export function PlanFilesAdmin({ files, deposit, arrival }: { files: F[]; deposit?: string | null; arrival?: string | null }) {
  const [pending, start] = useTransition();
  const [st, setSt] = useState<Record<string, string>>({});
  if (!files.length && !deposit && !arrival) return null;
  return (
    <div className="mt-3 rounded-xl border border-green-300 bg-green-50/50 p-3 text-xs">
      <p className="font-medium">بعد القبول</p>
      {deposit && <p className="mt-1">💵 {deposit}</p>}
      {arrival && <p className="mt-1">✈️ {arrival}</p>}
      <ul className="mt-2 space-y-1.5">
        {files.map((f) => {
          const status = st[f.id] ?? f.status;
          return (
            <li key={f.id} className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{FILE_KINDS.find((k) => k.key === f.kind)?.ar ?? f.kind}</span>
              <span className="text-nino-ink/50">{f.createdAt.slice(0, 10)}</span>
              <span className={status === "accepted" ? "text-green-700" : status === "rejected" ? "text-red-600" : "text-amber-700"}>
                {status === "accepted" ? "مقبول" : status === "rejected" ? "مرفوض" : "جديد"}
              </span>
              <button
                onClick={async () => {
                  const u = await planFileUrlAction(f.id);
                  if (u) window.open(u, "_blank");
                }}
                className="text-nino-orange"
              >
                عرض
              </button>
              {status === "received" && (
                <>
                  <button disabled={pending} onClick={() => start(async () => { await reviewPlanFileAction(f.id, "accepted"); setSt((x) => ({ ...x, [f.id]: "accepted" })); })} className="rounded-full bg-green-600 px-2 py-0.5 text-white">
                    قبول
                  </button>
                  <button
                    disabled={pending}
                    onClick={() => {
                      const note = prompt("ما المشكلة؟ (تصل للطالب)");
                      if (note === null) return;
                      start(async () => { await reviewPlanFileAction(f.id, "rejected", note); setSt((x) => ({ ...x, [f.id]: "rejected" })); });
                    }}
                    className="rounded-full bg-red-600 px-2 py-0.5 text-white"
                  >
                    رفض
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
