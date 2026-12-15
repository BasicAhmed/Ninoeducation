"use client";

import { useState } from "react";
import { Check, Copy, Gift, Share2 } from "lucide-react";
import { track } from "@vercel/analytics";

const T = {
  ar: {
    title: (r: number) => `ادعُ صديقًا واربح $${r}`,
    body: (r: number) => `شارك رابطك. عندما يسجّل صديقك في مدرسة طيران عبر نينو، تحصل على $${r}. بدون حد أقصى.`,
    copy: "نسخ الرابط",
    copied: "تم النسخ",
    share: "مشاركة",
    msg: "أنا أجهز لدراسة الطيران مع نينو إديوكيشن، مجاني ويعطيك خطة كاملة بالمدارس والتكلفة. جرّبه:",
    joined: "أصدقاء بدأوا",
    earned: "مكافآتك",
  },
  en: {
    title: (r: number) => `Invite a friend, earn $${r}`,
    body: (r: number) => `Share your link. When a friend enrols at a flight school through Nino, you get $${r}. No limit.`,
    copy: "Copy link",
    copied: "Copied",
    share: "Share",
    msg: "I'm planning my pilot training with Nino Education. It's free and gives you a full plan with schools and costs. Try it:",
    joined: "Friends started",
    earned: "Your rewards",
  },
};

export function InviteFriends({ lang, url, reward, joined, earnedUsd }: { lang: "ar" | "en"; url: string; reward: number; joined: number; earnedUsd: number }) {
  const t = T[lang];
  const [copied, setCopied] = useState(false);
  const text = `${t.msg} ${url}`;
  return (
    <section className="rounded-2xl border border-nino-orange/30 bg-gradient-to-br from-nino-orange/10 to-white p-6">
      <h2 className="flex items-center gap-2 font-display text-xl">
        <Gift size={20} className="text-nino-orange" /> {t.title(reward)}
      </h2>
      <p className="mt-2 text-sm text-nino-ink/70">{t.body(reward)}</p>
      <div dir="ltr" className="mt-4 truncate rounded-xl border border-nino-line bg-white px-3 py-2.5 font-mono text-sm">
        {url}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          onClick={async () => {
            await navigator.clipboard.writeText(url).catch(() => {});
            setCopied(true);
            track("invite_copy");
          }}
          className="inline-flex items-center gap-1.5 rounded-full bg-nino-ink px-4 py-2 text-sm text-white"
        >
          {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? t.copied : t.copy}
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("invite_whatsapp")}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-4 py-2 text-sm text-white"
        >
          WhatsApp
        </a>
        <button
          onClick={() => {
            track("invite_share");
            if (navigator.share) navigator.share({ text: t.msg, url }).catch(() => {});
            else navigator.clipboard.writeText(text).catch(() => {});
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-nino-ink/15 px-4 py-2 text-sm"
        >
          <Share2 size={15} /> {t.share}
        </button>
      </div>
      {(joined > 0 || earnedUsd > 0) && (
        <dl className="mt-4 grid grid-cols-2 gap-2 text-center">
          <div className="rounded-xl bg-white p-3">
            <dt className="text-xs text-nino-ink/55">{t.joined}</dt>
            <dd className="font-display text-2xl">{joined}</dd>
          </div>
          <div className="rounded-xl bg-white p-3">
            <dt className="text-xs text-nino-ink/55">{t.earned}</dt>
            <dd className="font-display text-2xl">${earnedUsd}</dd>
          </div>
        </dl>
      )}
    </section>
  );
}
