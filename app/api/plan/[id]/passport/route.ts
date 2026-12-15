import { randomUUID } from "crypto";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { advisorSessions, applications, pilotPlans, studentDocuments } from "@/db/schema";
import { getPlan } from "@/lib/advisor/plans";
import { verifyPassport, storageAdmin, PASSPORT_BUCKET } from "@/lib/advisor/passport";
import { readiness } from "@/lib/advisor/profile";
import { cheapestFit } from "@/lib/advisor/matching";
import { sendEmail } from "@/lib/email";
import { ADMIN_NOTIFICATION_EMAIL, SITE_URL } from "@/lib/constants";
import { AdvisorAdminAlertEmail } from "@/emails/AdvisorAdminAlert";
import { notifyStudent } from "@/lib/advisor/notify";

export const runtime = "nodejs";
export const maxDuration = 60;

const TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const MAX_ATTEMPTS = 8;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!process.env.ANTHROPIC_API_KEY) return Response.json({ error: "not_configured" }, { status: 503 });

  const plan = await getPlan(id);
  if (!plan) return Response.json({ error: "not_found" }, { status: 404 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("passport");
  const consent = form?.get("consent") === "yes";
  if (!consent) return Response.json({ error: "consent" }, { status: 400 });
  if (!(file instanceof File)) return Response.json({ error: "no_file" }, { status: 400 });
  const type = file.type as (typeof TYPES)[number];
  if (!TYPES.includes(type)) return Response.json({ error: "type" }, { status: 400 });
  if (file.size > 4.5 * 1024 * 1024) return Response.json({ error: "size" }, { status: 400 });

  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(studentDocuments)
    .where(eq(studentDocuments.planId, id));
  if (n >= MAX_ATTEMPTS) return Response.json({ error: "attempts" }, { status: 429 });

  const buf = Buffer.from(await file.arrayBuffer());
  let result;
  try {
    result = await verifyPassport(buf, type, plan.studentName);
  } catch (err) {
    console.error("[passport] verify failed:", err);
    const detail = (err as { error?: { error?: { message?: string } } }).error?.error?.message ?? (err as Error).message ?? "";
    return Response.json({ error: "verify_failed", detail: String(detail).slice(0, 160) }, { status: 502 });
  }

  // Keep the image privately for the team (visa help, manual review).
  let storagePath = "";
  const storage = storageAdmin();
  if (storage && result.status !== "rejected") {
    const path = `${id}/${Date.now()}.${type.split("/")[1]}`;
    const { error } = await storage.storage.from(PASSPORT_BUCKET).upload(path, buf, { contentType: type, upsert: false });
    if (error) console.error("[passport] storage upload failed:", error.message);
    else storagePath = path;
  }

  const now = new Date().toISOString();
  await db.insert(studentDocuments).values({
    id: randomUUID(),
    planId: id,
    applicationId: plan.applicationId,
    type: "passport",
    storagePath,
    status: result.status,
    checks: result.checks,
    createdAt: now,
  });

  if (result.status === "verified") {
    // From now on use the legal name exactly as on the passport, so
    // schools, agreements and the visa paperwork all match it.
    const legal = result.checks.nameOnPassport
      ? result.checks.nameOnPassport.toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase()).trim()
      : null;
    const profile = { ...plan.profile, passportVerified: true, ...(legal ? { name: legal } : {}) };
    await db
      .update(pilotPlans)
      .set({ profile, ...(legal ? { studentName: legal } : {}), updatedAt: now })
      .where(eq(pilotPlans.id, id));
    if (legal && plan.applicationId) await db.update(applications).set({ fullName: legal, updatedAt: now }).where(eq(applications.id, plan.applicationId));
    if (plan.sessionId) {
      const r = readiness(profile, await cheapestFit(profile));
      await db
        .update(advisorSessions)
        .set({ profile, score: r.score, tier: r.tier, updatedAt: now })
        .where(eq(advisorSessions.id, plan.sessionId));
    }
  }

  if (result.status !== "rejected") {
    await sendEmail({
      to: ADMIN_NOTIFICATION_EMAIL,
      subject: `${result.status === "verified" ? "✅ جواز موثّق" : "🔎 جواز يحتاج مراجعة"}: ${plan.studentName}`,
      react: AdvisorAdminAlertEmail({
        title: result.status === "verified" ? "تم توثيق جواز السفر تلقائيًا" : "جواز سفر يحتاج مراجعة يدوية",
        lines: [
          ["الطالب", plan.studentName],
          ["النتيجة", result.reason],
          ["الجنسية", result.checks.nationality ?? "—"],
          ["ينتهي", result.checks.expiryDate ?? "—"],
          ["ملاحظة", result.checks.modelNotes || "—"],
        ],
        ctaUrl: `${SITE_URL}/admin/advisor`,
        ctaLabel: "افتح",
      }),
    });
  }

  await notifyStudent(id, result.status === "verified" ? "passport_verified" : result.status === "review" ? "passport_review" : "passport_rejected");

  return Response.json({
    status: result.status,
    reason: result.reason,
    nameOnPassport: result.checks.nameOnPassport,
    expiry: result.checks.expiryDate,
    validSixMonths: result.checks.validSixMonths,
  });
}
