"use client";

import { useCallback, useState, useTransition } from "react";
import { splitClause } from "@/lib/clause";
import { useRouter } from "next/navigation";
import { PenLine } from "lucide-react";
import { respondToReferral } from "@/lib/advisor/actions";
import { SignaturePad } from "./SignaturePad";

const ERRORS: Record<string, string> = {
  terms: "Enter your full name and role, and tick the box to confirm.",
  email: "Enter a valid email address — we'll send the signed agreement there.",
  signature: "Please draw your signature in the box.",
};

export function ReferralResponse({ token, status, clauses }: { token: string; status: string; clauses: string[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [agree, setAgree] = useState(false);
  const [signature, setSignature] = useState<string | null>(null);
  const onSign = useCallback((png: string | null) => setSignature(png), []);
  const [msg, setMsg] = useState<string | null>(
    status === "declined" ? "You declined this referral." : status === "needs_info" ? "We've received your question and will reply shortly." : null,
  );
  const [pending, start] = useTransition();

  const act = (action: "accept" | "needs_info" | "decline") =>
    start(async () => {
      const res = await respondToReferral(token, action, { name, role, email, note, agree, signature: signature ?? undefined });
      if (!res.ok) return setMsg(ERRORS[res.error ?? ""] ?? "Something went wrong. Please try again.");
      if (action === "accept") router.refresh();
      else setMsg(action === "decline" ? "Thank you — we've noted that." : "Thanks — Nino will reply shortly.");
    });

  const input = "mt-1 w-full rounded-xl border border-nino-line px-4 py-3 outline-none focus:border-nino-orange";

  return (
    <section className="mt-6 rounded-2xl border border-nino-orange/40 bg-white p-6">
      <h2 className="flex items-center gap-2 font-display text-xl">
        <PenLine size={20} className="text-nino-orange" /> Sign the referral agreement
      </h2>
      <p className="mt-1 text-sm text-nino-ink/60">Sign to receive the student&apos;s contact details. You&apos;ll get the signed agreement as a PDF by email.</p>

      <ol className="mt-4 max-h-64 space-y-2 overflow-y-auto rounded-xl bg-nino-cream p-4 text-sm leading-relaxed">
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

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="text-nino-ink/60">Full name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Smith" autoComplete="name" className={input} />
        </label>
        <label className="block text-sm">
          <span className="text-nino-ink/60">Role</span>
          <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Head of Admissions" className={input} />
        </label>
      </div>
      <label className="mt-3 block text-sm">
        <span className="text-nino-ink/60">Work email (signed copy goes here)</span>
        <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="admissions@school.co.za" autoComplete="email" className={input} />
      </label>

      <div className="mt-4">
        <SignaturePad onChange={onSign} />
      </div>

      <label className="mt-4 flex items-start gap-3 text-sm">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-4 w-4 accent-nino-orange" />
        <span>I am authorised to sign on behalf of the school, and I agree to the referral agreement above. I understand this is a legally binding electronic signature.</span>
      </label>

      <button
        type="button"
        disabled={pending || !signature}
        onClick={() => act("accept")}
        className="mt-5 w-full rounded-full bg-nino-orange px-5 py-3.5 font-medium text-white disabled:opacity-50"
      >
        {pending ? "Signing…" : "Sign & show contact details"}
      </button>

      <details className="mt-5 text-sm">
        <summary className="cursor-pointer text-nino-ink/60">Not ready to sign?</summary>
        <label className="mt-3 block">
          <span className="text-nino-ink/60">Note (optional)</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className={input} />
        </label>
        <div className="mt-3 flex gap-2">
          <button type="button" disabled={pending} onClick={() => act("needs_info")} className="rounded-full border border-nino-ink px-5 py-2.5">
            Need more info
          </button>
          <button type="button" disabled={pending} onClick={() => act("decline")} className="rounded-full px-5 py-2.5 text-nino-ink/60">
            Not a fit
          </button>
        </div>
      </details>
      {msg && <p className="mt-3 text-sm font-medium">{msg}</p>}
    </section>
  );
}
