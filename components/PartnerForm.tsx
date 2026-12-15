"use client";

import { useActionState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { requestPartnership, type PartnerState } from "@/lib/partners/actions";

const input = "mt-1 w-full rounded-xl border border-nino-line bg-white px-3 py-2.5 text-base outline-none focus:border-nino-orange";

const T = {
  en: {
    school: "School name", name: "Your name", role: "Your role", email: "Work email", phone: "Phone", city: "City / airfield", website: "Website",
    message: "Anything we should know? (programmes, intakes, capacity)", send: "Request partnership",
    ok: "Thank you. We'll email you within one working day with your school dashboard.",
  },
  ar: {
    school: "اسم المدرسة", name: "اسمك", role: "منصبك", email: "إيميل العمل", phone: "الهاتف", city: "المدينة / المطار", website: "الموقع",
    message: "أي معلومات مهمة؟ (البرامج، مواعيد الدفعات، الطاقة الاستيعابية)", send: "اطلب الشراكة",
    ok: "شكرًا لك. سنراسلك خلال يوم عمل واحد مع رابط لوحة مدرستك.",
  },
};

export function PartnerForm({ lang }: { lang: "ar" | "en" }) {
  const t = T[lang];
  const [state, action, pending] = useActionState<PartnerState, FormData>(requestPartnership, null);
  if (state?.ok)
    return (
      <p className="flex items-start gap-3 rounded-2xl bg-white p-6 text-sm">
        <CheckCircle2 className="shrink-0 text-green-600" size={22} /> {t.ok}
      </p>
    );
  return (
    <form action={action} className="grid gap-4 rounded-2xl bg-white p-5 sm:grid-cols-2 sm:p-6">
      <input name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <label className="text-sm">
        {t.school} *<input name="schoolName" required className={input} />
      </label>
      <label className="text-sm">
        {t.name} *<input name="contactName" required autoComplete="name" className={input} />
      </label>
      <label className="text-sm">
        {t.role}
        <input name="role" placeholder="Head of Training, Admissions…" className={input} />
      </label>
      <label className="text-sm">
        {t.email} *<input name="email" type="email" required autoComplete="email" dir="ltr" className={input} />
      </label>
      <label className="text-sm">
        {t.phone}
        <input name="phone" type="tel" autoComplete="tel" dir="ltr" className={input} />
      </label>
      <label className="text-sm">
        {t.city}
        <input name="city" className={input} />
      </label>
      <label className="text-sm sm:col-span-2">
        {t.website}
        <input name="website" type="url" placeholder="https://" dir="ltr" className={input} />
      </label>
      <label className="text-sm sm:col-span-2">
        {t.message}
        <textarea name="message" rows={4} className={input} />
      </label>
      <div className="sm:col-span-2">
        <button disabled={pending} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-nino-orange px-6 py-3 font-medium text-white disabled:opacity-60">
          {pending && <Loader2 size={18} className="animate-spin" />} {t.send}
        </button>
        {state?.error && <p className="mt-2 text-sm text-red-600">{state.error}</p>}
      </div>
    </form>
  );
}
