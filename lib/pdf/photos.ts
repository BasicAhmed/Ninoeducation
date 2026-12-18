import path from "path";
import { readFile } from "fs/promises";
import { storageAdmin } from "@/lib/advisor/passport";

// Real photos for the Pilot Plan and agreement PDFs.
//  1. The team's own photo library (Admin → Photos): real South African
//     airfields, schools, cities and student life, stored in a public
//     bucket. File names start with their tag: cover-, airfield-, life-,
//     city-<slug>-, school-<slug>-.
//  2. Each school's own cover photo.
//  3. A bundled fallback so a PDF never breaks.
// Every image is fetched with a timeout and cached per server instance.

export const PHOTO_BUCKET = "pdf-photos";
export const PHOTO_TAGS = ["cover", "airfield", "life", "city", "school"] as const;

type Img = { data: Buffer; format: "jpg" | "png" };
const cache = new Map<string, Img | null>();
let listCache: { at: number; names: string[] } | null = null;

function sniff(buf: Buffer): Img["format"] | null {
  if (buf[0] === 0xff && buf[1] === 0xd8) return "jpg";
  if (buf[0] === 0x89 && buf[1] === 0x50) return "png";
  return null;
}

/** Fetch an image as JPEG/PNG bytes (react-pdf can't read WebP/AVIF). */
export async function loadImage(url: string | null | undefined): Promise<Img | null> {
  if (!url) return null;
  if (cache.has(url)) return cache.get(url)!;
  let out: Img | null = null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (res.ok) {
      let buf = Buffer.from(await res.arrayBuffer());
      let fmt = sniff(buf);
      if (!fmt || buf.length > 900_000) {
        // Convert WebP/AVIF and shrink big photos so the PDF stays light.
        const sharp = (await import("sharp")).default;
        buf = await sharp(buf).rotate().resize({ width: 1400, withoutEnlargement: true }).jpeg({ quality: 78 }).toBuffer();
        fmt = "jpg";
      }
      out = { data: buf, format: fmt };
    }
  } catch {
    out = null;
  }
  cache.set(url, out);
  return out;
}

export async function fallbackPhoto(): Promise<Img> {
  const key = "local:hero";
  if (cache.get(key)) return cache.get(key)!;
  const data = await readFile(path.join(process.cwd(), "lib/pdf/assets/photo-fallback.jpg"));
  const img = { data, format: "jpg" as const };
  cache.set(key, img);
  return img;
}

/** All photo names in the library (cached 10 minutes). */
export async function libraryNames() {
  if (listCache && Date.now() - listCache.at < 600_000) return listCache.names;
  const storage = storageAdmin();
  if (!storage) return [];
  const { data } = await storage.storage.from(PHOTO_BUCKET).list("", { limit: 500, sortBy: { column: "created_at", order: "desc" } });
  const names = (data ?? []).map((f) => f.name).filter((n) => /\.(jpe?g|png)$/i.test(n));
  listCache = { at: Date.now(), names };
  return names;
}

export function photoUrl(name: string) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return base ? `${base}/storage/v1/object/public/${PHOTO_BUCKET}/${encodeURIComponent(name)}` : null;
}

export function clearPhotoCache() {
  listCache = null;
}

/** Pick photos for a document: stable per plan (same PDF each download), varied between plans. */
export async function pickPhotos(seed: string, wants: { tag: string; n: number }[]) {
  const names = await libraryNames();
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const used = new Set<string>();
  const out: Record<string, (Img | null)[]> = {};
  for (const w of wants) {
    const pool = names.filter((n) => n.startsWith(`${w.tag}-`) && !used.has(n));
    const chosen: string[] = [];
    for (let i = 0; i < Math.min(w.n, pool.length); i++) chosen.push(pool[(h + i * 7) % pool.length]);
    chosen.forEach((c) => used.add(c));
    out[w.tag] = await Promise.all(chosen.map((c) => loadImage(photoUrl(c))));
  }
  return out;
}
