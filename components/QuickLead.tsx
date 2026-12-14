"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { track } from "@vercel/analytics";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { submitQuickLead, type QuickLeadState } from "@/lib/lead-actions";
import { COUNTRIES, PRIORITY_COUNTRY_CODES } from "@/lib/countries";
import { WHATSAPP_NUMBER } from "@/lib/constants";
import type { Lang } from "@/lib/i18n/dictionaries";

const COPY = {
  ar: {
    kicker: "مجاني · بدون التزام",
    title: "خلّينا نساعدك",
    body: "اترك اسمك ورقم واتساب، ومستشار طيران يتواصل معك خلال 24 ساعة بالمدارس والأسعار المناسبة لميزانيتك.",
    name: "اسمك",
    whatsapp: "رقم واتساب",
    country: "بلدك",
    pick: "اختر",
    submit: "تواصلوا معي على واتساب",
    sending: "جارٍ الإرسال…",
    fine: "مجاني تمامًا. لن نشارك رقمك مع أي جهة.",
    full: "أو قدّم الطلب الكامل",
    errName: "اكتب اسمك",
    errPhone: "اكتب رقم واتساب صحيح",
    errCountry: "اختر بلدك",
    errServer: "حدث خطأ. راسلنا على واتساب مباشرة.",
    doneTitle: "وصلنا طلبك!",
    doneBody: "سنراسلك على واتساب خلال 24 ساعة. تريد الرد الآن؟",
    doneCta: "افتح واتساب الآن",
    waText: (ref: string) => `مرحبًا نينو، أرسلت طلبًا سريعًا من الموقع (${ref}) وأريد معرفة المزيد عن دراسة الطيران.`,
  },
  en: {
    kicker: "Free · No commitment",
    title: "Let us help you",
    body: "Leave your name and WhatsApp number and an aviation advisor will message you within 24 hours with schools and prices that fit your budget.",
    name: "Your name",
    whatsapp: "WhatsApp number",
    country: "Your country",
    pick: "Select",
    submit: "Message me on WhatsApp",
    sending: "Sending…",
    fine: "Completely free. We never share your number.",
    full: "or fill in the full application",
    errName: "Enter your name",
    errPhone: "Enter a valid WhatsApp number",
    errCountry: "Select your country",
    errServer: "Something went wrong. Message us on WhatsApp directly.",
    doneTitle: "Got it!",
    doneBody: "We'll message you on WhatsApp within 24 hours. Want to chat now?",
    doneCta: "Open WhatsApp now",
    waText: (ref: string) => `Hi Nino, I sent a quick request from the website (${ref}) and want to know more about pilot training.`,
  },
};

const countries = PRIORITY_COUNTRY_CODES.map((code) => COUNTRIES.find((c) => c.code === code)).filter(
  (c): c is (typeof COUNTRIES)[number] => Boolean(c),
);

export function QuickLead({ lang, interest = "", tone = "light" }: { lang: Lang; interest?: string; tone?: "light" | "dark" }) {
  const t = COPY[lang];
  const pathname = usePathname();
  const [state, action, pending] = useActionState<QuickLeadState, FormData>(submitQuickLead, { ok: false });
  // Controlled, because React resets uncontrolled fields after a form
  // action runs, which would wipe what they typed on a validation error.
  const [country, setCountry] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const dark = tone === "dark";

  useEffect(() => {
    if (state.ok) track("quick_lead_submit", { page: pathname ?? "", country });
  }, [state.ok, pathname, country]);

  const box = dark ? "bg-nino-ink text-white" : "bg-nino-cream text-nino-ink border border-nino-line";
  const input = `w-full rounded-xl border px-4 py-3 text-base outline-none focus:border-nino-orange ${
    dark ? "border-white/20 bg-white/10 text-white placeholder:text-white/40" : "border-nino-line bg-white"
  }`;
  const muted = dark ? "text-white/60" : "text-nino-ink/60";

  if (state.ok) {
    return (
      <div className={`rounded-2xl p-8 text-center ${box}`}>
        <CheckCircle2 className="mx-auto text-nino-orange" size={40} />
        <p className="mt-3 font-display text-2xl">{t.doneTitle}</p>
        <p className={`mt-2 ${muted}`}>{t.doneBody}</p>
        <a
          href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(t.waText(state.ref ?? ""))}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("whatsapp_click", { from: "quick_lead_done" })}
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-3 font-medium text-white"
        >
          <MessageCircle size={18} /> {t.doneCta}
        </a>
      </div>
    );
  }

  const err = state.error;
  return (
    <form action={action} className={`rounded-2xl p-6 md:p-8 ${box}`} noValidate>
      <p className="font-mono text-xs uppercase tracking-widest text-nino-orange">{t.kicker}</p>
      <p className="mt-2 font-display text-2xl">{t.title}</p>
      <p className={`mt-2 text-sm ${muted}`}>{t.body}</p>

      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="source" value={pathname ?? ""} />
      <input type="hidden" name="interest" value={interest} />
      <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <div className="mt-5 grid gap-3 md:grid-cols-3">
        <label className="block">
          <span className="sr-only">{t.name}</span>
          <input name="fullName" value={name} onChange={(e) => setName(e.target.value)} placeholder={t.name} autoComplete="name" className={input} />
          {err === "name" && <span className="mt-1 block text-xs text-red-400">{t.errName}</span>}
        </label>
        <label className="block">
          <span className="sr-only">{t.country}</span>
          <select name="country" value={country} onChange={(e) => setCountry(e.target.value)} className={input}>
            <option value="">{t.country}</option>
            {countries.map((c) => (
              <option key={c.code} value={c.code} className="text-nino-ink">
                {lang === "ar" ? c.name : c.nameEn}
              </option>
            ))}
          </select>
          {err === "country" && <span className="mt-1 block text-xs text-red-400">{t.errCountry}</span>}
        </label>
        <label className="block">
          <span className="sr-only">{t.whatsapp}</span>
          <input
            name="whatsapp"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            type="tel"
            inputMode="tel"
            dir="ltr"
            placeholder={country ? `+${countries.find((c) => c.code === country)?.dialCode ?? ""} …` : t.whatsapp}
            autoComplete="tel"
            className={input}
          />
          {err === "phone" && <span className="mt-1 block text-xs text-red-400">{t.errPhone}</span>}
        </label>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-nino-orange px-6 py-3.5 font-medium text-white transition hover:brightness-110 disabled:opacity-60"
      >
        <MessageCircle size={18} /> {pending ? t.sending : t.submit}
      </button>
      {err === "server" && <p className="mt-2 text-center text-xs text-red-400">{t.errServer}</p>}
      <p className={`mt-3 text-center text-xs ${muted}`}>
        {t.fine}{" "}
        <Link href={lang === "en" ? "/en/apply" : "/apply"} className="underline">
          {t.full}
        </Link>
      </p>
    </form>
  );
}
