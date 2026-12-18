"use client";

import { useTransition } from "react";
import { deletePhotoAction } from "@/lib/pdf/photo-actions";

export function PhotoDelete({ name }: { name: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => confirm("حذف الصورة؟") && start(() => deletePhotoAction(name))}
      className="absolute end-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white"
    >
      {pending ? "…" : "حذف"}
    </button>
  );
}
