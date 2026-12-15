"use client";

import { useState } from "react";
import { Copy, Loader2, Mail, MessageCircle, Sparkles } from "lucide-react";
import { sendTeamMessageAction, suggestReplyAction } from "@/lib/school-ops/admin-actions";

export function LeadAssist({ sessionId, stage, whatsapp, hasEmail }: { sessionId: string; stage: string; whatsapp?: string; hasEmail: boolean }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [s, setS] = useState<{ nextAction: string; whatsapp: string; emailSubject: string; emailBody: string } | null>(null);
  const [sent, setSent] = useState<string | null>(null);

  async function suggest() {
    setBusy(true);
    setErr(null);
    const r = await suggestReplyAction(sessionId, stage).catch((e) => ({ ok: false as const, error: String(e) }));
    if (r.ok) setS(r);
    else setErr(r.error);
    setBusy(false);
  }

  if (!s)
    return (
      <div className="mt-3">
        <button onClick={suggest} disabled={busy} className="inline-flex items-center gap-1.5 rounded-full bg-nino-ink px-3 py-1.5 text-xs text-white disabled:opacity-60">
          {busy ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />} اقترح ردًا بالذكاء الاصطناعي
        </button>
        {err && <span dir="ltr" className="ms-2 text-xs text-red-600">{err}</span>}
      </div>
    );

  const wa = whatsapp ? `https://wa.me/${whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(s.whatsapp)}` : null;
  return (
    <div className="mt-3 space-y-2 rounded-xl border border-nino-orange/30 bg-nino-orange/5 p-3 text-sm">
      {s.nextAction && <p className="font-medium">👉 {s.nextAction}</p>}
      <textarea value={s.whatsapp} onChange={(e) => setS({ ...s, whatsapp: e.target.value })} rows={3} dir="auto" className="w-full rounded-lg border border-nino-line bg-white p-2 text-sm" />
      <div className="flex flex-wrap gap-2">
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full bg-[#25D366] px-3 py-1 text-xs text-white">
            <MessageCircle size={13} /> افتح واتساب بالرسالة
          </a>
        )}
        <button onClick={() => navigator.clipboard.writeText(s.whatsapp)} className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs">
          <Copy size={13} /> نسخ
        </button>
      </div>
      {hasEmail && (
        <>
          <input value={s.emailSubject} onChange={(e) => setS({ ...s, emailSubject: e.target.value })} dir="auto" className="w-full rounded-lg border border-nino-line bg-white p-2 text-sm" />
          <textarea value={s.emailBody} onChange={(e) => setS({ ...s, emailBody: e.target.value })} rows={5} dir="auto" className="w-full rounded-lg border border-nino-line bg-white p-2 text-sm" />
          <button
            disabled={busy || sent === "ok"}
            onClick={async () => {
              setBusy(true);
              const r = await sendTeamMessageAction(sessionId, s.emailSubject, s.emailBody);
              setSent(r.sent ? "ok" : (r.error ?? "failed"));
              setBusy(false);
            }}
            className="inline-flex items-center gap-1 rounded-full bg-nino-orange px-3 py-1.5 text-xs text-white disabled:opacity-60"
          >
            <Mail size={13} /> {sent === "ok" ? "أُرسل ✓ (وظهر في صفحة خطته)" : "أرسل الإيميل"}
          </button>
          {sent && sent !== "ok" && <span className="ms-2 text-xs text-red-600">{sent}</span>}
        </>
      )}
      <button onClick={suggest} disabled={busy} className="text-xs text-nino-orange">
        اقتراح آخر
      </button>
    </div>
  );
}
