import { getPlan } from "@/lib/advisor/plans";
import { renderPlanPdf } from "@/lib/pdf/PilotPlanPdf";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const plan = await getPlan(id);
  if (!plan) return new Response("Not found", { status: 404 });
  const pdf = await renderPlanPdf(plan);
  const name = `Nino-Pilot-Plan-${plan.studentName.replace(/[^\p{L}\p{N}]+/gu, "-")}.pdf`;
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
