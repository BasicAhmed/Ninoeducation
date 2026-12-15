import { desc } from "drizzle-orm";
import { db } from "@/db/client";
import { applications, flightSchools, referrals } from "@/db/schema";
import { saveSchoolContactEmail, updateReferralAction } from "@/lib/advisor/actions";
import type { CommissionLine } from "@/lib/advisor/commission";
import { SITE_URL } from "@/lib/constants";
import { SchoolInfoFinder } from "@/components/admin/SchoolInfoFinder";
import type { SchoolFindings } from "@/lib/school-ops/enrich";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const STATUS: Record<string, string> = {
  sent: "أُرسلت",
  pending_email: "بدون إيميل مدرسة",
  viewed: "شاهدتها المدرسة",
  interested: "وقّعت الاتفاقية ✓",
  needs_info: "تحتاج معلومات",
  declined: "اعتذرت",
  enrolled: "سجّل الطالب",
  paid: "دفع أول قسط",
  invoiced: "تم إصدار الفاتورة",
};

export default async function AdminReferralsPage() {
  let refs: (typeof referrals.$inferSelect)[] = [];
  try {
    refs = await db.select().from(referrals).orderBy(desc(referrals.createdAt)).limit(300);
  } catch {
    return <p className="text-sm text-red-600">جدول الإحالات غير موجود بعد. شغّل كود SQL في Supabase.</p>;
  }
  const [schools, apps] = await Promise.all([
    db.select().from(flightSchools),
    db.select({ id: applications.id, fullName: applications.fullName }).from(applications),
  ]);

  const expected = refs
    .filter((r) => !["declined"].includes(r.status))
    .reduce((s, r) => s + (r.commissionUsd ?? 0), 0);
  const earned = refs.filter((r) => ["paid", "invoiced"].includes(r.status)).reduce((s, r) => s + (r.commissionUsd ?? 0), 0);
  const avgPct = refs.length ? (refs.reduce((s, r) => s + r.commissionPct, 0) / refs.length).toFixed(1) : "—";

  return (
    <div>
      <h1 className="font-display text-3xl">الإحالات والعمولات</h1>
      <p className="mt-1 text-sm text-nino-ink/60">كل ملف أُرسل لمدرسة، وحالة الرد، والعمولة المستحقة.</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-4">
        {[
          ["إحالات", String(refs.length)],
          ["مدارس قبلت الشروط", String(refs.filter((r) => r.termsAcceptedAt).length)],
          ["متوسط النسبة", `${avgPct}%`],
          ["عمولات مدفوعة / متوقعة", `$${earned.toLocaleString("en-US")} / $${expected.toLocaleString("en-US")}`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-white p-4">
            <p className="text-xs text-nino-ink/55">{k}</p>
            <p className="mt-1 font-display text-xl">{v}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 space-y-3">
        {refs.length === 0 && <p className="text-sm text-nino-ink/60">لا توجد إحالات بعد.</p>}
        {refs.map((r) => {
          const school = schools.find((s) => s.id === r.schoolId);
          const app = apps.find((a) => a.id === r.applicationId);
          const lines = (r.commissionBreakdown as CommissionLine[]) ?? [];
          return (
            <article key={r.id} className="rounded-2xl bg-white p-5 text-sm">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-semibold">{app?.fullName ?? "—"}</span>
                <span className="text-nino-ink/50">←</span>
                <span className="font-semibold">{school?.nameAr ?? "—"}</span>
                <span className="rounded-full bg-nino-cream px-3 py-1 text-xs">{STATUS[r.status] ?? r.status}</span>
                <span className="font-mono text-xs text-nino-ink/50">{r.referenceCode}</span>
                <span className="ms-auto font-display text-xl text-nino-orange">{r.commissionPct}%</span>
              </div>

              <p className="mt-2 text-xs text-nino-ink/55">
                {lines.map((l) => `${l.labelAr} ${l.pct > 0 ? "+" : ""}${l.pct}`).join(" · ")}
              </p>
              {r.termsAcceptedAt && (
                <p className="mt-1 text-xs text-green-700">
                  ✍️ وقّع الاتفاقية: {r.termsAcceptedBy}
                  {r.signerRole ? ` (${r.signerRole})` : ""} · {new Date(r.termsAcceptedAt).toLocaleString("ar-EG")} · IP {r.termsAcceptedIp ?? "—"}
                  {r.signaturePng && (
                    <a href={`/r/${r.token}/agreement`} target="_blank" className="ms-2 font-medium underline">
                      الاتفاقية الموقّعة PDF
                    </a>
                  )}
                </p>
              )}
              {r.schoolNote && <p className="mt-1 text-xs">ملاحظة المدرسة: {r.schoolNote}</p>}

              <form action={updateReferralAction} className="mt-3 flex flex-wrap items-end gap-2">
                <input type="hidden" name="id" value={r.id} />
                <label className="text-xs">
                  الحالة
                  <select name="status" defaultValue={r.status} className="mt-1 block rounded-lg border border-nino-line px-2 py-1.5">
                    {Object.entries(STATUS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs">
                  أول قسط رسوم ($)
                  <input name="firstTuitionUsd" type="number" min={0} defaultValue={r.firstTuitionUsd ?? ""} className="mt-1 block w-32 rounded-lg border border-nino-line px-2 py-1.5" />
                </label>
                <button className="rounded-full bg-nino-ink px-4 py-1.5 text-white">حفظ</button>
                {r.commissionUsd ? <span className="ms-2 font-semibold">العمولة: ${r.commissionUsd.toLocaleString("en-US")}</span> : null}
                <a href={`${SITE_URL}/r/${r.token}`} target="_blank" className="ms-auto text-xs text-nino-orange underline">
                  صفحة المدرسة
                </a>
              </form>
            </article>
          );
        })}
      </div>

      <h2 className="mt-12 font-display text-2xl">إيميلات القبول للمدارس</h2>
      <p className="mt-1 text-sm text-nino-ink/60">الإحالات تُرسل تلقائيًا لهذا الإيميل. الإحالات المنتظرة تُرسل فور إضافة إيميل المدرسة.</p>
      <div className="mt-4">
        <SchoolInfoFinder
          schools={schools
            .filter((s) => s.status === "published")
            .map((s) => ({ slug: s.slug, name: s.nameEn || s.nameAr, email: s.contactEmail, priceMin: s.priceMinUsd, priceMax: s.priceMaxUsd, findings: (s.aiFindings as SchoolFindings | null) ?? null }))}
        />
      </div>
      <h3 className="mt-6 font-medium">إدخال يدوي</h3>
      <div className="mt-4 space-y-2">
        {schools.map((s) => (
          <form key={s.id} action={saveSchoolContactEmail} className="flex flex-wrap items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm">
            <input type="hidden" name="id" value={s.id} />
            <span className="w-48 font-medium">{s.nameAr}</span>
            <input
              name="contactEmail"
              type="email"
              defaultValue={s.contactEmail ?? ""}
              placeholder="admissions@school.co.za"
              dir="ltr"
              className="flex-1 rounded-lg border border-nino-line px-3 py-1.5"
            />
            <button className="rounded-full bg-nino-ink px-4 py-1.5 text-white">حفظ</button>
          </form>
        ))}
      </div>
    </div>
  );
}
