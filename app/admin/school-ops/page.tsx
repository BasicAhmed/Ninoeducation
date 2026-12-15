import { desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { flightSchools, partnerRequests, schoolCampaigns, schoolEmails } from "@/db/schema";
import { SchoolInfoFinder } from "@/components/admin/SchoolInfoFinder";
import { CampaignComposer } from "@/components/admin/CampaignComposer";
import { OfferToggle } from "@/components/admin/OfferToggle";
import { CAMPAIGN_TEMPLATES, reachableSchools } from "@/lib/school-ops/outreach";
import { EMPTY_STATS, monthLabel, monthRange, previousMonth, statsBySchool } from "@/lib/school-ops/signals";
import type { SchoolFindings } from "@/lib/school-ops/enrich";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const KIND: Record<string, string> = { monthly_report: "تقرير شهري", info_request: "طلب تحديث", campaign: "حملة" };

export default async function SchoolOpsPage() {
  const now = new Date();
  const thisMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const { from, to } = monthRange(thisMonth);
  const [schools, reachable, stats, log, campaigns, requests] = await Promise.all([
    db.select().from(flightSchools).where(eq(flightSchools.status, "published")),
    reachableSchools(),
    statsBySchool(from, to),
    db.select().from(schoolEmails).orderBy(desc(schoolEmails.createdAt)).limit(40),
    db.select().from(schoolCampaigns).orderBy(desc(schoolCampaigns.createdAt)).limit(10),
    db.select().from(partnerRequests).orderBy(desc(partnerRequests.createdAt)).limit(20).catch(() => []),
  ]);
  const sorted = [...schools].sort((a, b) => (stats.get(b.slug)?.matched ?? 0) - (stats.get(a.slug)?.matched ?? 0));
  const stale = schools.filter((s) => now.getTime() - new Date(s.lastPricingUpdate).getTime() > 120 * 86_400_000).length;

  return (
    <div>
      <h1 className="font-display text-3xl">عمليات المدارس</h1>
      <p className="mt-1 text-sm text-nino-ink/60">
        {schools.length} مدرسة منشورة · {reachable.length} يمكن مراسلتها · {schools.filter((s) => !s.contactEmail).length} بدون إيميل · {stale} أسعارها أقدم من 4 أشهر
      </p>

      {requests.length > 0 && (
        <>
          <h2 className="mt-10 font-display text-2xl">طلبات انضمام المدارس</h2>
          <div className="mt-4 divide-y divide-nino-line rounded-2xl bg-white text-sm">
            {requests.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="font-medium">{r.schoolName}</span>
                <span>{r.contactName}{r.role ? ` · ${r.role}` : ""}</span>
                <a dir="ltr" href={`mailto:${r.email}`} className="text-nino-orange">{r.email}</a>
                {r.phone && <span dir="ltr">{r.phone}</span>}
                {r.city && <span className="text-nino-ink/55">{r.city}</span>}
                <span className="ms-auto text-xs text-nino-ink/45">{r.createdAt.slice(0, 10)}</span>
                {r.message && <p className="w-full text-xs text-nino-ink/60">{r.message}</p>}
              </div>
            ))}
          </div>
        </>
      )}

      <h2 className="mt-10 font-display text-2xl">طلب الطلاب على كل مدرسة ({monthLabel(thisMonth)})</h2>
      <div className="mt-4 overflow-x-auto rounded-2xl bg-white">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-nino-ink text-white">
            <tr>
              {["المدرسة", "مشاهدات", "مطابقات", "في الخطط", "موثّقون", "إحالات", "تسجيل", "عرض مصر", "لوحة المدرسة"].map((h) => (
                <th key={h} className="px-3 py-2.5 text-start font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-nino-line">
            {sorted.map((s) => {
              const st = stats.get(s.slug) ?? EMPTY_STATS;
              return (
                <tr key={s.id}>
                  <td className="px-3 py-2.5 font-medium">{s.nameEn || s.nameAr}</td>
                  <td className="px-3 py-2.5">{st.profileViews}</td>
                  <td className="px-3 py-2.5">{st.matched}</td>
                  <td className="px-3 py-2.5">{st.inPlans}</td>
                  <td className="px-3 py-2.5">{st.verifiedInterested}</td>
                  <td className="px-3 py-2.5">{st.referrals}</td>
                  <td className="px-3 py-2.5">{st.enrolled}</td>
                  <td className="px-3 py-2.5">
                    <OfferToggle slug={s.slug} on={s.offerEligible} />
                  </td>
                  <td className="px-3 py-2.5">
                    {s.portalToken ? (
                      <a href={`/s/${s.portalToken}`} target="_blank" className="text-nino-orange">
                        فتح
                      </a>
                    ) : (
                      <span className="text-nino-ink/40">بعد أول إيميل</span>
                    )}
                    {s.emailOptOut && <span className="ms-2 text-xs text-nino-ink/45">🔕</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 className="mt-12 font-display text-2xl">جلب بيانات المدارس بالذكاء الاصطناعي</h2>
      <div className="mt-4">
        <SchoolInfoFinder
          schools={schools.map((s) => ({
            slug: s.slug,
            name: s.nameEn || s.nameAr,
            email: s.contactEmail,
            priceMin: s.priceMinUsd,
            priceMax: s.priceMaxUsd,
            findings: (s.aiFindings as SchoolFindings | null) ?? null,
          }))}
        />
      </div>

      <h2 className="mt-12 font-display text-2xl">التقارير والحملات</h2>
      <div className="mt-4">
        <CampaignComposer
          templates={Object.entries(CAMPAIGN_TEMPLATES).map(([key, t]) => ({ key, label: t.label, subject: t.subject, body: t.body }))}
          recipients={reachable.length}
          reportMonth={monthLabel(previousMonth(now))}
        />
      </div>

      {campaigns.length > 0 && (
        <>
          <h2 className="mt-12 font-display text-2xl">الحملات السابقة</h2>
          <div className="mt-4 divide-y divide-nino-line rounded-2xl bg-white text-sm">
            {campaigns.map((c) => (
              <div key={c.id} className="flex flex-wrap justify-between gap-2 px-4 py-3">
                <span dir="ltr">{c.subject}</span>
                <span className="text-nino-ink/55">
                  {c.sentCount} مدرسة · {c.createdAt.slice(0, 10)}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      <h2 className="mt-12 font-display text-2xl">سجل الإيميلات للمدارس</h2>
      <div className="mt-4 divide-y divide-nino-line rounded-2xl bg-white text-sm">
        {log.length === 0 && <p className="px-4 py-3 text-nino-ink/55">لا شيء بعد.</p>}
        {log.map((l) => (
          <div key={l.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
            <span className="rounded-full bg-nino-cream px-2 py-0.5 text-xs">{KIND[l.kind] ?? l.kind}</span>
            <span className="font-medium">{l.schoolSlug}</span>
            <span dir="ltr" className="text-nino-ink/55">
              {l.toEmail}
            </span>
            <span className={`ms-auto text-xs ${l.status === "sent" ? "text-green-700" : "text-red-600"}`}>{l.status}</span>
            <span className="text-xs text-nino-ink/45">{l.createdAt.slice(0, 16).replace("T", " ")}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
