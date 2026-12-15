import { randomUUID } from "crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { after } from "next/server";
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
const MAX_ATTEMPTS = 10; // per 24 hours

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  // Always answer in JSON, so the student sees a reason, never a blank failure.
  try {
    return await handle(req, ctx);
  } catch (err) {
    console.error("[passport] failed:", err);
    return Response.json({ error: "server", detail: String((err as Error)?.message ?? err).slice(0, 160) }, { status: 500 });
  }
}

function ageFrom(birth: string | null) {
  if (!birth) return undefined;
  const b = new Date(birth);
  if (Number.isNaN(b.getTime())) return undefined;
  const now = new Date();
  let a = now.getFullYear() - b.getFullYear();
  if (now.getMonth() < b.getMonth() || (now.getMonth() === b.getMonth() && now.getDate() < b.getDate())) a--;
  return a > 10 && a < 80 ? a : undefined;
}

async function handle(req: Request, { params }: { params: Promise<{ id: string }> }) {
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
    .where(and(eq(studentDocuments.planId, id), gt(studentDocuments.createdAt, new Date(Date.now() - 86_400_000).toISOString())));
  if (n >= MAX_ATTEMPTS) return Response.json({ error: "attempts" }, { status: 429 });

  const buf = Buffer.from(await file.arrayBuffer());
  let result;
  try {
    result = await verifyPassport(buf, type, plan.studentName);
  } catch (err) {
    console.error("[passport] verify failed:", err);
    const e = err as { status?: number; name?: string; error?: { error?: { message?: string } }; message?: string };
    const timeout = e.name === "APIConnectionTimeoutError" || /timed? ?out/i.test(e.message ?? "");
    const detail = e.error?.error?.message ?? e.message ?? "";
    return Response.json(
      { error: timeout ? "timeout" : "verify_failed", detail: `${e.status ? `E${e.status} ` : ""}${String(detail).slice(0, 160)}` },
      { status: 502 },
    );
  }

  // Keep the image privately for the team (visa help, manual review).
  let storagePath = "";
  const storage = storageAdmin();
  if (storage) {
    const path = `${id}/${Date.now()}.${type.split("/")[1]}`;
    const put = () => storage.storage.from(PASSPORT_BUCKET).upload(path, buf, { contentType: type, upsert: false });
    let { error } = await put();
    if (error && /bucket not found/i.test(error.message)) {
      // First upload ever: create the private bucket, then retry.
      await storage.storage.createBucket(PASSPORT_BUCKET, { public: false });
      ({ error } = await put());
    }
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
    const age = ageFrom(result.checks.data?.birthDate ?? result.checks.birthDate);
    const profile = { ...plan.profile, passportVerified: true, ...(legal ? { name: legal } : {}), ...(age ? { age } : {}) };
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

  const d = result.checks.data;
  after(async () => {
  await sendEmail({
      to: ADMIN_NOTIFICATION_EMAIL,
      subject: `${result.status === "verified" ? "✅ جواز موثّق" : result.status === "review" ? "🔎 جواز يحتاج مراجعة" : "✖ جواز مرفوض"}: ${plan.studentName}`,
      react: AdvisorAdminAlertEmail({
        title: result.status === "verified" ? "تم توثيق جواز السفر تلقائيًا" : result.status === "review" ? "جواز سفر يحتاج مراجعة يدوية" : `رُفض الجواز (${result.reason})`,
        lines: [
          ["الطالب", plan.studentName],
          ["النتيجة", result.reason],
          ["الاسم في الجواز", d?.fullName ?? "—"],
          ["الاسم بالعربي", d?.nameNative ?? "—"],
          ["رقم الجواز", d?.passportNumber ?? "—"],
          ["الجنسية", d?.nationality ?? result.checks.nationality ?? "—"],
          ["الجنس", d?.sex ?? "—"],
          ["تاريخ الميلاد", d?.birthDate ?? "—"],
          ["مكان الميلاد", d?.placeOfBirth ?? "—"],
          ["الرقم الوطني", d?.personalNumber ?? "—"],
          ["تاريخ الإصدار", d?.issueDate ?? "—"],
          ["ينتهي", d?.expiryDate ?? "—"],
          ["جهة الإصدار", d?.issuingAuthority ?? "—"],
          ["ملاحظة", result.checks.modelNotes || "—"],
        ],
        ctaUrl: `${SITE_URL}/admin/advisor`,
        ctaLabel: "افتح",
      }),
    }).catch((e) => console.error("[passport] admin email:", e));
    await notifyStudent(id, result.status === "verified" ? "passport_verified" : result.status === "review" ? "passport_review" : "passport_rejected").catch((e) =>
      console.error("[passport] notify:", e),
    );
  });

  return Response.json({
    status: result.status,
    reason: result.reason,
    nameOnPassport: result.checks.nameOnPassport,
    expiry: result.checks.expiryDate,
    validSixMonths: result.checks.validSixMonths,
    details: d
      ? { name: d.fullName, number: d.passportNumber, nationality: d.nationality, birthDate: d.birthDate, expiryDate: d.expiryDate }
      : null,
  });
}
