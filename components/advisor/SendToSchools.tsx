"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { track } from "@vercel/analytics";
import { Send } from "lucide-react";
import { sendToSchoolsAction } from "@/lib/advisor/actions";

const STATUS = {
  ar: { sent: "أُرسل", pending_email: "قيد الإرسال", viewed: "شاهدته المدرسة", interested: "المدرسة مهتمة 🎉", needs_info: "المدرسة تحتاج معلومات", declined: "اعتذرت", enrolled: "مسجّل", paid: "مسجّل", invoiced: "مسجّل" },
  en: { sent: "Sent", pending_email: "Sending", viewed: "Viewed by school", interested: "School interested 🎉", needs_info: "School needs info", declined: "Declined", enrolled: "Enrolled", paid: "Enrolled", invoiced: "Enrolled" },
} as Record<"ar" | "en", Record<string, string>>;

const T = {
  ar: {
    title: "أرسل ملفك للمدارس",
    body: "اختر حتى 3 مدارس. نرسل لها ملفك الموثّق (بدون رقمك أو إيميلك)، وتتواصل معك المدرسة عبر نينو.",
    consent: "أوافق أن ترسل نينو ملفي (الاسم الأول، الجنسية، العمر، الهدف، الميزانية، وحالة التوثيق) للمدارس المختارة.",
    send: "أرسل ملفي",
    notReady: "أكمل ملفك أولًا من المحادثة مع نينو.",
    done: "تم الإرسال! سنبلغك فور رد المدرسة.",
    status: "حالة الإرسال",
    error: "لم يتم الإرسال. حاول مرة أخرى.",
  },
  en: {
    title: "Send your profile to schools",
    body: "Pick up to 3 schools. We send them your verified profile (without your phone or email), and the school contacts you through Nino.",
    consent: "I agree that Nino sends my profile (first name, nationality, age, goal, budget and verification status) to the selected schools.",
    send: "Send my profile",
    notReady: "Finish your profile in the chat with Nino first.",
    done: "Sent! We'll tell you as soon as a school responds.",
    status: "Status",
    error: "Not sent. Please try again.",
  },
};

export function SendToSchools({
  planId,
  lang,
  ready,
  schools,
  sent,
  schoolIds,
}: {
  planId: string;
  lang: "ar" | "en";
  ready: boolean;
  schools: { slug: string; name: string; emailOnFile: boolean }[];
  sent: { schoolId: string; status: string }[];
  schoolIds: Record<string, string>;
}) {
  const t = T[lang];
  const router = useRouter();
  const sentStatus = (slug: string) => sent.find((s) => s.schoolId === schoolIds[slug])?.status;
  const [picked, setPicked] = useState<string[]>(schools.filter((s) => !sentStatus(s.slug)).slice(0, 1).map((s) => s.slug));
  const [consent, setConsent] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const unsent = schools.filter((s) => !sentStatus(s.slug));

  return (
    <section className="rounded-2xl border border-nino-orange/40 bg-white p-6">
      <h2 className="font-display text-2xl">{t.title}</h2>
      <p className="mt-2 text-sm text-nino-ink/70">{t.body}</p>

      <ul className="mt-4 space-y-2">
        {schools.map((s) => {
          const st = sentStatus(s.slug);
          return (
            <li key={s.slug} className="flex items-center justify-between gap-3 rounded-xl border border-nino-line px-4 py-3">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  disabled={Boolean(st)}
                  checked={Boolean(st) || picked.includes(s.slug)}
                  onChange={(e) => setPicked((p) => (e.target.checked ? [...p, s.slug] : p.filter((x) => x !== s.slug)))}
                  className="h-4 w-4 accent-nino-orange"
                />
                <span className="font-medium">{s.name}</span>
              </label>
              {st && <span className="rounded-full bg-nino-cream px-3 py-1 text-xs">{STATUS[lang][st] ?? st}</span>}
            </li>
          );
        })}
      </ul>

      {unsent.length > 0 &&
        (ready ? (
          <>
            <label className="mt-4 flex items-start gap-3 text-sm">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-4 w-4 accent-nino-orange" />
              <span>{t.consent}</span>
            </label>
            <button
              type="button"
              disabled={pending || !consent || !picked.length}
              onClick={() =>
                start(async () => {
                  const res = await sendToSchoolsAction(planId, picked, consent);
                  if (res.ok) {
                    track("referral_sent", { count: picked.length });
                    setMsg(t.done);
                    router.refresh();
                  } else setMsg(res.error === "not_ready" ? t.notReady : t.error);
                })
              }
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-nino-orange px-6 py-3 font-medium text-white disabled:opacity-50"
            >
              <Send size={18} /> {t.send}
            </button>
          </>
        ) : (
          <p className="mt-4 text-sm text-nino-ink/70">{t.notReady}</p>
        ))}
      {msg && <p className="mt-3 text-sm font-medium text-nino-ink">{msg}</p>}
    </section>
  );
}
