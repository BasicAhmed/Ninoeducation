"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { track } from "@vercel/analytics";
import { AlertTriangle, Ban, Send, ShieldAlert } from "lucide-react";
import { sendToSchoolsAction } from "@/lib/advisor/actions";
import { DECLARATIONS, PHRASE, validCommitment, type Block } from "@/lib/advisor/serious";
import { StudentSign } from "./StudentSign";

const STATUS = {
  ar: { sent: "أُرسل", pending_email: "قيد الإرسال", viewed: "شاهدته المدرسة", interested: "المدرسة مهتمة 🎉", needs_info: "المدرسة تحتاج معلومات", declined: "اعتذرت", enrolled: "مسجّل", paid: "مسجّل", invoiced: "مسجّل" },
  en: { sent: "Sent", pending_email: "Sending", viewed: "Viewed by school", interested: "School interested 🎉", needs_info: "School needs info", declined: "Declined", enrolled: "Enrolled", paid: "Enrolled", invoiced: "Enrolled" },
} as Record<"ar" | "en", Record<string, string>>;

const T = {
  ar: {
    title: "أرسل ملفك للمدارس",
    body: "اختر حتى 3 مدارس. نرسل لها ملفك الموثّق (بدون رقمك أو إيميلك)، وتتواصل معك المدرسة عبر نينو.",
    signed: (n: string) => `✍️ الاتفاقية موقّعة باسم ${n}`,
    copy: "تحميل النسخة الموقّعة",
    send: "أرسل ملفي",
    notReady: "أكمل ملفك أولًا من المحادثة مع نينو.",
    done: "تم الإرسال! سنبلغك فور رد المدرسة.",
    status: "حالة الإرسال",
    error: "لم يتم الإرسال. حاول مرة أخرى.",
    warnTitle: "تنبيه مهم: للجادين فقط",
    warn: [
      "لا ترسل ملفك إذا لم تكن جادًا، أو غير مستعد ماليًا الآن، أو تريد فقط أن تجرّب.",
      "المدارس تتعامل مع ملفات نينو كطلاب جاهزين للتسجيل. الملف غير الجاد يضر بك وبغيرك.",
      "عدم الالتزام يعني: نينو لن يستطيع مساعدتك بعد ذلك، والمدارس لن تأخذ ملفك بجدية، وقد تؤخره أو ترفضه.",
    ],
    blocksTitle: "لا يمكن الإرسال بعد:",
    tooExpensive: "الميزانية أقل من رسوم هذه المدرسة",
    review: "مراجعة الإقرار",
    declTitle: "إقرار الجدية",
    declBody: "اقرأ كل بند وأكّده. هذا الإقرار يُحفظ بالتاريخ ويُرسل للمدرسة مع ملفك.",
    typeIt: "اكتب العبارة التالية للتأكيد:",
    confirmSend: "أؤكد وأرسل ملفي",
    back: "رجوع",
    suspended: "تم إيقاف دعم نينو لهذا الملف لعدم الالتزام. لا يمكن إرسال الملف للمدارس.",
    errors: {
      commitment: "أكمل الإقرار واكتب العبارة كما هي.",
      blocked: "ملفك لا يستوفي شروط الإرسال بعد.",
      budget: "ميزانيتك لا تغطي رسوم المدارس المختارة.",
      suspended: "تم إيقاف الدعم لهذا الملف.",
    } as Record<string, string>,
  },
  en: {
    title: "Send your profile to schools",
    body: "Pick up to 3 schools. We send them your verified profile (without your phone or email), and the school contacts you through Nino.",
    signed: (n: string) => `✍️ Agreement signed by ${n}`,
    copy: "Download signed copy",
    send: "Send my profile",
    notReady: "Finish your profile in the chat with Nino first.",
    done: "Sent! We'll tell you as soon as a school responds.",
    status: "Status",
    error: "Not sent. Please try again.",
    warnTitle: "Important: serious applicants only",
    warn: [
      "Do not send your file if you are not serious, not financially ready now, or just exploring.",
      "Schools treat Nino files as students ready to enrol. A file that isn't serious hurts you and every other student.",
      "Not following through means Nino can no longer help you, and schools will not take your file seriously and may delay or reject it.",
    ],
    blocksTitle: "You can't send yet:",
    tooExpensive: "Budget below this school's fees",
    review: "Review the declaration",
    declTitle: "Seriousness declaration",
    declBody: "Read and confirm each point. This declaration is saved with the date and sent to the school with your file.",
    typeIt: "Type this phrase to confirm:",
    confirmSend: "I confirm. Send my file",
    back: "Back",
    suspended: "Nino has stopped supporting this file because the commitments weren't kept. It can't be sent to schools.",
    errors: {
      commitment: "Confirm every point and type the phrase exactly.",
      blocked: "Your file doesn't meet the sending requirements yet.",
      budget: "Your budget doesn't cover the fees of the schools you picked.",
      suspended: "Support for this file has been stopped.",
    } as Record<string, string>,
  },
};

export function SendToSchools({
  planId,
  lang,
  ready,
  schools,
  sent,
  schoolIds,
  signedBy,
  clauses,
  studentName,
  blocks,
  suspended,
}: {
  planId: string;
  lang: "ar" | "en";
  ready: boolean;
  schools: { slug: string; name: string; emailOnFile: boolean; affordable: boolean }[];
  blocks: Block[];
  suspended: boolean;
  sent: { schoolId: string; status: string }[];
  schoolIds: Record<string, string>;
  signedBy: string | null;
  clauses: string[];
  studentName: string;
}) {
  const t = T[lang];
  const router = useRouter();
  const sentStatus = (slug: string) => sent.find((s) => s.schoolId === schoolIds[slug])?.status;
  const [picked, setPicked] = useState<string[]>(schools.filter((s) => !sentStatus(s.slug) && s.affordable).slice(0, 1).map((s) => s.slug));
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [step, setStep] = useState<"pick" | "declare">("pick");
  const [ticked, setTicked] = useState<boolean[]>(() => DECLARATIONS[lang].map(() => false));
  const [phrase, setPhrase] = useState("");
  const unsent = schools.filter((s) => !sentStatus(s.slug));
  const canDeclare = validCommitment(lang, ticked, phrase);

  if (suspended)
    return (
      <section className="rounded-2xl border border-red-300 bg-red-50 p-6">
        <p className="flex items-start gap-3 text-sm font-medium text-red-800">
          <Ban className="shrink-0" size={20} /> {t.suspended}
        </p>
      </section>
    );

  return (
    <section className="rounded-2xl border border-nino-orange/40 bg-white p-6">
      <h2 className="font-display text-2xl">{t.title}</h2>
      <p className="mt-2 text-sm text-nino-ink/70">{t.body}</p>

      <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
        <p className="flex items-center gap-2 font-bold">
          <ShieldAlert size={18} /> {t.warnTitle}
        </p>
        <ul className="mt-2 list-disc space-y-1 ps-5">
          {t.warn.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      </div>

      <ul className="mt-4 space-y-2">
        {schools.map((s) => {
          const st = sentStatus(s.slug);
          return (
            <li key={s.slug} className="flex items-center justify-between gap-3 rounded-xl border border-nino-line px-4 py-3">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  disabled={Boolean(st) || !s.affordable}
                  checked={Boolean(st) || picked.includes(s.slug)}
                  onChange={(e) => setPicked((p) => (e.target.checked ? [...p, s.slug] : p.filter((x) => x !== s.slug)))}
                  className="h-4 w-4 accent-nino-orange"
                />
                <span className="font-medium">{s.name}</span>
              </label>
              {st ? (
                <span className="rounded-full bg-nino-cream px-3 py-1 text-xs">{STATUS[lang][st] ?? st}</span>
              ) : (
                !s.affordable && <span className="text-xs text-red-700">{t.tooExpensive}</span>
              )}
            </li>
          );
        })}
      </ul>

      {signedBy ? (
        <p className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-nino-cream px-4 py-2.5 text-sm">
          <span>{t.signed(signedBy)}</span>
          <a href={`/plan/${planId}/agreement`} className="text-nino-orange underline">
            {t.copy}
          </a>
        </p>
      ) : (
        <div className="mt-6 border-t border-nino-line pt-6">
          <StudentSign planId={planId} lang={lang} clauses={clauses} defaultName={studentName} />
        </div>
      )}

      {signedBy && unsent.length > 0 && blocks.length > 0 && (
        <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          <p className="flex items-center gap-2 font-bold">
            <AlertTriangle size={16} /> {t.blocksTitle}
          </p>
          <ul className="mt-2 list-disc space-y-1 ps-5">
            {blocks.map((b) => (
              <li key={b.key}>{b[lang]}</li>
            ))}
          </ul>
        </div>
      )}

      {signedBy && unsent.length > 0 && blocks.length === 0 &&
        (!ready ? (
          <p className="mt-4 text-sm text-nino-ink/70">{t.notReady}</p>
        ) : step === "pick" ? (
          <button
            type="button"
            disabled={!picked.length}
            onClick={() => setStep("declare")}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-nino-ink px-6 py-3 font-medium text-white disabled:opacity-50"
          >
            {t.review}
          </button>
        ) : (
          <div className="mt-5 rounded-xl border-2 border-nino-ink p-4">
            <h3 className="font-display text-lg">{t.declTitle}</h3>
            <p className="mt-1 text-xs text-nino-ink/60">{t.declBody}</p>
            <ul className="mt-3 space-y-3">
              {DECLARATIONS[lang].map((d, i) => (
                <li key={i}>
                  <label className="flex items-start gap-3 text-sm leading-relaxed">
                    <input
                      type="checkbox"
                      checked={ticked[i]}
                      onChange={(e) => setTicked((x) => x.map((v, j) => (j === i ? e.target.checked : v)))}
                      className="mt-1 h-4 w-4 shrink-0 accent-nino-orange"
                    />
                    {d}
                  </label>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm">{t.typeIt}</p>
            <p className="mt-1 select-none rounded-lg bg-nino-cream px-3 py-2 text-center font-bold">{PHRASE[lang]}</p>
            <input
              value={phrase}
              onChange={(e) => setPhrase(e.target.value)}
              onPaste={(e) => e.preventDefault()}
              autoComplete="off"
              className="mt-2 w-full rounded-xl border border-nino-line px-3 py-2.5 text-base outline-none focus:border-nino-orange"
            />
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setStep("pick")} className="rounded-full bg-nino-cream px-5 py-3 text-sm">
                {t.back}
              </button>
              <button
                type="button"
                disabled={pending || !canDeclare || !picked.length}
                onClick={() =>
                  start(async () => {
                    const res = await sendToSchoolsAction(planId, picked, { ticked, phrase });
                    if (res.ok) {
                      track("referral_sent", { count: picked.length });
                      setMsg(t.done);
                      setStep("pick");
                      router.refresh();
                    } else setMsg(res.error === "not_ready" ? t.notReady : (t.errors[res.error ?? ""] ?? t.error));
                  })
                }
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-nino-orange px-6 py-3 font-medium text-white disabled:opacity-40"
              >
                <Send size={18} /> {t.confirmSend}
              </button>
            </div>
          </div>
        ))}
      {msg && <p className="mt-3 text-sm font-medium text-nino-ink">{msg}</p>}
    </section>
  );
}
