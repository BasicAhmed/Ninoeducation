"use client";

import { useActionState, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, FileUp, Loader2, PlaneLanding, Wallet, XCircle } from "lucide-react";
import { reportArrivalAction, reportDepositAction, type AfterState } from "@/lib/advisor/actions";
import type { AfterAcceptance as After, FileKind } from "@/lib/advisor/after";

type FileRow = { kind: string; status: string; note: string | null; createdAt: string };

const T = {
  ar: {
    title: "مبروك القبول! خطواتك التالية",
    body: "أكمل هذه الخطوات لتثبيت مقعدك. فريق نينو يراجع كل مستند ويتابع معك.",
    docs: "المستندات",
    upload: "ارفع",
    replace: "استبدال",
    received: "قيد المراجعة",
    accepted: "مقبول",
    rejected: "مطلوب نسخة أخرى",
    deposit: "العربون",
    depositBody: "بعد دفع رسوم التسجيل للمدرسة، أبلغنا هنا وارفع الإيصال في المستندات.",
    amount: "المبلغ (دولار)",
    paidOn: "تاريخ الدفع",
    save: "حفظ",
    depositDone: (a: number, d: string) => `تم الإبلاغ: $${a} بتاريخ ${d}`,
    arrival: "الوصول إلى جنوب أفريقيا",
    arrivalBody: "أخبرنا بموعد وصولك لنرتب الاستقبال والسكن.",
    date: "تاريخ الوصول",
    flight: "رقم الرحلة (اختياري)",
    pickup: "أحتاج استقبال من المطار (مجاني)",
    housing: "أحتاج مساعدة في السكن (مجانية)",
    sim: "أريد شريحة اتصال جنوب أفريقية (مجانية)",
    offerHousing: "🎁 عرض المقيمين في مصر: الشهر الأول سكن مجاني",
    free: "مجانًا لكل طلاب نينو: الاستقبال والتوصيل من وإلى المطار، شريحة الاتصال، والمساعدة في السكن.",
    arrivalDone: (d: string) => `وصولك: ${d}. سنتواصل معك للترتيب.`,
    flyrate: "ادفع رسومك الدراسية عبر FlyRate Exchange",
    flyrateBody: "تحويل الرسوم من بلدك إلى جنوب أفريقيا بسعر صرف أفضل، مع متابعة من فريق نينو.",
    flyrateCta: "احسب التحويل",
    err: "لم يتم الرفع. حاول مرة أخرى.",
    invalid: "تأكد من البيانات.",
  },
  en: {
    title: "Congratulations! Your next steps",
    body: "Complete these to secure your place. Nino's team reviews every document and follows up with you.",
    docs: "Documents",
    upload: "Upload",
    replace: "Replace",
    received: "Under review",
    accepted: "Accepted",
    rejected: "Need another copy",
    deposit: "Deposit",
    depositBody: "Once you've paid the school's registration deposit, tell us here and upload the receipt under documents.",
    amount: "Amount (USD)",
    paidOn: "Date paid",
    save: "Save",
    depositDone: (a: number, d: string) => `Reported: $${a} on ${d}`,
    arrival: "Arriving in South Africa",
    arrivalBody: "Tell us when you land so we can arrange pickup and housing.",
    date: "Arrival date",
    flight: "Flight number (optional)",
    pickup: "I need an airport pickup (free)",
    housing: "I need help with housing (free)",
    sim: "I want a South African SIM card (free)",
    offerHousing: "🎁 Egypt offer (living in Egypt): first month's housing free",
    free: "Free for every Nino student: airport pickup and drop-off, a SIM card and accommodation help.",
    arrivalDone: (d: string) => `Arriving ${d}. We'll contact you to arrange things.`,
    flyrate: "Pay your tuition with FlyRate Exchange",
    flyrateBody: "Send your fees from home to South Africa at a better exchange rate, with Nino's team keeping track.",
    flyrateCta: "Check the rate",
    err: "Upload failed. Please try again.",
    invalid: "Please check the details.",
  },
};

const input = "mt-1 w-full rounded-xl border border-nino-line bg-white px-3 py-2.5 text-base outline-none focus:border-nino-orange";

function FileItem({ planId, kind, lang, row }: { planId: string; kind: FileKind; lang: "ar" | "en"; row?: FileRow }) {
  const t = T[lang];
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const router = useRouter();
  const icon =
    row?.status === "accepted" ? <CheckCircle2 size={18} className="text-green-600" /> : row?.status === "rejected" ? <XCircle size={18} className="text-red-600" /> : row ? <Clock size={18} className="text-amber-600" /> : <FileUp size={18} className="text-nino-ink/40" />;
  return (
    <li className="flex items-start gap-3 py-3">
      <span className="mt-0.5">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{lang === "ar" ? kind.ar : kind.en}</p>
        <p className="text-xs text-nino-ink/55">
          {row ? (row.status === "accepted" ? t.accepted : row.status === "rejected" ? `${t.rejected}${row.note ? `: ${row.note}` : ""}` : t.received) : lang === "ar" ? kind.hintAr : kind.hintEn}
        </p>
        {err && <p className="text-xs text-red-600">{err}</p>}
      </div>
      {row?.status !== "accepted" && (
        <>
          <input
            ref={ref}
            type="file"
            accept="image/*,application/pdf"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setBusy(true);
              setErr(null);
              const fd = new FormData();
              fd.append("kind", kind.key);
              fd.append("file", f);
              const res = await fetch(`/api/plan/${planId}/files`, { method: "POST", body: fd }).catch(() => null);
              const j = res ? await res.json().catch(() => ({})) : {};
              if (!res?.ok) setErr(`${t.err}${j?.error ? ` (${j.error})` : ""}`);
              setBusy(false);
              router.refresh();
            }}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => ref.current?.click()}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-nino-ink/15 px-3 py-1.5 text-xs font-medium disabled:opacity-50"
          >
            {busy && <Loader2 size={12} className="animate-spin" />} {row ? t.replace : t.upload}
          </button>
        </>
      )}
    </li>
  );
}

export function AfterAcceptance({
  planId,
  lang,
  kinds,
  files,
  after,
  local,
  flyrateUrl,
  egyptOffer = false,
}: {
  planId: string;
  lang: "ar" | "en";
  kinds: FileKind[];
  files: FileRow[];
  after: After | null;
  local: boolean;
  flyrateUrl: string | null;
  egyptOffer?: boolean;
}) {
  const t = T[lang];
  const latest = new Map<string, FileRow>();
  for (const f of [...files].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) latest.set(f.kind, f);
  const [dep, depAction, depPending] = useActionState<AfterState, FormData>(reportDepositAction.bind(null, planId), null);
  const [arr, arrAction, arrPending] = useActionState<AfterState, FormData>(reportArrivalAction.bind(null, planId), null);
  const done = kinds.filter((k) => latest.get(k.key)?.status === "accepted").length;

  return (
    <section className="rounded-2xl border-2 border-green-500/40 bg-white p-6">
      <h2 className="font-display text-2xl">🎉 {t.title}</h2>
      <p className="mt-2 text-sm text-nino-ink/70">{t.body}</p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-nino-cream">
        <div className="h-full rounded-full bg-green-500 transition-all" style={{ width: `${Math.round((done / kinds.length) * 100)}%` }} />
      </div>

      <h3 className="mt-6 font-medium">{t.docs}</h3>
      <ul className="divide-y divide-nino-line">
        {kinds.map((k) => (
          <FileItem key={k.key} planId={planId} kind={k} lang={lang} row={latest.get(k.key)} />
        ))}
      </ul>

      <div className="mt-6 rounded-xl bg-nino-cream p-4">
        <h3 className="flex items-center gap-2 font-medium">
          <Wallet size={16} className="text-nino-orange" /> {t.deposit}
        </h3>
        {after?.deposit ? (
          <p className="mt-2 text-sm text-green-700">{t.depositDone(after.deposit.amountUsd, after.deposit.paidOn)}</p>
        ) : (
          <form action={depAction} className="mt-2">
            <p className="text-xs text-nino-ink/60">{t.depositBody}</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <label className="text-xs">
                {t.amount}
                <input name="amount" inputMode="numeric" required className={input} />
              </label>
              <label className="text-xs">
                {t.paidOn}
                <input name="paidOn" type="date" required className={input} />
              </label>
            </div>
            <button disabled={depPending} className="mt-2 rounded-full bg-nino-ink px-5 py-2 text-sm text-white disabled:opacity-50">
              {t.save}
            </button>
            {dep?.error && <p className="mt-1 text-xs text-red-600">{t.invalid}</p>}
          </form>
        )}
      </div>

      {!local && (
        <div className="mt-4 rounded-xl bg-nino-cream p-4">
          <h3 className="flex items-center gap-2 font-medium">
            <PlaneLanding size={16} className="text-nino-orange" /> {t.arrival}
          </h3>
          {after?.arrival ? (
            <p className="mt-2 text-sm text-green-700">{t.arrivalDone(after.arrival.date)}</p>
          ) : (
            <form action={arrAction} className="mt-2">
              <p className="text-xs text-nino-ink/60">{t.arrivalBody}</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="text-xs">
                  {t.date}
                  <input name="date" type="date" required className={input} />
                </label>
                <label className="text-xs">
                  {t.flight}
                  <input name="flight" dir="ltr" className={input} />
                </label>
              </div>
              <label className="mt-2 flex items-center gap-2 text-sm">
                <input type="checkbox" name="pickup" defaultChecked className="accent-nino-orange" /> {t.pickup}
              </label>
              <label className="mt-1 flex items-center gap-2 text-sm">
                <input type="checkbox" name="housing" defaultChecked={egyptOffer} className="accent-nino-orange" /> {t.housing}
              </label>
              <label className="mt-1 flex items-center gap-2 text-sm">
                <input type="checkbox" name="sim" defaultChecked className="accent-nino-orange" /> {t.sim}
              </label>
              {egyptOffer && (
                <>
                  <input type="hidden" name="egyptOffer" value="1" />
                  <p className="mt-2 rounded-lg bg-nino-orange/10 px-3 py-2 text-sm font-medium text-nino-orange">{t.offerHousing}</p>
                </>
              )}
              <p className="mt-2 text-xs text-nino-ink/55">{t.free}</p>
              <button disabled={arrPending} className="mt-2 rounded-full bg-nino-ink px-5 py-2 text-sm text-white disabled:opacity-50">
                {t.save}
              </button>
              {arr?.error && <p className="mt-1 text-xs text-red-600">{t.invalid}</p>}
            </form>
          )}
        </div>
      )}

      {!local && flyrateUrl && (
        <a href={flyrateUrl} target="_blank" rel="noopener noreferrer" className="mt-4 block rounded-xl bg-nino-ink p-4 text-white">
          <p className="font-medium">💱 {t.flyrate}</p>
          <p className="mt-1 text-xs text-white/65">{t.flyrateBody}</p>
          <span className="mt-2 inline-block rounded-full bg-nino-orange px-4 py-1.5 text-xs font-semibold">{t.flyrateCta}</span>
        </a>
      )}
    </section>
  );
}
