import type { StudentProfile } from "./profile";

// Smart commission: a percentage of the student's FIRST TUITION PAYMENT
// (never the registration deposit), between 5% and 15%.
//
// The rate reflects how much work and risk Nino has taken off the
// school for this particular student. A verified, funded student who
// starts soon is worth more to a school than a maybe. The rate depends
// only on the student, never on which school it is, so recommendations
// stay neutral: no school can buy a better ranking.

export const COMMISSION_MIN = 5;
export const COMMISSION_MAX = 15;

export type CommissionLine = { label: string; labelAr: string; pct: number };

export function computeCommission(
  p: StudentProfile,
  score: number,
  school: { priceMinUsd: number },
): { pct: number; lines: CommissionLine[] } {
  const lines: CommissionLine[] = [{ label: "Base rate", labelAr: "النسبة الأساسية", pct: 6 }];
  const add = (label: string, labelAr: string, pct: number) => pct && lines.push({ label, labelAr, pct });

  // Readiness 0–100 → up to +4.
  add(`Readiness score ${score}/100`, `جاهزية الطالب ${score}/100`, Math.round((score / 100) * 4 * 2) / 2);
  add("Passport verified by Nino", "جواز السفر موثّق من نينو", p.passportVerified ? 1.5 : 0);
  add(
    "Funding confirmed",
    "مصدر التمويل مؤكد",
    p.funding === "self" || p.funding === "family" || p.funding === "sponsor" ? 1 : 0,
  );
  add(
    "Full commercial programme",
    "برنامج طيار تجاري كامل",
    p.licenceGoal === "CPL" || p.licenceGoal === "CPL_IR" || p.licenceGoal === "ATPL_INTEGRATED" ? 1 : 0,
  );
  add("Starts within 3 months", "يبدأ خلال 3 أشهر", p.startMonths !== undefined && p.startMonths <= 3 ? 1 : 0);
  if (p.budgetUsd && p.budgetUsd >= school.priceMinUsd) add("Budget covers this school", "الميزانية تغطي رسوم المدرسة", 0.5);
  if (p.budgetUsd && p.budgetUsd < school.priceMinUsd) add("Budget below school minimum", "الميزانية أقل من الحد الأدنى للمدرسة", -1.5);

  const raw = lines.reduce((s, l) => s + l.pct, 0);
  const pct = Math.min(COMMISSION_MAX, Math.max(COMMISSION_MIN, Math.round(raw * 2) / 2));
  return { pct, lines };
}
