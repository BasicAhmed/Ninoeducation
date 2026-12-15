"use client";

import { useState } from "react";
import { Check, Loader2, Search, X } from "lucide-react";
import { applyFindingsAction, findSchoolInfoAction, revalidateOps } from "@/lib/school-ops/admin-actions";
import type { SchoolFindings } from "@/lib/school-ops/enrich";

type Row = { slug: string; name: string; email: string | null; priceMin: number; priceMax: number; findings: SchoolFindings | null };
type State = "idle" | "running" | "done" | "error";

export function SchoolInfoFinder({ schools }: { schools: Row[] }) {
  const [rows, setRows] = useState(schools);
  const [state, setState] = useState<Record<string, State>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [onlyMissing, setOnlyMissing] = useState(true);
  const [running, setRunning] = useState(false);
  const [applied, setApplied] = useState<Record<string, boolean>>({});

  const targets = rows.filter((r) => !onlyMissing || !r.email);
  const doneCount = targets.filter((r) => state[r.slug] === "done" || state[r.slug] === "error").length;

  async function runOne(slug: string) {
    setState((s) => ({ ...s, [slug]: "running" }));
    const r = await findSchoolInfoAction(slug).catch((e) => ({ ok: false as const, slug, error: String(e) }));
    if (r.ok) {
      setRows((rs) => rs.map((x) => (x.slug === slug ? { ...x, email: r.current.email ?? x.email, findings: r.findings } : x)));
      setState((s) => ({ ...s, [slug]: "done" }));
    } else {
      setErrors((e) => ({ ...e, [slug]: r.error }));
      setState((s) => ({ ...s, [slug]: "error" }));
    }
  }

  async function runAll() {
    setRunning(true);
    // Two at a time: fast, but gentle on rate limits.
    const queue = [...targets.map((t) => t.slug)];
    await Promise.all(
      [0, 1].map(async () => {
        while (queue.length) await runOne(queue.shift()!);
      }),
    );
    setRunning(false);
    await revalidateOps().catch(() => {});
  }

  return (
    <section className="rounded-2xl bg-white p-5">
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={runAll}
          disabled={running || !targets.length}
          className="inline-flex items-center gap-2 rounded-full bg-nino-orange px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50"
        >
          {running ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
          {running ? `جاري البحث… ${doneCount}/${targets.length}` : `🔍 اجلب بيانات ${onlyMissing ? "المدارس بدون إيميل" : "كل المدارس"} (${targets.length})`}
        </button>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} disabled={running} className="accent-nino-orange" />
          فقط المدارس بدون إيميل
        </label>
      </div>
      <p className="mt-2 text-xs text-nino-ink/55">
        الذكاء الاصطناعي يبحث في الإنترنت ويفتح موقع كل مدرسة. الإيميل والهاتف والموقع تُحفظ تلقائيًا إذا كانت فارغة. الأسعار تظهر هنا وتعتمدها بضغطة.
      </p>

      <div className="mt-4 divide-y divide-nino-line text-sm">
        {rows.map((r) => {
          const f = r.findings;
          const st = state[r.slug];
          return (
            <div key={r.slug} className="py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{r.name}</span>
                {r.email ? <span dir="ltr" className="rounded-full bg-green-50 px-2 py-0.5 text-xs text-green-700">{r.email}</span> : <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-700">بدون إيميل</span>}
                {st === "running" && <Loader2 size={14} className="animate-spin text-nino-orange" />}
                {st === "done" && <Check size={14} className="text-green-600" />}
                {st === "error" && <X size={14} className="text-red-600" />}
                <button onClick={() => runOne(r.slug)} disabled={st === "running"} className="ms-auto text-xs text-nino-orange">
                  ابحث
                </button>
              </div>
              {st === "error" && <p dir="ltr" className="mt-1 text-xs text-red-600">{errors[r.slug]}</p>}
              {f && (
                <div className="mt-2 rounded-xl bg-nino-cream p-3 text-xs leading-6">
                  <span className={`me-2 rounded-full px-2 py-0.5 ${f.confidence === "high" ? "bg-green-100 text-green-800" : f.confidence === "medium" ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-800"}`}>
                    ثقة: {f.confidence}
                  </span>
                  {f.applied.length > 0 && <span className="me-2 text-green-700">حُفظ: {f.applied.join("، ")}</span>}
                  <span dir="ltr" className="block">
                    {[f.admissionsEmail, ...f.otherEmails.filter((e) => e !== f.admissionsEmail)].filter(Boolean).join(" · ") || "no email found"}
                    {f.phone ? ` · ${f.phone}` : ""}
                    {f.website ? ` · ${f.website}` : ""}
                  </span>
                  {(f.cplUsdMin || f.priceQuote) && (
                    <span className="block">
                      السعر: {f.cplUsdMin ? `$${f.cplUsdMin.toLocaleString("en-US")}${f.cplUsdMax && f.cplUsdMax !== f.cplUsdMin ? `–$${f.cplUsdMax.toLocaleString("en-US")}` : ""}` : ""} {f.priceQuote ? `(${f.priceQuote})` : ""} · الحالي: ${r.priceMin.toLocaleString("en-US")}–${r.priceMax.toLocaleString("en-US")}
                    </span>
                  )}
                  {f.nextIntake && <span className="block">الدفعة القادمة: {f.nextIntake}</span>}
                  {f.notes && <span className="block text-nino-ink/55">{f.notes}</span>}
                  {f.sources.length > 0 && (
                    <span dir="ltr" className="block truncate text-nino-ink/45">
                      {f.sources.slice(0, 3).map((u) => (
                        <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="me-2 underline">
                          {u.replace(/^https?:\/\/(www\.)?/, "").slice(0, 40)}
                        </a>
                      ))}
                    </span>
                  )}
                  {!f.applied.includes("all") && (f.cplUsdMin || f.admissionsEmail) && (
                    <button
                      onClick={async () => {
                        setApplied((a) => ({ ...a, [r.slug]: true }));
                        await applyFindingsAction(r.slug);
                      }}
                      disabled={applied[r.slug]}
                      className="mt-2 rounded-full bg-nino-ink px-3 py-1 text-white disabled:opacity-50"
                    >
                      {applied[r.slug] ? "تم الاعتماد ✓" : "اعتمد كل البيانات (أسعار + تواصل)"}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
