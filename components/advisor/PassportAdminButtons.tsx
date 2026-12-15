"use client";

import { useTransition } from "react";
import { approvePassportAction, passportUrlAction } from "@/lib/advisor/actions";

export function PassportAdminButtons({ docId, canApprove, hasImage }: { docId: string; canApprove: boolean; hasImage: boolean }) {
  const [pending, start] = useTransition();
  return (
    <span className="ms-2 inline-flex gap-2">
      {hasImage && (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const url = await passportUrlAction(docId);
              if (url) window.open(url, "_blank", "noopener");
            })
          }
          className="rounded-full bg-white px-3 py-0.5 text-xs"
        >
          عرض الصورة
        </button>
      )}
      {canApprove && (
        <button
          type="button"
          disabled={pending}
          onClick={() => start(() => approvePassportAction(docId))}
          className="rounded-full bg-nino-orange px-3 py-0.5 text-xs text-white"
        >
          اعتماد يدوي
        </button>
      )}
    </span>
  );
}
