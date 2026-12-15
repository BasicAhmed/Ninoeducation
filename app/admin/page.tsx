import Link from "next/link";
import { db } from "@/db/client";
import { flightSchools, accommodations, applications, advisorSessions, studentDocuments, referrals, partnerRequests, invoices, pilotPlans, planFiles } from "@/db/schema";
import { and, desc, eq, inArray, lt, sql } from "drizzle-orm";
import { Plane, Home, ClipboardList, TrendingUp } from "lucide-react";

const STATUS_LABELS: Record<string, string> = {
  new: "جديد",
  contacted: "تم التواصل",
  documents_required: "مستندات مطلوبة",
  submitted_to_school: "أُرسل للمدرسة",
  accepted: "مقبول",
  rejected: "مرفوض",
  enrolled: "مسجَّل",
};

const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

export default async function AdminOverviewPage() {
  const [allSchools, allAcc, allApps] = await Promise.all([
    db.select().from(flightSchools),
    db.select().from(accommodations),
    db.select().from(applications).orderBy(desc(applications.createdAt)),
  ]);

  // Today's to-do: every number here is something waiting on the team.
  const n = sql<number>`count(*)::int`;
  const c = async (q: Promise<{ n: number }[]>) => Number((await q.catch(() => [{ n: 0 }]))[0]?.n ?? 0);
  const threeDays = daysAgo(3);
  const [reviews, accepted, needsInfo, unanswered, hotNoPlan, noEmail, partners, overdue, rewards, newFiles] = await Promise.all([
    c(db.select({ n }).from(studentDocuments).where(eq(studentDocuments.status, "review"))),
    c(db.select({ n }).from(referrals).where(eq(referrals.status, "interested"))),
    c(db.select({ n }).from(referrals).where(eq(referrals.status, "needs_info"))),
    c(db.select({ n }).from(referrals).where(and(inArray(referrals.status, ["sent", "viewed", "pending_email"]), lt(referrals.sentAt, threeDays)))),
    c(db.select({ n }).from(advisorSessions).where(and(eq(advisorSessions.tier, "hot"), sql`${advisorSessions.planId} is null`))),
    c(db.select({ n }).from(flightSchools).where(and(eq(flightSchools.status, "published"), sql`${flightSchools.contactEmail} is null`))),
    c(db.select({ n }).from(partnerRequests).where(eq(partnerRequests.status, "new"))),
    c(db.select({ n }).from(invoices).where(and(eq(invoices.status, "sent"), lt(invoices.dueAt, daysAgo(0))))),
    c(db.select({ n }).from(pilotPlans).where(eq(pilotPlans.rewardStatus, "payable"))),
    c(db.select({ n }).from(planFiles).where(eq(planFiles.status, "received"))),
  ]);
  const todo = [
    { n: accepted, label: "مدارس قبلت طلابًا — رتّب التسجيل والدفع", href: "/admin/referrals" },
    { n: needsInfo, label: "مدارس تحتاج معلومات", href: "/admin/referrals" },
    { n: reviews, label: "جوازات تنتظر مراجعتك", href: "/admin/advisor?tier=now" },
    { n: hotNoPlan, label: "طلاب ساخنون بدون خطة", href: "/admin/advisor?tier=hot" },
    { n: unanswered, label: "إحالات بلا رد منذ 3 أيام", href: "/admin/referrals" },
    { n: noEmail, label: "مدارس بدون إيميل — اجلبها بالذكاء الاصطناعي", href: "/admin/school-ops" },
    { n: partners, label: "طلبات انضمام مدارس", href: "/admin/school-ops" },
    { n: overdue, label: "فواتير متأخرة", href: "/admin/invoices" },
    { n: rewards, label: "مكافآت دعوات مستحقة للدفع", href: "/admin/invoices" },
    { n: newFiles, label: "مستندات بعد القبول تنتظر مراجعتك", href: "/admin/advisor?tier=now" },
  ].filter((x) => x.n > 0);

  const newApps = allApps.filter((a) => a.status === "new").length;
  const enrolled = allApps.filter((a) => a.status === "enrolled").length;
  const recentApps = allApps.slice(0, 6);

  const cards = [
    {
      label: "مدارس الطيران",
      value: allSchools.length,
      sub: `${allSchools.filter((s) => s.status === "published").length} منشورة`,
      href: "/admin/schools",
      icon: Plane,
    },
    {
      label: "خيارات السكن",
      value: allAcc.length,
      sub: `${allAcc.filter((a) => a.status === "published").length} منشورة`,
      href: "/admin/accommodation",
      icon: Home,
    },
    {
      label: "إجمالي الطلبات",
      value: allApps.length,
      sub: `${newApps} جديدة`,
      href: "/admin/applications",
      icon: ClipboardList,
    },
    {
      label: "طلاب مسجَّلون",
      value: enrolled,
      sub: "تم تسجيلهم فعليًا",
      href: "/admin/applications",
      icon: TrendingUp,
    },
  ];

  return (
    <div>
      <h1 className="font-display text-3xl">نظرة عامة</h1>

      <section className="mt-6 rounded-2xl bg-nino-ink p-5 text-white">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl">مهام اليوم</h2>
          <Link href="/admin/advisor?tier=now" className="text-sm text-nino-orange">
            ⚡ الطلاب: افعلها الآن ←
          </Link>
        </div>
        {todo.length === 0 ? (
          <p className="mt-3 text-sm text-white/60">لا شيء عاجل. كل شيء يعمل تلقائيًا ✓</p>
        ) : (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {todo.map((t) => (
              <li key={t.label}>
                <Link href={t.href} className="flex items-center gap-3 rounded-xl bg-white/5 px-4 py-3 text-sm hover:bg-white/10">
                  <span className="font-display text-2xl text-nino-orange">{t.n}</span>
                  {t.label}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              href={c.href}
              className="rounded-2xl border border-nino-line bg-nino-white p-6 transition hover:-translate-y-0.5 hover:border-nino-orange hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-nino-orange/10 text-nino-orange">
                  <Icon size={17} />
                </div>
                <div className="font-display text-3xl text-nino-ink">{c.value}</div>
              </div>
              <div className="mt-3 text-sm font-medium text-nino-ink">{c.label}</div>
              <div className="mt-0.5 text-xs text-nino-ink/50">{c.sub}</div>
            </Link>
          );
        })}
      </div>

      <div className="mt-10 flex items-center justify-between">
        <h2 className="font-display text-xl">أحدث الطلبات</h2>
        <Link href="/admin/applications" className="text-sm text-nino-orange hover:underline">
          عرض الكل ←
        </Link>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-nino-line bg-nino-white">
        {recentApps.length === 0 ? (
          <p className="p-8 text-center text-sm text-nino-ink/50">لا توجد طلبات بعد.</p>
        ) : (
          <table className="w-full text-sm">
            <tbody className="[&>tr]:border-t [&>tr]:border-nino-line [&>tr:first-child]:border-t-0">
              {recentApps.map((a) => (
                <tr key={a.id}>
                  <td className="p-4 font-medium">{a.fullName}</td>
                  <td className="p-4 text-nino-ink/60">{a.nationality}</td>
                  <td className="p-4">
                    <span className="rounded-full bg-nino-cream px-2.5 py-1 text-xs">
                      {STATUS_LABELS[a.status] ?? a.status}
                    </span>
                  </td>
                  <td dir="ltr" className="p-4 text-end text-xs text-nino-ink/40">
                    {new Date(a.createdAt).toLocaleDateString("ar-EG")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        <Link
          href="/admin/schools"
          className="rounded-2xl border border-dashed border-nino-line p-5 text-center text-sm hover:border-nino-orange hover:text-nino-orange"
        >
          + إضافة مدرسة جديدة
        </Link>
        <Link
          href="/admin/accommodation"
          className="rounded-2xl border border-dashed border-nino-line p-5 text-center text-sm hover:border-nino-orange hover:text-nino-orange"
        >
          + إضافة خيار سكن
        </Link>
        <Link
          href="/admin/social"
          className="rounded-2xl border border-dashed border-nino-line p-5 text-center text-sm hover:border-nino-orange hover:text-nino-orange"
        >
          + إضافة منشور إنستقرام
        </Link>
      </div>
    </div>
  );
}
