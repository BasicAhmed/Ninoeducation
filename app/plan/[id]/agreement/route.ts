import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { applications, pilotPlans } from "@/db/schema";
import { agreementHash, studentRecord } from "@/lib/advisor/agreement";
import { renderStudentAgreementPdf } from "@/lib/pdf/AgreementPdf";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[A-Za-z0-9]{16,40}$/.test(id)) return new Response("Not found", { status: 404 });
  const [plan] = await db.select().from(pilotPlans).where(eq(pilotPlans.id, id)).limit(1);
  if (!plan) return new Response("Not found", { status: 404 });
  const [app] = plan.applicationId ? await db.select().from(applications).where(eq(applications.id, plan.applicationId)) : [];
  const record = studentRecord(plan, app?.referenceCode ?? "");
  if (!record) return new Response("Not signed yet", { status: 404 });
  const hash = agreementHash(record);
  const intact = !plan.studentAgreementHash || plan.studentAgreementHash === hash;
  const pdf = await renderStudentAgreementPdf(record, intact ? hash : `MISMATCH — stored ${plan.studentAgreementHash}`, plan.studentSignaturePng!);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="Nino-Student-Agreement-${record.referenceCode}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
