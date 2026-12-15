import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { COUNTRIES } from "@/lib/countries";

// The whole journey on one screen: how many people reach each step, and
// where they drop off. Students are counted by the plan they built in
// the period and followed through every later step (a cohort).

export const dynamic = "force-dynamic";

const PERIODS = [
  ["7", "7 أيام"],
  ["30", "30 يومًا"],
  ["90", "90 يومًا"],
  ["365", "سنة"],
] as const;

const since = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

async function rows<T>(q: ReturnType<typeof sql>) {
  return [...((await db.execute(q).catch(() => [])) as unknown as T[])];
}
async function one(q: ReturnType<typeof sql>) {
  const r = await rows<{ n: number }>(q);
  return Number(r[0]?.n ?? 0);
}

export default async function FunnelPage({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const { d } = await searchParams;
  const days = PERIODS.some(([k]) => k === d) ? Number(d) : 30;
  const from = since(days);

  const [visits, chats, plans, contact, uploaded, verified, signed, sent, accepted, enrolled, paid, revenue] = await Promise.all([
    one(sql`select count(*)::int n from visits where created_at >= ${from}`),
    one(sql`select count(*)::int n from advisor_sessions where created_at >= ${from} and message_count > 0`),
    one(sql`select count(*)::int n from pilot_plans where created_at >= ${from}`),
    one(sql`select count(*)::int n from pilot_plans where created_at >= ${from} and coalesce(profile->>'email','') <> ''`),
    one(sql`select count(distinct p.id)::int n from pilot_plans p join student_documents d on d.plan_id = p.id where p.created_at >= ${from}`),
    one(sql`select count(distinct p.id)::int n from pilot_plans p join student_documents d on d.plan_id = p.id and d.status = 'verified' where p.created_at >= ${from}`),
    one(sql`select count(*)::int n from pilot_plans where created_at >= ${from} and student_signed_at is not null`),
    one(sql`select count(distinct p.id)::int n from pilot_plans p join referrals r on r.plan_id = p.id where p.created_at >= ${from}`),
    one(sql`select count(distinct p.id)::int n from pilot_plans p join referrals r on r.plan_id = p.id and r.status in ('interested','enrolled','invoiced','paid') where p.created_at >= ${from}`),
    one(sql`select count(distinct p.id)::int n from pilot_plans p join referrals r on r.plan_id = p.id and r.status in ('enrolled','invoiced','paid') where p.created_at >= ${from}`),
    one(sql`select count(distinct p.id)::int n from pilot_plans p join invoices i on i.plan_id = p.id and i.status = 'paid' where p.created_at >= ${from}`),
    one(sql`select coalesce(sum(amount_usd),0)::int n from invoices where status = 'paid' and paid_at >= ${from}`),
  ]);

  const steps: [string, number, string][] = [
    ["زيارات الموقع", visits, "زوار فريدون (جلسة متصفح)"],
    ["محادثات مع نينو", chats, "بدأوا محادثة"],
    ["خطط طيار", plans, "حصلوا على خطة"],
    ["تواصل", contact, "أعطوا إيميلهم"],
    ["رفع الجواز", uploaded, ""],
    ["جواز موثّق", verified, ""],
    ["وقّع الاتفاقية", signed, ""],
    ["أُرسل للمدارس", sent, "بعد إقرار الجدية"],
    ["مدرسة قبلت", accepted, ""],
    ["سجّل", enrolled, ""],
    ["دفعت المدرسة", paid, `إيراد الفترة $${revenue.toLocaleString("en-US")}`],
  ];
  const top = Math.max(1, ...steps.map((s) => s[1]));
  // Biggest drop between consecutive steps (after there's real volume).
  let worst = -1;
  let worstRate = 1;
  steps.forEach(([, n], i) => {
    if (i === 0) return;
    const prev = steps[i - 1][1];
    if (prev >= 5 && n / prev < worstRate) {
      worstRate = n / prev;
      worst = i;
    }
  });

  const [sources, countries, landings] = await Promise.all([
    rows<{ k: string; n: number }>(sql`select coalesce(source,'direct') k, count(*)::int n from visits where created_at >= ${from} group by 1 order by 2 desc limit 8`),
    rows<{ k: string; n: number; enrolled: number }>(sql`
      select p.profile->>'country' k, count(*)::int n,
             count(*) filter (where exists (select 1 from referrals r where r.plan_id = p.id and r.status in ('enrolled','invoiced','paid')))::int enrolled
      from pilot_plans p where p.created_at >= ${from} and p.profile->>'country' is not null group by 1 order by 2 desc limit 8`),
    rows<{ k: string; n: number }>(sql`select coalesce(landing,'/') k, count(*)::int n from visits where created_at >= ${from} group by 1 order by 2 desc limit 8`),
  ]);
  const cname = (c: string) => COUNTRIES.find((x) => x.code === c)?.name ?? c;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl">مسار التحويل</h1>
        <nav className="flex gap-1 rounded-full bg-white p-1 text-sm">
          {PERIODS.map(([k, label]) => (
            <Link key={k} href={`/admin/funnel?d=${k}`} className={`rounded-full px-3 py-1.5 ${String(days) === k ? "bg-nino-ink text-white" : ""}`}>
              {label}
            </Link>
          ))}
        </nav>
      </div>
      <p className="mt-1 text-sm text-nino-ink/60">الطلاب الذين بنوا خطة في الفترة، ومتابعتهم عبر كل خطوة لاحقة.</p>

      <div className="mt-6 space-y-2 rounded-2xl bg-white p-5">
        {steps.map(([label, n, note], i) => {
          const prev = i ? steps[i - 1][1] : 0;
          const rate = i && prev ? Math.round((n / prev) * 100) : null;
          return (
            <div key={label} className={`rounded-xl px-3 py-2 ${i === worst ? "bg-red-50" : ""}`}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-medium">
                  {label}
                  {note && <span className="ms-2 text-xs font-normal text-nino-ink/45">{note}</span>}
                </span>
                <span className="flex items-baseline gap-3">
                  {rate !== null && <span className={`text-xs ${i === worst ? "font-bold text-red-600" : "text-nino-ink/50"}`}>{rate}%</span>}
                  <span className="font-display text-xl">{n.toLocaleString("en-US")}</span>
                </span>
              </div>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-nino-cream">
                <div className={`h-full rounded-full ${i >= 8 ? "bg-green-500" : "bg-nino-orange"}`} style={{ width: `${Math.max(n ? 1.5 : 0, (n / top) * 100)}%` }} />
              </div>
            </div>
          );
        })}
        {worst > 0 && (
          <p className="mt-2 rounded-xl bg-nino-ink px-4 py-3 text-sm text-white">
            أكبر تسرّب: من «{steps[worst - 1][0]}» إلى «{steps[worst][0]}» ({Math.round(worstRate * 100)}% فقط يكملون). ركّز هنا أولًا.
          </p>
        )}
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        {[
          ["مصادر الزيارات", sources.map((r) => [r.k, String(r.n)])],
          ["الجنسيات (خطط → تسجيل)", countries.map((r) => [cname(r.k), `${r.n} → ${r.enrolled}`])],
          ["صفحات الدخول", landings.map((r) => [r.k, String(r.n)])],
        ].map(([title, list]) => (
          <div key={title as string} className="rounded-2xl bg-white p-5">
            <h2 className="font-medium">{title as string}</h2>
            <ul className="mt-3 space-y-1.5 text-sm">
              {(list as string[][]).length === 0 && <li className="text-nino-ink/45">لا بيانات بعد.</li>}
              {(list as string[][]).map(([k, v]) => (
                <li key={k} className="flex justify-between gap-3">
                  <span dir="auto" className="truncate">{k}</span>
                  <span className="font-medium">{v}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
