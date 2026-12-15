import { randomUUID } from "crypto";
import { and, eq, inArray } from "drizzle-orm";
import { after } from "next/server";
import { db } from "@/db/client";
import { planFiles, referrals } from "@/db/schema";
import { getPlan } from "@/lib/advisor/plans";
import { storageAdmin } from "@/lib/advisor/passport";
import { ACCEPTED, FILES_BUCKET, FILE_KINDS } from "@/lib/advisor/after";
import { sendEmail } from "@/lib/email";
import { ADMIN_NOTIFICATION_EMAIL, SITE_URL } from "@/lib/constants";
import { AdvisorAdminAlertEmail } from "@/emails/AdvisorAdminAlert";

export const runtime = "nodejs";
export const maxDuration = 30;

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };

/** Upload a post-acceptance document (offer letter, proof of funds, …). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const plan = await getPlan(id);
    if (!plan) return Response.json({ error: "not_found" }, { status: 404 });
    const accepted = await db
      .select({ id: referrals.id })
      .from(referrals)
      .where(and(eq(referrals.planId, id), inArray(referrals.status, ACCEPTED)))
      .limit(1);
    if (!accepted.length) return Response.json({ error: "not_accepted" }, { status: 403 });

    const form = await req.formData().catch(() => null);
    const kind = String(form?.get("kind") ?? "");
    const file = form?.get("file");
    if (!FILE_KINDS.some((k) => k.key === kind)) return Response.json({ error: "kind" }, { status: 400 });
    if (!(file instanceof File)) return Response.json({ error: "no_file" }, { status: 400 });
    const ext = TYPES[file.type];
    if (!ext) return Response.json({ error: "type" }, { status: 400 });
    if (file.size > 4.5 * 1024 * 1024) return Response.json({ error: "size" }, { status: 400 });

    const existing = await db.select({ id: planFiles.id }).from(planFiles).where(eq(planFiles.planId, id));
    if (existing.length >= 40) return Response.json({ error: "limit" }, { status: 429 });

    const storage = storageAdmin();
    if (!storage) return Response.json({ error: "storage" }, { status: 503 });
    const path = `${id}/${kind}-${Date.now()}.${ext}`;
    const buf = Buffer.from(await file.arrayBuffer());
    const put = () => storage.storage.from(FILES_BUCKET).upload(path, buf, { contentType: file.type, upsert: false });
    let { error } = await put();
    if (error && /bucket not found/i.test(error.message)) {
      await storage.storage.createBucket(FILES_BUCKET, { public: false });
      ({ error } = await put());
    }
    if (error) return Response.json({ error: "storage", detail: error.message.slice(0, 120) }, { status: 502 });

    await db.insert(planFiles).values({
      id: randomUUID(),
      planId: id,
      kind,
      storagePath: path,
      fileName: (file.name || `${kind}.${ext}`).slice(0, 120),
      createdAt: new Date().toISOString(),
    });
    const label = FILE_KINDS.find((k) => k.key === kind)!.ar;
    after(() =>
      sendEmail({
        to: ADMIN_NOTIFICATION_EMAIL,
        subject: `📎 ${plan.studentName}: ${label}`,
        react: AdvisorAdminAlertEmail({
          title: `مستند جديد بعد القبول: ${label}`,
          lines: [["الطالب", plan.studentName], ["المستند", label]],
          ctaUrl: `${SITE_URL}/admin/advisor`,
          ctaLabel: "راجع المستندات",
        }),
      }).catch(() => {}),
    );
    return Response.json({ ok: true });
  } catch (err) {
    return Response.json({ error: "server", detail: String((err as Error)?.message ?? err).slice(0, 160) }, { status: 500 });
  }
}
