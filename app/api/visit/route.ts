import { randomUUID } from "crypto";
import { db } from "@/db/client";
import { visits } from "@/db/schema";

export const runtime = "nodejs";

const BOT = /bot|crawl|spider|slurp|preview|lighthouse|headless|facebookexternalhit|whatsapp/i;

/** One row per browser session: the top of the admin funnel. */
export async function POST(req: Request) {
  if (BOT.test(req.headers.get("user-agent") ?? "")) return new Response(null, { status: 204 });
  const b = await req.json().catch(() => null);
  const str = (v: unknown, n: number) => (typeof v === "string" && v ? v.slice(0, n) : null);
  const country = req.headers.get("x-vercel-ip-country");
  await db
    .insert(visits)
    .values({
      id: randomUUID(),
      landing: str(b?.landing, 120),
      source: str(b?.source, 60),
      lang: b?.lang === "en" ? "en" : "ar",
      country: country && /^[A-Z]{2}$/.test(country) ? country : null,
      createdAt: new Date().toISOString(),
    })
    .catch(() => {});
  return new Response(null, { status: 204 });
}
