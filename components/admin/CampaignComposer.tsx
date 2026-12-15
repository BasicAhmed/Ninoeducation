"use client";

import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { sendCampaignAction, sendDigestAction, sendReportsAction } from "@/lib/school-ops/admin-actions";

type Template = { key: string; label: string; subject: string; body: string };
type Result = { sent: number; skipped: number; failed: number; total?: number; error?: string };

function summary(r: Result) {
  if (r.error) return "اكتب العنوان والنص أولًا.";
  return `أُرسل ${r.sent}${r.skipped ? ` · تخطّى ${r.skipped} (أُرسل سابقًا)` : ""}${r.failed ? ` · فشل ${r.failed}` : ""}`;
}

export function CampaignComposer({ templates, recipients, reportMonth }: { templates: Template[]; recipients: number; reportMonth: string }) {
  const [tpl, setTpl] = useState(templates[0].key);
  const [subject, setSubject] = useState(templates[0].subject);
  const [body, setBody] = useState(templates[0].body);
  const [stats, setStats] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function run(key: string, fn: () => Promise<Result | { sent: boolean }>) {
    setBusy(key);
    setMsg(null);
    try {
      const r = await fn();
      setMsg("sent" in r && typeof r.sent === "boolean" ? (r.sent ? "تم الإرسال ✓" : "لم يُرسل") : summary(r as Result));
    } catch (e) {
      setMsg(String(e));
    } finally {
      setBusy(null);
    }
  }

  const btn = "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium disabled:opacity-50";

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-white p-5">
        <h3 className="font-display text-xl">التقرير الشهري للمدارس</h3>
        <p className="mt-1 text-sm text-nino-ink/60">
          يُرسل تلقائيًا يوم 1 من كل شهر لكل مدرسة لديها إيميل: مشاهدات الصفحة، مطابقات المستشار، الطلاب الموثّقون، الإحالات، ورابط لوحة المدرسة لتحديث أسعارها. تقرير {reportMonth}.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button disabled={!!busy} onClick={() => run("rt", () => sendReportsAction(true))} className={`${btn} bg-nino-cream`}>
            {busy === "rt" && <Loader2 size={14} className="animate-spin" />} أرسل نسخة تجريبية لي
          </button>
          <button
            disabled={!!busy}
            onClick={() => confirm(`إرسال تقرير ${reportMonth} إلى ${recipients} مدرسة؟`) && run("ra", () => sendReportsAction(false))}
            className={`${btn} bg-nino-ink text-white`}
          >
            {busy === "ra" && <Loader2 size={14} className="animate-spin" />} أرسل للجميع الآن ({recipients})
          </button>
          <button disabled={!!busy} onClick={() => run("dg", () => sendDigestAction())} className={`${btn} bg-nino-cream`}>
            {busy === "dg" && <Loader2 size={14} className="animate-spin" />} أرسل لي ملخص الأسبوع
          </button>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5">
        <h3 className="font-display text-xl">حملة بريدية للمدارس</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {templates.map((t) => (
            <button
              key={t.key}
              onClick={() => {
                setTpl(t.key);
                if (t.subject) setSubject(t.subject);
                if (t.body) setBody(t.body);
                if (t.key === "custom") {
                  setSubject("");
                  setBody("");
                }
              }}
              className={`rounded-full px-3 py-1.5 text-sm ${tpl === t.key ? "bg-nino-orange text-white" : "bg-nino-cream"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <input dir="ltr" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="mt-4 w-full rounded-xl border border-nino-line px-3 py-2 text-sm" />
        <textarea dir="ltr" value={body} onChange={(e) => setBody(e.target.value)} rows={12} placeholder="Email text (English)" className="mt-2 w-full rounded-xl border border-nino-line px-3 py-2 text-sm leading-6" />
        <p className="mt-1 text-xs text-nino-ink/55" dir="ltr">
          {"{school} {month} {students} {verified} {schoolMatches} {schoolViews}"} are filled per school with real numbers.
        </p>
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={stats} onChange={(e) => setStats(e.target.checked)} className="accent-nino-orange" />
          أضف أرقام كل مدرسة (المشاهدات، المطابقات، الطلاب الموثّقون)
        </label>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            disabled={!!busy}
            onClick={() => run("ct", () => sendCampaignAction({ template: tpl as never, subject, body, includeStats: stats, test: true }))}
            className={`${btn} bg-nino-cream`}
          >
            {busy === "ct" && <Loader2 size={14} className="animate-spin" />} نسخة تجريبية لي
          </button>
          <button
            disabled={!!busy}
            onClick={() => confirm(`إرسال الحملة إلى ${recipients} مدرسة؟`) && run("ca", () => sendCampaignAction({ template: tpl as never, subject, body, includeStats: stats, test: false }))}
            className={`${btn} bg-nino-orange text-white`}
          >
            {busy === "ca" ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} أرسل لـ {recipients} مدرسة
          </button>
        </div>
      </section>
      {msg && <p className="rounded-xl bg-nino-ink px-4 py-3 text-sm text-white">{msg}</p>}
    </div>
  );
}
