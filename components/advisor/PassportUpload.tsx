"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { track } from "@vercel/analytics";
import { BadgeCheck, Camera, Loader2, ShieldCheck } from "lucide-react";

const T = {
  ar: {
    title: "وثّق جواز سفرك",
    body: "ارفع صورة واضحة لصفحة البيانات (التي فيها صورتك والسطرين في الأسفل). نتحقق منها تلقائيًا خلال دقيقة، ثم نرسل ملفك الموثّق للمدارس.",
    tips: ["صوّر الصفحة كاملة على سطح مستوٍ", "إضاءة جيدة بدون انعكاس", "السطران في أسفل الصفحة واضحان"],
    consent: "أوافق أن تحتفظ نينو إديوكيشن بصورة جوازي بشكل خاص لأغراض القبول والتأشيرة فقط، ولن تُرسل الصورة لأي مدرسة.",
    choose: "صوّر الجواز أو اختر صورة",
    checking: "نتحقق من الجواز…",
    verified: "تم توثيق جوازك ✓",
    verifiedBody: "يمكنك الآن إرسال ملفك للمدارس.",
    review: "استلمنا جوازك وسيراجعه فريقنا يدويًا خلال 24 ساعة.",
    sixMonths: "تنبيه: جوازك ينتهي خلال أقل من 6 أشهر. جدده قبل التقديم على التأشيرة.",
    errors: {
      not_passport: "هذه الصورة لا تبدو صفحة بيانات جواز سفر. جرّب صورة لصفحة البيانات.",
      expired: "جواز السفر منتهي. تحتاج جوازًا ساريًا للتقديم.",
      name_mismatch: "الاسم في الجواز لا يطابق اسم المتقدم. يجب أن يكون الجواز للشخص نفسه الذي سجّل. إذا كان اسمك مكتوبًا بشكل مختلف، صحّحه في المحادثة مع نينو.",
      consent: "يرجى الموافقة أولًا.",
      type: "الصيغة غير مدعومة. استخدم صورة JPG أو PNG.",
      size: "الصورة كبيرة جدًا.",
      attempts: "وصلت للحد الأقصى من المحاولات. راسلنا على واتساب.",
      default: "لم نتمكن من التحقق الآن. حاول مرة أخرى.",
    } as Record<string, string>,
  },
  en: {
    title: "Verify your passport",
    body: "Upload a clear photo of the data page (the one with your photo and the two lines at the bottom). We check it automatically in about a minute, then send your verified profile to schools.",
    tips: ["Photograph the whole page on a flat surface", "Good light, no glare", "The two bottom lines must be readable"],
    consent: "I agree that Nino Education stores my passport image privately, for admission and visa purposes only. The image is never sent to schools.",
    choose: "Take or choose a passport photo",
    checking: "Checking your passport…",
    verified: "Passport verified ✓",
    verifiedBody: "You can now send your profile to schools.",
    review: "We received your passport; our team will review it by hand within 24 hours.",
    sixMonths: "Note: your passport expires in under 6 months. Renew it before applying for the visa.",
    errors: {
      not_passport: "This doesn't look like a passport data page. Try a photo of the data page.",
      expired: "This passport has expired. You need a valid passport to apply.",
      name_mismatch: "The name on the passport doesn't match the applicant's name. The passport must belong to the person who registered. If your name was typed differently, correct it in the chat with Nino.",
      consent: "Please agree first.",
      type: "Unsupported format. Use a JPG or PNG photo.",
      size: "The image is too large.",
      attempts: "You've reached the maximum number of attempts. Message us on WhatsApp.",
      default: "We couldn't check it right now. Please try again.",
    } as Record<string, string>,
  },
};

/** Downscale to ≤2000px JPEG in the browser: faster upload, within API limits. */
async function compress(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return await new Promise((res) => canvas.toBlob((b) => res(b ?? file), "image/jpeg", 0.88));
  } catch {
    return file;
  }
}

export function PassportUpload({
  planId,
  lang,
  status,
  attempts,
}: {
  planId: string;
  lang: "ar" | "en";
  status: "verified" | "review" | null;
  attempts: number;
}) {
  const t = T[lang];
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [warn, setWarn] = useState(false);
  const [state, setState] = useState(status);

  if (state === "verified")
    return (
      <section className="flex gap-4 rounded-2xl bg-white p-6">
        <BadgeCheck className="shrink-0 text-nino-orange" size={32} />
        <div>
          <h2 className="font-display text-xl">{t.verified}</h2>
          <p className="mt-1 text-sm text-nino-ink/70">{t.verifiedBody}</p>
          {warn && <p className="mt-2 text-sm text-amber-700">{t.sixMonths}</p>}
        </div>
      </section>
    );

  if (state === "review")
    return (
      <section className="flex gap-4 rounded-2xl bg-white p-6">
        <ShieldCheck className="shrink-0 text-nino-orange" size={32} />
        <p className="text-sm">{t.review}</p>
      </section>
    );

  async function upload(file: File) {
    if (!consent) return setError("consent");
    setBusy(true);
    setError(null);
    setDetail(null);
    try {
      const blob = await compress(file);
      const fd = new FormData();
      fd.append("passport", new File([blob], "passport.jpg", { type: blob.type || "image/jpeg" }));
      fd.append("consent", "yes");
      const res = await fetch(`/api/plan/${planId}/passport`, { method: "POST", body: fd });
      const j = await res.json();
      if (!res.ok) {
        setDetail(j.detail || null);
        throw new Error(j.error || "default");
      }
      track("passport_upload", { status: j.status });
      if (j.status === "rejected") {
        setError(j.reason);
        setDetail(j.reason === "name_mismatch" && j.nameOnPassport ? `Passport: ${j.nameOnPassport}` : null);
      }
      else {
        setWarn(j.validSixMonths === false);
        setState(j.status);
        router.refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "default");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <section className="rounded-2xl border border-nino-line bg-white p-6">
      <h2 className="font-display text-2xl">{t.title}</h2>
      <p className="mt-2 text-sm text-nino-ink/70">{t.body}</p>
      <ul className="mt-3 space-y-1 text-sm text-nino-ink/70">
        {t.tips.map((tip) => (
          <li key={tip}>• {tip}</li>
        ))}
      </ul>
      <label className="mt-4 flex items-start gap-3 text-sm">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-4 w-4 accent-nino-orange" />
        <span>{t.consent}</span>
      </label>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
      />
      <button
        type="button"
        disabled={busy || attempts >= 5}
        onClick={() => (consent ? input.current?.click() : setError("consent"))}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-nino-orange px-6 py-3 font-medium text-white disabled:opacity-50"
      >
        {busy ? <Loader2 size={18} className="animate-spin" /> : <Camera size={18} />}
        {busy ? t.checking : t.choose}
      </button>
      {error && <p className="mt-3 text-sm text-red-600">{t.errors[error] ?? t.errors.default}</p>}
      {error && detail && (
        <p dir="ltr" className="mt-1 text-[11px] text-red-600/60">
          {detail}
        </p>
      )}
    </section>
  );
}
