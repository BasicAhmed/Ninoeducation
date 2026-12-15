import { and, asc, eq, isNull, lt, or } from "drizzle-orm";
import { db } from "@/db/client";
import { flightSchools } from "@/db/schema";
import { sendAdminDigest, sendMonthlyReports, sendStaleInfoRequests } from "@/lib/school-ops/outreach";
import { previousMonth } from "@/lib/school-ops/signals";
import { enrichSchool } from "@/lib/school-ops/enrich";
import { deliverPendingReferrals } from "@/lib/advisor/referrals";
import { invoiceReminders } from "@/lib/advisor/invoices";
import { referrals } from "@/db/schema";

// Daily school operations (Vercel Cron, see vercel.json):
//  - 1st of the month: each school's monthly demand report.
//  - Mondays: the admin's weekly digest.
//  - Every day: fee/intake update requests to schools with stale info
//    (once per quarter each), and the AI finder refreshes one school
//    that has no email or hasn't been checked in 90 days.

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });

  const started = Date.now();
  const today = new Date();
  const out: Record<string, unknown> = {};

  if (today.getUTCDate() === 1) out.reports = await sendMonthlyReports(previousMonth(today)).catch((e) => String(e));
  if (today.getUTCDay() === 1) out.digest = await sendAdminDigest().catch((e) => String(e));
  out.infoRequests = await sendStaleInfoRequests(10).catch((e) => String(e));

  // Retry referrals that couldn't be emailed (no address then, or a send failure).
  const waiting = await db.selectDistinct({ schoolId: referrals.schoolId }).from(referrals).where(eq(referrals.status, "pending_email"));
  let delivered = 0;
  for (const w of waiting) delivered += await deliverPendingReferrals(w.schoolId).catch(() => 0);
  out.pendingDelivered = delivered;
  out.invoiceReminders = await invoiceReminders().catch((e) => String(e));

  if (process.env.ANTHROPIC_API_KEY && Date.now() - started < 8_000) {
    const [next] = await db
      .select({ slug: flightSchools.slug })
      .from(flightSchools)
      .where(
        and(
          eq(flightSchools.status, "published"),
          or(isNull(flightSchools.contactEmail), isNull(flightSchools.infoCheckedAt), lt(flightSchools.infoCheckedAt, new Date(Date.now() - 90 * 86_400_000).toISOString())),
        ),
      )
      .orderBy(asc(flightSchools.infoCheckedAt))
      .limit(1);
    if (next) out.aiChecked = await enrichSchool(next.slug).then((r) => ({ slug: r.slug, applied: r.findings.applied })).catch((e) => String(e));
  }

  return Response.json(out);
}
