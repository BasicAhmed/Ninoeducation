import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { flightSchools } from "@/db/schema";
import { recordSignals } from "@/lib/school-ops/signals";

export const runtime = "nodejs";

// School profile page views (sent once per browser session by
// <SchoolViewBeacon>). Bots are ignored so school reports stay honest.
const BOT = /bot|crawl|spider|slurp|preview|lighthouse|headless|facebookexternalhit|whatsapp/i;

export async function POST(req: Request) {
  if (BOT.test(req.headers.get("user-agent") ?? "")) return new Response(null, { status: 204 });
  const body = await req.json().catch(() => null);
  const slug = typeof body?.slug === "string" ? body.slug.slice(0, 120) : "";
  if (!/^[a-z0-9-]+$/.test(slug)) return new Response(null, { status: 204 });
  const [school] = await db.select({ slug: flightSchools.slug }).from(flightSchools).where(eq(flightSchools.slug, slug)).limit(1);
  if (school) {
    const country = req.headers.get("x-vercel-ip-country");
    await recordSignals([school.slug], "profile_view", { country: country && /^[A-Z]{2}$/.test(country) ? country : null });
  }
  return new Response(null, { status: 204 });
}
