import { isAdmin } from "@/lib/admin-auth";
import { invoicePdf } from "@/lib/advisor/invoices";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  const r = await invoicePdf(id);
  if (!r) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(r.pdf), {
    headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="${r.number}.pdf"` },
  });
}
