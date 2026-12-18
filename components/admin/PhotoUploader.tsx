"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Upload } from "lucide-react";
import { uploadPhotosAction } from "@/lib/pdf/photo-actions";

const TAGS = [
  ["cover", "غلاف الخطة (صورة قوية: طائرة، مدرج، غروب)"],
  ["airfield", "مطارات ومدارج وطائرات تدريب"],
  ["life", "حياة الطلاب: سكن، مدينة، أصدقاء"],
  ["city", "مدينة محددة"],
  ["school", "مدرسة محددة"],
] as const;

/** Phone photos are big: shrink to 2000px JPEG in the browser before sending. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise((r) => c.toBlob((b) => r(b ?? file), "image/jpeg", 0.85));
  } catch {
    return file;
  }
}

export function PhotoUploader({ cities, schools }: { cities: { slug: string; name: string }[]; schools: { slug: string; name: string }[] }) {
  const [tag, setTag] = useState("cover");
  const [slug, setSlug] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState<string | null>(null);
  const router = useRouter();
  const list = tag === "city" ? cities : tag === "school" ? schools : [];

  async function upload() {
    let ok = 0;
    for (let i = 0; i < files.length; i++) {
      setProgress(`${i + 1}/${files.length}`);
      const fd = new FormData();
      fd.append("tag", tag);
      fd.append("slug", list.length ? slug || list[0].slug : "");
      fd.append("photos", await shrink(files[i]), "photo.jpg");
      const r = await uploadPhotosAction(null, fd).catch(() => null);
      ok += r?.ok ?? 0;
    }
    setProgress(`تم رفع ${ok} من ${files.length} ✓`);
    setFiles([]);
    router.refresh();
  }

  return (
    <div className="space-y-3 rounded-2xl bg-white p-5">
      <div className="flex flex-wrap gap-2">
        {TAGS.map(([k, label]) => (
          <button key={k} type="button" onClick={() => setTag(k)} className={`rounded-full px-3 py-1.5 text-sm ${tag === k ? "bg-nino-orange text-white" : "bg-nino-cream"}`}>
            {label}
          </button>
        ))}
      </div>
      {list.length > 0 && (
        <select value={slug || list[0].slug} onChange={(e) => setSlug(e.target.value)} className="w-full rounded-xl border border-nino-line px-3 py-2 text-sm">
          {list.map((x) => (
            <option key={x.slug} value={x.slug}>
              {x.name}
            </option>
          ))}
        </select>
      )}
      <input type="file" accept="image/*" multiple onChange={(e) => setFiles([...(e.target.files ?? [])].slice(0, 20))} className="block w-full text-sm" />
      <button
        type="button"
        disabled={!files.length || (progress !== null && !progress.startsWith("تم"))}
        onClick={upload}
        className="inline-flex items-center gap-2 rounded-full bg-nino-ink px-5 py-2.5 text-sm text-white disabled:opacity-50"
      >
        {progress && !progress.startsWith("تم") ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />} ارفع {files.length || ""} صور
      </button>
      {progress && <p className="text-sm text-nino-ink/70">{progress}</p>}
    </div>
  );
}
