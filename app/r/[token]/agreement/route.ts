import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { flightSchools, referrals } from "@/db/schema";
import { agreementHash, recordFromReferral } from "@/lib/advisor/agreement";
import { renderAgreementPdf } from "@/lib/pdf/AgreementPdf";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9]{20,40}$/.test(token)) return new Response("Not found", { status: 404 });
  const [ref] = await db.select().from(referrals).where(eq(referrals.token, token)).limit(1);
  if (!ref) return new Response("Not found", { status: 404 });
  const [school] = await db.select().from(flightSchools).where(eq(flightSchools.id, ref.schoolId));
  const record = recordFromReferral(ref, school?.nameEn || school?.nameAr || "School");
  if (!record) return new Response("Not signed yet", { status: 404 });

  // Recompute the fingerprint: if the stored record was altered, it won't match.
  const hash = agreementHash(record);
  const intact = !ref.agreementHash || ref.agreementHash === hash;
  const pdf = await renderAgreementPdf(record, intact ? hash : `MISMATCH — stored ${ref.agreementHash}`, ref.signaturePng!);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="Nino-Referral-Agreement-${record.referenceCode}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
