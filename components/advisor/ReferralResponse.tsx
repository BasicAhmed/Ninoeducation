"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { respondToReferral } from "@/lib/advisor/actions";

export function ReferralResponse({ token, status }: { token: string; status: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [agree, setAgree] = useState(false);
  const [msg, setMsg] = useState<string | null>(status === "declined" ? "You declined this referral." : status === "needs_info" ? "We've received your question and will reply shortly." : null);
  const [pending, start] = useTransition();

  const act = (action: "accept" | "needs_info" | "decline") =>
    start(async () => {
      const res = await respondToReferral(token, action, { name, note, agree });
      if (!res.ok) return setMsg(res.error === "terms" ? "Enter your name and tick the box to accept the terms." : "Something went wrong. Please try again.");
      if (action === "accept") router.refresh();
      else setMsg(action === "decline" ? "Thank you — we've noted that." : "Thanks — Nino will reply shortly.");
    });

  return (
    <section className="mt-6 rounded-2xl border border-nino-orange/40 bg-white p-6">
      <h2 className="font-display text-xl">Respond</h2>
      <label className="mt-4 block text-sm">
        <span className="text-nino-ink/60">Your name and role</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Jane Smith, Admissions"
          className="mt-1 w-full rounded-xl border border-nino-line px-4 py-3 outline-none focus:border-nino-orange"
        />
      </label>
      <label className="mt-3 block text-sm">
        <span className="text-nino-ink/60">Note (optional)</span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          className="mt-1 w-full rounded-xl border border-nino-line px-4 py-3 outline-none focus:border-nino-orange"
        />
      </label>
      <label className="mt-4 flex items-start gap-3 text-sm">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-4 w-4 accent-nino-orange" />
        <span>On behalf of the school, I accept the referral terms above for this student.</span>
      </label>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          disabled={pending}
          onClick={() => act("accept")}
          className="flex-1 rounded-full bg-nino-orange px-5 py-3 font-medium text-white disabled:opacity-50"
        >
          Accept & show contact details
        </button>
        <button type="button" disabled={pending} onClick={() => act("needs_info")} className="rounded-full border border-nino-ink px-5 py-3 text-sm">
          Need more info
        </button>
        <button type="button" disabled={pending} onClick={() => act("decline")} className="rounded-full px-5 py-3 text-sm text-nino-ink/60">
          Not a fit
        </button>
      </div>
      {msg && <p className="mt-3 text-sm">{msg}</p>}
    </section>
  );
}
