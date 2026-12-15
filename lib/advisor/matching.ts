import { getPublishedSchools } from "@/lib/schools";
import { CITIES } from "@/lib/landing-data";
import type { StudentProfile } from "./profile";

// Ranks real schools from the database for a student. Commission plays
// no part in this ranking.

export type SchoolMatch = {
  slug: string;
  name: string;
  nameAr: string;
  city: string;
  province: string;
  airport: string;
  priceMinUsd: number;
  priceMaxUsd: number;
  durationMonths: string;
  licences: string;
  hasAccommodation: boolean;
  nextIntake: string | null;
  fit: number;
  facts: string[];
  image: string | null;
  offerEligible: boolean;
};

// Living-cost assumptions shared with the cost calculator.
export const LIVING = { housingPerMonth: 330, livingPerMonth: 250, extras: 1900 };
// South Africans: no visa or flights; medical, exams and materials only.
export const LIVING_LOCAL = { extras: 900 };

const NEEDS: Record<string, string> = {
  PPL: "PPL",
  CPL: "CPL",
  CPL_IR: "CPL",
  ATPL_INTEGRATED: "CPL",
};

export async function matchSchools(p: StudentProfile, limit = 5): Promise<SchoolMatch[]> {
  // South Africans can join any school; internationals only schools that take them.
  const local = p.country === "ZA";
  const all = (await getPublishedSchools()).filter((s) => local || s.acceptsInternational);
  const need = p.licenceGoal ? NEEDS[p.licenceGoal] : undefined;
  const city = p.cityPref && p.cityPref !== "any" ? CITIES.find((c) => c.slug === p.cityPref) : undefined;

  const scored = all
    .filter((s) => !need || s.licenses.split(",").map((l) => l.trim()).includes(need))
    .map((s) => {
      let fit = 50;
      const facts: string[] = [];
      if (p.budgetUsd) {
        if (s.priceMinUsd <= p.budgetUsd) {
          fit += 25;
          facts.push(`programmes start at $${s.priceMinUsd.toLocaleString("en-US")}, within the $${p.budgetUsd.toLocaleString("en-US")} budget`);
        } else if (s.priceMinUsd <= p.budgetUsd * 1.15) {
          fit += 8;
          facts.push(`slightly above budget: from $${s.priceMinUsd.toLocaleString("en-US")}`);
        } else {
          fit -= 30;
          facts.push(`above budget: from $${s.priceMinUsd.toLocaleString("en-US")}`);
        }
      }
      if (city) {
        if (city.matchAr.includes(s.city.trim())) {
          fit += 15;
          facts.push(`in the preferred area (${city.name.en})`);
        } else fit -= 5;
      }
      if (p.accommodationNeeded) {
        if (s.hasAccommodation) {
          fit += 10;
          facts.push("offers student accommodation");
        } else fit -= 5;
      }
      if (s.nextIntakeDate) {
        fit += 3;
        facts.push(`next intake ${s.nextIntakeDate}`);
      }
      // Nino's own quality ranking (lower = better) as a tie-breaker.
      fit += Math.max(0, 10 - s.ninoRanking);
      return {
        slug: s.slug,
        name: s.nameEn || s.nameAr,
        nameAr: s.nameAr,
        city: s.city,
        province: s.province,
        airport: `${s.airportName} (${s.airportCode})`,
        priceMinUsd: s.priceMinUsd,
        priceMaxUsd: s.priceMaxUsd,
        durationMonths: `${s.durationMonthsMin}-${s.durationMonthsMax}`,
        licences: s.licenses,
        hasAccommodation: s.hasAccommodation,
        nextIntake: s.nextIntakeDate,
        fit,
        facts,
        image: s.heroImageUrl ?? null,
        offerEligible: s.offerEligible,
      };
    })
    .sort((a, b) => b.fit - a.fit);

  return scored.slice(0, limit);
}

export async function cheapestFit(p: StudentProfile) {
  const m = await matchSchools(p, 50);
  return m.length ? Math.min(...m.map((s) => s.priceMinUsd)) : undefined;
}

/** Full budget for one school: tuition range plus living costs. */
export function budgetFor(s: { priceMinUsd: number; priceMaxUsd: number; durationMonths: string }, housing = true, local = false) {
  const extras = local ? LIVING_LOCAL.extras : LIVING.extras;
  const [lo, hi] = s.durationMonths.split("-").map(Number);
  const months = Math.round((lo + hi) / 2) || 14;
  const housingTotal = housing ? LIVING.housingPerMonth * months : 0;
  const living = LIVING.livingPerMonth * months;
  return {
    months,
    tuitionMin: s.priceMinUsd,
    tuitionMax: s.priceMaxUsd,
    housing: housingTotal,
    living,
    extras,
    totalMin: s.priceMinUsd + housingTotal + living + extras,
    totalMax: s.priceMaxUsd + housingTotal + living + extras,
  };
}
