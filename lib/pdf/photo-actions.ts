"use server";

import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/admin-auth";
import { storageAdmin } from "@/lib/advisor/passport";
import { PHOTO_BUCKET, clearPhotoCache } from "./photos";

export type PhotoState = { ok?: number; error?: string } | null;

/** Admin uploads real photos for the PDFs; each is resized and tagged by file name. */
export async function uploadPhotosAction(_prev: PhotoState, form: FormData): Promise<PhotoState> {
  if (!(await isAdmin())) return { error: "unauthorized" };
  const storage = storageAdmin();
  if (!storage) return { error: "SUPABASE_SERVICE_ROLE_KEY missing" };
  const tag = String(form.get("tag") ?? "");
  const slug = String(form.get("slug") ?? "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
  if (!["cover", "airfield", "life", "city", "school"].includes(tag)) return { error: "tag" };
  if ((tag === "city" || tag === "school") && !slug) return { error: "slug" };
  const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0).slice(0, 20);
  if (!files.length) return { error: "no_files" };

  const sharp = (await import("sharp")).default;
  await storage.storage.createBucket(PHOTO_BUCKET, { public: true }).catch(() => {});
  let ok = 0;
  for (const f of files) {
    try {
      const buf = await sharp(Buffer.from(await f.arrayBuffer()))
        .rotate()
        .resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 80, mozjpeg: true })
        .toBuffer();
      const name = `${tag}-${slug ? `${slug}-` : ""}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.jpg`;
      const { error } = await storage.storage.from(PHOTO_BUCKET).upload(name, buf, { contentType: "image/jpeg" });
      if (!error) ok++;
    } catch (e) {
      console.error("[photos] upload failed:", e);
    }
  }
  clearPhotoCache();
  revalidatePath("/admin/photos");
  return { ok };
}

export async function deletePhotoAction(name: string) {
  if (!(await isAdmin())) return;
  const storage = storageAdmin();
  if (!storage) return;
  await storage.storage.from(PHOTO_BUCKET).remove([name]);
  clearPhotoCache();
  revalidatePath("/admin/photos");
}
