import Link from "next/link";
import { desc, inArray, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { flightSchools, invoices, pilotPlans, referrals } from "@/db/schema";
import { REWARD_USD } from "@/lib/advisor/rewards";
import type { StudentProfile } from "@/lib/advisor/profile";
import { IssueInvoiceButton, MarkPaidButton, RewardPaidButton } from "@/components/admin/InvoiceButtons";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const isOverdue = (dueAt: string) => new Date(dueAt).getTime() < Date.now();

export default async function InvoicesPage() {
  const [all, schools, enrolledNoInvoice, invited] = await Promise.all([
    db.select().from(invoices).orderBy(desc(invoices.issuedAt)),
    db.select({ id: flightSchools.id, name: flightSchools.nameEn, nameAr: flightSchools.nameAr }).from(flightSchools),
    db.select().from(referrals).where(inArray(referrals.status, ["enrolled"])),
    db
      .select({ id: pilotPlans.id, name: pilotPlans.studentName, referredBy: pilotPlans.referredBy, status: pilotPlans.rewardStatus })
      .from(pilotPlans)
      .where(sql`${pilotPlans.referredBy} is not null`),
  ]);
  const inviterIds = [...new Set(invited.map((i) => i.referredBy!))];
  const inviters = inviterIds.length
    ? await db.select({ id: pilotPlans.id, name: pilotPlans.studentName, profile: pilotPlans.profile }).from(pilotPlans).where(inArray(pilotPlans.id, inviterIds))
    : [];
  const inviter = new Map(inviters.map((p) => [p.id, p]));
  const name = new Map(schools.map((s) => [s.id, s.name || s.nameAr]));
  const open = all.filter((i) => i.status === "sent");
  const overdue = open.filter((i) => isOverdue(i.dueAt));
  const paid = all.filter((i) => i.status === "paid");
  const sum = (xs: typeof all) => xs.reduce((a, i) => a + i.amountUsd, 0);

  return (
    <div>
      <h1 className="font-display text-3xl">الفواتير والعمولات</h1>
      <p className="mt-1 text-sm text-nino-ink/60">
        تُصدر الفاتورة تلقائيًا عند تحديد الإحالة «سجّل» مع قيمة أول قسط، وتُرسل للمدرسة مع PDF، وتذكير تلقائي قبل الاستحقاق وبعده.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["مستحقة", usd(sum(open)), `${open.length} فاتورة`],
          ["متأخرة", usd(sum(overdue)), `${overdue.length} فاتورة`],
          ["محصّلة", usd(sum(paid)), `${paid.length} فاتورة`],
          ["الإجمالي", usd(sum(all.filter((i) => i.status !== "void"))), `${all.length} فاتورة`],
        ].map(([k, v, sub]) => (
          <div key={k} className={`rounded-2xl p-4 ${k === "متأخرة" && overdue.length ? "bg-red-50" : "bg-white"}`}>
            <p className="text-xs text-nino-ink/55">{k}</p>
            <p className="mt-1 font-display text-2xl">{v}</p>
            <p className="text-xs text-nino-ink/45">{sub}</p>
          </div>
        ))}
      </div>

      {enrolledNoInvoice.length > 0 && (
        <section className="mt-8 rounded-2xl border border-amber-300 bg-amber-50 p-4">
          <h2 className="font-medium">سجّلوا بدون فاتورة</h2>
          <div className="mt-3 space-y-2 text-sm">
            {enrolledNoInvoice.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center gap-3">
                <span className="font-mono">{r.referenceCode}</span>
                <span>{name.get(r.schoolId)}</span>
                <span className="text-nino-ink/55">{r.firstTuitionUsd ? usd(r.firstTuitionUsd) : "بدون قيمة أول قسط"}</span>
                <span className="ms-auto">
                  {r.firstTuitionUsd ? <IssueInvoiceButton referralId={r.id} /> : <Link href="/admin/referrals" className="text-nino-orange">أدخل القسط</Link>}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="mt-8 overflow-x-auto rounded-2xl bg-white">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-nino-ink text-white">
            <tr>
              {["الرقم", "المدرسة", "الطالب", "القسط", "النسبة", "المبلغ", "الاستحقاق", "الحالة", ""].map((h) => (
                <th key={h} className="px-3 py-2.5 text-start font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-nino-line">
            {all.length === 0 && (
              <tr>
                <td colSpan={9} className="px-3 py-6 text-center text-nino-ink/50">
                  لا فواتير بعد.
                </td>
              </tr>
            )}
            {all.map((i) => {
              const late = i.status === "sent" && isOverdue(i.dueAt);
              return (
                <tr key={i.id}>
                  <td className="px-3 py-2.5 font-mono text-xs">
                    <a href={`/admin/invoices/${i.id}`} target="_blank" className="text-nino-orange">
                      {i.number}
                    </a>
                  </td>
                  <td className="px-3 py-2.5">{name.get(i.schoolId)}</td>
                  <td className="px-3 py-2.5">{i.studentName}</td>
                  <td className="px-3 py-2.5">{usd(i.firstTuitionUsd)}</td>
                  <td className="px-3 py-2.5">{i.commissionPct}%</td>
                  <td className="px-3 py-2.5 font-medium">{usd(i.amountUsd)}</td>
                  <td className={`px-3 py-2.5 ${late ? "text-red-600" : ""}`}>{i.dueAt.slice(0, 10)}</td>
                  <td className="px-3 py-2.5">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${i.status === "paid" ? "bg-green-50 text-green-700" : late ? "bg-red-50 text-red-700" : "bg-nino-cream"}`}>
                      {i.status === "paid" ? "مدفوعة" : late ? `متأخرة · ${i.remindersSent} تذكير` : "مرسلة"}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">{i.status === "sent" && <MarkPaidButton id={i.id} />}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <h2 className="mt-12 font-display text-2xl">مكافآت دعوة الأصدقاء (${REWARD_USD} لكل تسجيل)</h2>
      <div className="mt-4 divide-y divide-nino-line rounded-2xl bg-white text-sm">
        {invited.length === 0 && <p className="px-4 py-3 text-nino-ink/50">لا دعوات بعد.</p>}
        {invited.map((i) => {
          const who = inviter.get(i.referredBy!);
          const p = (who?.profile ?? {}) as StudentProfile;
          return (
            <div key={i.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <span>
                <strong>{who?.name ?? "—"}</strong> دعا <strong>{i.name || "—"}</strong>
              </span>
              <span dir="ltr" className="text-nino-ink/55">{p.whatsapp ?? p.email ?? ""}</span>
              <span
                className={`ms-auto rounded-full px-2 py-0.5 text-xs ${i.status === "payable" ? "bg-amber-50 text-amber-800" : i.status === "paid" ? "bg-green-50 text-green-700" : "bg-nino-cream"}`}
              >
                {i.status === "payable" ? `مستحقة $${REWARD_USD}` : i.status === "paid" ? "دُفعت" : "بانتظار التسجيل والدفع"}
              </span>
              {i.status === "payable" && <RewardPaidButton planId={i.id} />}
            </div>
          );
        })}
      </div>

      <p className="mt-3 text-xs text-nino-ink/50">بيانات الحساب البنكي في الفاتورة تأتي من متغير NINO_BANK_DETAILS في Vercel.</p>
    </div>
  );
}
