"use client";

import { useActionState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { updateSchoolFromPortal, type PortalState } from "@/lib/school-ops/portal-actions";

type Values = {
  priceMinUsd: number;
  priceMaxUsd: number;
  durationMonthsMin: number;
  durationMonthsMax: number;
  nextIntakeDate: string | null;
  seatsAvailable: number | null;
  contactEmail: string | null;
  contactName: string | null;
  phone: string | null;
  websiteUrl: string | null;
  hasAccommodation: boolean;
};

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-nino-ink/50">{hint}</span>}
    </label>
  );
}

const input = "mt-1 w-full rounded-xl border border-nino-line bg-white px-3 py-2.5 text-base outline-none focus:border-nino-orange";

export function SchoolPortalForm({ token, values }: { token: string; values: Values }) {
  const [state, action, pending] = useActionState<PortalState, FormData>(updateSchoolFromPortal.bind(null, token), null);
  return (
    <form action={action} className="space-y-5 rounded-2xl bg-white p-5 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="CPL programme fee from (USD)" hint="Zero to CPL, all-in, as students would pay">
          <input name="priceMinUsd" inputMode="numeric" defaultValue={values.priceMinUsd} className={input} />
        </Field>
        <Field label="CPL programme fee up to (USD)">
          <input name="priceMaxUsd" inputMode="numeric" defaultValue={values.priceMaxUsd} className={input} />
        </Field>
        <Field label="Duration from (months)">
          <input name="durationMonthsMin" inputMode="numeric" defaultValue={values.durationMonthsMin} className={input} />
        </Field>
        <Field label="Duration up to (months)">
          <input name="durationMonthsMax" inputMode="numeric" defaultValue={values.durationMonthsMax} className={input} />
        </Field>
        <Field label="Next intake" hint="Leave empty if you take students year-round">
          <input name="nextIntakeDate" type="date" defaultValue={values.nextIntakeDate ?? ""} className={input} />
        </Field>
        <Field label="Seats available for that intake" hint="Optional">
          <input name="seatsAvailable" inputMode="numeric" defaultValue={values.seatsAvailable ?? ""} className={input} />
        </Field>
        <Field label="Admissions email" hint="Where Nino sends verified student referrals">
          <input name="contactEmail" type="email" defaultValue={values.contactEmail ?? ""} className={input} />
        </Field>
        <Field label="Admissions contact name">
          <input name="contactName" defaultValue={values.contactName ?? ""} className={input} />
        </Field>
        <Field label="Phone">
          <input name="phone" type="tel" defaultValue={values.phone ?? ""} className={input} />
        </Field>
        <Field label="Website">
          <input name="websiteUrl" type="url" defaultValue={values.websiteUrl ?? ""} className={input} />
        </Field>
      </div>
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" name="hasAccommodation" defaultChecked={values.hasAccommodation} className="h-4 w-4 accent-nino-orange" />
        We offer student accommodation
      </label>
      <button
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-nino-orange px-6 py-3 font-medium text-white disabled:opacity-60"
      >
        {pending && <Loader2 size={18} className="animate-spin" />}
        Confirm details
      </button>
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state?.ok && (
        <p className="flex items-center gap-2 text-sm text-green-700">
          <CheckCircle2 size={16} /> Saved. Students see the new details now.
        </p>
      )}
    </form>
  );
}
