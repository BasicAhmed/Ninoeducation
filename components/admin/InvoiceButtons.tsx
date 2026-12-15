"use client";

import { useTransition } from "react";
import { issueInvoiceAction, markInvoicePaidAction, markRewardPaidAction } from "@/lib/advisor/actions";

export function MarkPaidButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => confirm("تأكيد استلام الدفعة؟") && start(() => markInvoicePaidAction(id))}
      className="rounded-full bg-green-600 px-3 py-1.5 text-xs text-white disabled:opacity-50"
    >
      {pending ? "…" : "تم الدفع ✓"}
    </button>
  );
}

export function IssueInvoiceButton({ referralId }: { referralId: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await issueInvoiceAction(referralId);
          if (!r.ok) alert("أدخل قيمة أول قسط دراسي في الإحالة أولًا.");
        })
      }
      className="rounded-full bg-nino-ink px-3 py-1.5 text-xs text-white disabled:opacity-50"
    >
      {pending ? "…" : "أصدر الفاتورة"}
    </button>
  );
}

export function RewardPaidButton({ planId }: { planId: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => confirm("تم دفع المكافأة؟") && start(() => markRewardPaidAction(planId))}
      className="rounded-full bg-green-600 px-3 py-1.5 text-xs text-white disabled:opacity-50"
    >
      {pending ? "…" : "دُفعت ✓"}
    </button>
  );
}
