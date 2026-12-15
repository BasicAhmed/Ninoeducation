"use client";

import { useActionState } from "react";
import { CheckCircle2, Loader2, Users } from "lucide-react";
import { addParentAction, type ParentState } from "@/lib/advisor/actions";

const T = {
  ar: { title: "أضف ولي أمرك", body: "يستلم خطة الطيار الآن، ورسالة تلقائية عند كل خطوة.", name: "الاسم", email: "الإيميل", wa: "واتساب (اختياري)", add: "أرسل له الخطة", added: "ولي الأمر يستلم التحديثات:", email_err: "أدخل إيميل صحيح.", change: "تغيير" },
  en: { title: "Add your parent", body: "They get your Pilot Plan now, and an automatic message at every step.", name: "Name", email: "Email", wa: "WhatsApp (optional)", add: "Send them the plan", added: "Your parent gets updates:", email_err: "Enter a valid email.", change: "Change" },
};

const input = "w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-base text-white placeholder:text-white/45 outline-none focus:border-nino-orange";

export function ParentInvite({ planId, lang, current }: { planId: string; lang: "ar" | "en"; current?: { name?: string; email?: string } }) {
  const t = T[lang];
  const [state, action, pending] = useActionState<ParentState, FormData>(addParentAction.bind(null, planId), null);
  if (current?.email && !state)
    return (
      <p className="mt-4 flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm">
        <CheckCircle2 size={16} className="text-green-400" /> {t.added} <span dir="ltr">{current.email}</span>
      </p>
    );
  if (state?.ok)
    return (
      <p className="mt-4 flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm">
        <CheckCircle2 size={16} className="text-green-400" /> {t.added} ✓
      </p>
    );
  return (
    <form action={action} className="mt-5 rounded-2xl bg-white/5 p-4">
      <p className="flex items-center gap-2 font-medium">
        <Users size={16} className="text-nino-orange" /> {t.title}
      </p>
      <p className="mt-1 text-xs text-white/60">{t.body}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <input name="parentName" placeholder={t.name} className={input} autoComplete="off" />
        <input name="parentEmail" type="email" required dir="ltr" placeholder={t.email} className={input} />
        <input name="parentWhatsapp" type="tel" dir="ltr" placeholder={t.wa} className={input} />
      </div>
      <button disabled={pending} className="mt-3 inline-flex items-center gap-2 rounded-full bg-nino-orange px-5 py-2.5 text-sm font-medium disabled:opacity-60">
        {pending && <Loader2 size={15} className="animate-spin" />} {t.add}
      </button>
      {state?.error && <p className="mt-2 text-sm text-red-300">{t.email_err}</p>}
    </form>
  );
}
