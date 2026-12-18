"use client";

import { useCallback, useState, useTransition } from "react";
import { splitClause } from "@/lib/clause";
import { useRouter } from "next/navigation";
import { track } from "@vercel/analytics";
import { PenLine } from "lucide-react";
import { signStudentAgreement } from "@/lib/advisor/actions";
import { SignaturePad } from "./SignaturePad";

const T = {
  ar: {
    title: "وقّع اتفاقية التمثيل",
    body: "قبل إرسال ملفك للمدارس، وقّع اتفاقيتك مع نينو. الخدمة مجانية لك، وتصلك نسخة موقّعة على إيميلك.",
    name: "الاسم الكامل",
    who: "من يوقّع؟",
    student: "أنا الطالب",
    parent: "ولي الأمر (إذا كان الطالب دون 18)",
    pad: "وقّع هنا بإصبعك",
    clear: "مسح",
    agree: "قرأت الاتفاقية وأوافق عليها، وأفهم أن هذا توقيع إلكتروني ملزم.",
    sign: "وقّع الاتفاقية",
    signing: "جارٍ التوقيع…",
    errors: { terms: "اكتب الاسم ووافق على الاتفاقية.", signature: "ارسم توقيعك في المربع.", not_registered: "أكمل تسجيلك مع نينو أولًا." } as Record<string, string>,
  },
  en: {
    title: "Sign your representation agreement",
    body: "Before we send your profile to schools, sign your agreement with Nino. It's free for you, and a signed copy goes to your email.",
    name: "Full name",
    who: "Who is signing?",
    student: "I'm the student",
    parent: "Parent / guardian (if the student is under 18)",
    pad: "Sign here with your finger",
    clear: "Clear",
    agree: "I have read and agree to this agreement, and understand this is a binding electronic signature.",
    sign: "Sign the agreement",
    signing: "Signing…",
    errors: { terms: "Enter your name and agree to the agreement.", signature: "Draw your signature in the box.", not_registered: "Finish registering with Nino first." } as Record<string, string>,
  },
};

export function StudentSign({ planId, lang, clauses, defaultName }: { planId: string; lang: "ar" | "en"; clauses: string[]; defaultName: string }) {
  const t = T[lang];
  const router = useRouter();
  const [name, setName] = useState(defaultName);
  const [relation, setRelation] = useState<"student" | "parent">("student");
  const [agree, setAgree] = useState(false);
  const [signature, setSignature] = useState<string | null>(null);
  const onSign = useCallback((png: string | null) => setSignature(png), []);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div>
      <h3 className="flex items-center gap-2 font-display text-xl">
        <PenLine size={20} className="text-nino-orange" /> {t.title}
      </h3>
      <p className="mt-1 text-sm text-nino-ink/70">{t.body}</p>

      <ol className="mt-4 max-h-60 space-y-2 overflow-y-auto rounded-xl bg-nino-cream p-4 text-sm leading-relaxed">
        {clauses.map((c, i) => (
          <li key={i} className="flex gap-2">
            <span className="font-semibold text-nino-orange">{i + 1}.</span>
            <span>
              {splitClause(c)[0] && <strong className="font-semibold">{splitClause(c)[0]}. </strong>}
              {splitClause(c)[1]}
            </span>
          </li>
        ))}
      </ol>

      <label className="mt-4 block text-sm">
        <span className="text-nino-ink/60">{t.name}</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 w-full rounded-xl border border-nino-line px-4 py-3 outline-none focus:border-nino-orange"
        />
      </label>
      <fieldset className="mt-3 text-sm">
        <legend className="text-nino-ink/60">{t.who}</legend>
        <div className="mt-1 flex flex-wrap gap-4">
          {(["student", "parent"] as const).map((r) => (
            <label key={r} className="flex items-center gap-2">
              <input type="radio" name="relation" checked={relation === r} onChange={() => setRelation(r)} className="accent-nino-orange" />
              {t[r]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-4" dir="ltr">
        <SignaturePad onChange={onSign} hint={t.pad} clearLabel={t.clear} />
      </div>

      <label className="mt-4 flex items-start gap-3 text-sm">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-4 w-4 accent-nino-orange" />
        <span>{t.agree}</span>
      </label>

      <button
        type="button"
        disabled={pending || !signature || !agree}
        onClick={() =>
          start(async () => {
            setErr(null);
            const res = await signStudentAgreement(planId, { name, relation, agree, signature: signature ?? undefined });
            if (!res.ok) return setErr(res.error ?? "terms");
            track("student_signed", { relation });
            router.refresh();
          })
        }
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-nino-orange px-6 py-3 font-medium text-white disabled:opacity-50"
      >
        <PenLine size={18} /> {pending ? t.signing : t.sign}
      </button>
      {err && <p className="mt-3 text-sm text-red-600">{t.errors[err] ?? t.errors.terms}</p>}
    </div>
  );
}
