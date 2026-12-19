import { db } from "@/db/client";
import { consultationBookings } from "@/db/schema";
import { desc } from "drizzle-orm";
import { ConsultationBookingsList } from "@/components/ConsultationBookingsList";
import { deleteSpamBookings } from "@/lib/admin-actions";
import { bookingSpamReason } from "@/lib/spam";

export default async function AdminConsultationsPage({ searchParams }: { searchParams: Promise<{ cleaned?: string }> }) {
  const sp = await searchParams;
  const rows = await db.select().from(consultationBookings).orderBy(desc(consultationBookings.createdAt));
  const today = new Date().toISOString().slice(0, 10);
  const spam = rows.filter((r) => r.status === "pending" && bookingSpamReason({ ...r, preferredDate: today })).length;
  return (
    <>
      {(spam > 0 || sp.cleaned) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-nino-line bg-white p-4 text-sm">
          <span>
            {sp.cleaned ? `تم حذف ${sp.cleaned} طلب مزعج. ` : ""}
            {spam > 0 ? `يوجد ${spam} طلب يبدو مزعجًا (روابط، أرقام أو بريد غير صالح، إعلانات).` : "لا توجد طلبات مزعجة الآن."}
          </span>
          {spam > 0 && (
            <form action={deleteSpamBookings}>
              <button className="rounded-full bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-700">حذف الطلبات المزعجة</button>
            </form>
          )}
        </div>
      )}
      <ConsultationBookingsList bookings={rows} />
    </>
  );
}
