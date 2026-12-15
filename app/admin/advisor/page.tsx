import Link from "next/link";
import { desc, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { advisorSessions, studentDocuments } from "@/db/schema";
import type Anthropic from "@anthropic-ai/sdk";
import type { StudentProfile } from "@/lib/advisor/profile";
import type { PassportChecks } from "@/lib/advisor/passport";
import { COUNTRIES } from "@/lib/countries";
import { PassportAdminButtons } from "@/components/advisor/PassportAdminButtons";

export const dynamic = "force-dynamic";

const TIER = { hot: "🔥 ساخن", warm: "🟠 دافئ", cold: "⚪ بارد" } as Record<string, string>;
const TIER_STYLE = { hot: "bg-nino-orange text-white", warm: "bg-amber-100 text-amber-800", cold: "bg-nino-cream text-nino-ink/60" } as Record<string, string>;

function transcript(messages: Anthropic.MessageParam[]) {
  const out: { role: string; text: string }[] = [];
  for (const m of messages) {
    if (typeof m.content === "string") out.push({ role: m.role, text: m.content });
    else
      for (const b of m.content)
        if (b.type === "text" && b.text.trim()) out.push({ role: m.role, text: b.text });
        else if (b.type === "tool_use") out.push({ role: "tool", text: `⚙️ ${b.name}` });
  }
  return out;
}

export default async function AdminAdvisorPage({ searchParams }: { searchParams: Promise<{ tier?: string }> }) {
  const { tier } = await searchParams;
  let sessions: (typeof advisorSessions.$inferSelect)[] = [];
  try {
    sessions = await db.select().from(advisorSessions).orderBy(desc(advisorSessions.updatedAt)).limit(200);
  } catch {
    return <p className="text-sm text-red-600">جدول المستشار الذكي غير موجود بعد. شغّل كود SQL في Supabase.</p>;
  }
  const shown = sessions.filter((s) => s.messageCount > 0 && (!tier || s.tier === tier));
  const planIds = shown.map((s) => s.planId).filter((x): x is string => Boolean(x));
  const docs = planIds.length ? await db.select().from(studentDocuments).where(inArray(studentDocuments.planId, planIds)) : [];

  const counts = { all: sessions.filter((s) => s.messageCount > 0).length, hot: 0, warm: 0, cold: 0 } as Record<string, number>;
  sessions.forEach((s) => s.messageCount > 0 && (counts[s.tier] = (counts[s.tier] ?? 0) + 1));

  return (
    <div>
      <h1 className="font-display text-3xl">المستشار الذكي</h1>
      <p className="mt-1 text-sm text-nino-ink/60">كل محادثة مع درجة جاهزية الطالب. ابدأ بالساخن.</p>

      <div className="mt-6 flex flex-wrap gap-2 text-sm">
        {[
          ["", `الكل (${counts.all})`],
          ["hot", `🔥 ساخن (${counts.hot ?? 0})`],
          ["warm", `🟠 دافئ (${counts.warm ?? 0})`],
          ["cold", `⚪ بارد (${counts.cold ?? 0})`],
        ].map(([k, label]) => (
          <Link key={k} href={k ? `/admin/advisor?tier=${k}` : "/admin/advisor"} className={`rounded-full px-4 py-1.5 ${(tier ?? "") === k ? "bg-nino-ink text-white" : "bg-white"}`}>
            {label}
          </Link>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {shown.length === 0 && <p className="text-sm text-nino-ink/60">لا توجد محادثات بعد.</p>}
        {shown.map((s) => {
          const p = s.profile as StudentProfile;
          const country = COUNTRIES.find((c) => c.code === p.country)?.name ?? p.country;
          const doc = docs.filter((d) => d.planId === s.planId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
          const checks = doc?.checks as PassportChecks | undefined;
          return (
            <article key={s.id} className="rounded-2xl bg-white p-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${TIER_STYLE[s.tier]}`}>{TIER[s.tier]}</span>
                <span className="font-display text-2xl">{s.score}</span>
                <span className="font-semibold">{p.name ?? "زائر بدون اسم"}</span>
                <span className="text-sm text-nino-ink/60">
                  {[country, p.age && `${p.age} سنة`, p.licenceGoal, p.budgetUsd && `$${p.budgetUsd.toLocaleString("en-US")}`, p.funding, p.startMonths !== undefined && `يبدأ خلال ${p.startMonths} شهر`]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                <span className="ms-auto text-xs text-nino-ink/45">{new Date(s.updatedAt).toLocaleString("ar-EG")}</span>
              </div>

              <div className="mt-3 flex flex-wrap gap-2 text-sm">
                {p.whatsapp && (
                  <a href={`https://wa.me/${p.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#25D366] px-3 py-1 text-white">
                    واتساب {p.whatsapp}
                  </a>
                )}
                {p.email && <a href={`mailto:${p.email}`} className="rounded-full bg-nino-cream px-3 py-1">{p.email}</a>}
                {s.planId && (
                  <a href={`/plan/${s.planId}`} target="_blank" className="rounded-full bg-nino-ink px-3 py-1 text-white">
                    خطة الطيار
                  </a>
                )}
                {s.applicationId && (
                  <Link href={`/admin/applications?q=${encodeURIComponent(p.email ?? p.name ?? "")}`} className="rounded-full bg-nino-cream px-3 py-1">
                    الطلب
                  </Link>
                )}
                <span className="rounded-full bg-nino-cream px-3 py-1">
                  {s.messageCount} رسالة · من {s.sourcePage || "—"}
                </span>
              </div>

              {doc && (
                <div className="mt-3 rounded-xl bg-nino-cream p-3 text-sm">
                  <span className="font-medium">
                    الجواز: {doc.status === "verified" ? "✅ موثّق" : doc.status === "review" ? "🔎 يحتاج مراجعة" : "✖ مرفوض"}
                  </span>
                  {checks && (
                    <span className="text-nino-ink/60">
                      {" "}
                      · {checks.surname} {checks.givenNames} · {checks.nationality} · ينتهي {checks.expiryDate ?? "—"} · MRZ{" "}
                      {checks.mrzChecksums ? (Object.values(checks.mrzChecksums).every(Boolean) ? "سليم" : "أرقام تحقق خاطئة") : "غير مقروء"}
                      {checks.modelNotes ? ` · ${checks.modelNotes}` : ""}
                    </span>
                  )}
                  {checks?.data && (
                    <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-3">
                      {(
                        [
                          ["الاسم", checks.data.fullName],
                          ["بالعربي", checks.data.nameNative],
                          ["رقم الجواز", checks.data.passportNumber],
                          ["الجنسية", checks.data.nationality],
                          ["الجنس", checks.data.sex],
                          ["الميلاد", checks.data.birthDate],
                          ["مكان الميلاد", checks.data.placeOfBirth],
                          ["الرقم الوطني", checks.data.personalNumber],
                          ["الإصدار", checks.data.issueDate],
                          ["الانتهاء", checks.data.expiryDate],
                          ["جهة الإصدار", checks.data.issuingAuthority],
                          ["دولة الإصدار", checks.data.issuingCountry],
                        ] as [string, string | null][]
                      )
                        .filter(([, v]) => v)
                        .map(([k, v]) => (
                          <div key={k}>
                            <dt className="text-nino-ink/50">{k}</dt>
                            <dd dir="auto" className="font-medium">{v}</dd>
                          </div>
                        ))}
                    </dl>
                  )}
                  <PassportAdminButtons docId={doc.id} canApprove={doc.status === "review"} hasImage={Boolean(doc.storagePath)} />
                </div>
              )}

              {p.notes && <p className="mt-3 text-sm text-nino-ink/70">ملاحظات: {p.notes}</p>}

              <details className="mt-3">
                <summary className="cursor-pointer text-sm text-nino-orange">المحادثة كاملة</summary>
                <div className="mt-3 max-h-96 space-y-2 overflow-y-auto text-sm">
                  {transcript(s.messages as Anthropic.MessageParam[]).map((m, i) => (
                    <p
                      key={i}
                      className={`whitespace-pre-wrap rounded-xl px-3 py-2 ${m.role === "user" ? "bg-nino-orange/10" : m.role === "tool" ? "text-xs text-nino-ink/45" : "bg-nino-cream"}`}
                    >
                      {m.text}
                    </p>
                  ))}
                </div>
              </details>
            </article>
          );
        })}
      </div>
    </div>
  );
}
