// What the AI advisor learns about a student, and how ready they are.
//
// The readiness score is computed here in plain code, never by the
// model, so it is consistent, explainable and can't be talked up by a
// student in the chat.

export type LicenceGoal = "PPL" | "CPL" | "CPL_IR" | "ATPL_INTEGRATED" | "undecided";
export type Funding = "self" | "family" | "sponsor" | "loan" | "unsure";

export type StudentProfile = {
  name?: string;
  email?: string;
  whatsapp?: string;
  country?: string; // ISO-2 nationality code, e.g. SA
  residence?: string; // ISO-2 code of the country they live in now (e.g. a Sudanese living in Egypt: EG)
  age?: number;
  licenceGoal?: LicenceGoal;
  currentLevel?: "none" | "student_pilot" | "ppl" | "cpl";
  budgetUsd?: number;
  funding?: Funding;
  english?: "basic" | "good" | "fluent";
  medical?: "none" | "glasses" | "concern" | "unknown";
  startMonths?: number; // months from now
  cityPref?: string; // landing-data city slug or "any"
  accommodationNeeded?: boolean;
  parentInvolved?: boolean;
  parentName?: string;
  parentEmail?: string; // gets every journey update too
  parentWhatsapp?: string;
  passportVerified?: boolean;
  notes?: string;
  /** Set only by the in-chat application form: the Nino consultant they had a call with (lib/consultants.ts id). */
  consultant?: string;
};

export type ScorePart = { label: string; points: number; max: number };
export type Readiness = { score: number; tier: "hot" | "warm" | "cold"; parts: ScorePart[]; missing: (keyof StudentProfile)[] };

const KEYS: (keyof StudentProfile)[] = [
  "name", "email", "whatsapp", "country", "residence", "age", "licenceGoal", "currentLevel", "budgetUsd", "funding",
  "english", "medical", "startMonths", "cityPref", "accommodationNeeded", "parentInvolved", "parentName", "parentEmail", "parentWhatsapp", "notes",
];

/** Merge model-supplied fields into the profile, dropping anything malformed. */
export function mergeProfile(current: StudentProfile, input: Record<string, unknown>): StudentProfile {
  const next: StudentProfile = { ...current };
  for (const key of KEYS) {
    const v = input[key];
    if (v === undefined || v === null || v === "") continue;
    // After passport verification the name is the passport's legal name.
    if (key === "name" && current.passportVerified && current.name) continue;
    switch (key) {
      case "age":
      case "budgetUsd":
      case "startMonths": {
        const n = Number(v);
        if (Number.isFinite(n) && n >= 0 && n < 10_000_000) next[key] = Math.round(n);
        break;
      }
      case "accommodationNeeded":
      case "parentInvolved":
        next[key] = Boolean(v);
        break;
      case "email":
      case "parentEmail": {
        const s = String(v).trim().toLowerCase();
        if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) next[key] = s;
        break;
      }
      case "whatsapp":
      case "parentWhatsapp": {
        const s = String(v).replace(/[^\d+]/g, "");
        if (s.replace(/\D/g, "").length >= 7) next[key] = s.startsWith("+") ? s : `+${s}`;
        break;
      }
      default:
        (next as Record<string, unknown>)[key] = String(v).slice(0, 300);
    }
  }
  return next;
}

/**
 * Readiness, 0–100. Weighted towards the things that actually predict
 * whether someone enrols: money that fits, money that is real, and a
 * near start date.
 *
 * `cheapestFitUsd` is the lowest programme price among schools that
 * match the student's goal, so "budget fits" means fits a real school.
 */
export function readiness(p: StudentProfile, cheapestFitUsd?: number): Readiness {
  const parts: ScorePart[] = [];
  const add = (label: string, points: number, max: number) => parts.push({ label, points, max });

  add("Contact details", (p.name ? 3 : 0) + (p.email ? 4 : 0) + (p.whatsapp ? 3 : 0), 10);
  add("Age", p.age === undefined ? 0 : p.age >= 16 && p.age <= 40 ? 8 : 3, 8);
  add("Licence goal", p.licenceGoal && p.licenceGoal !== "undecided" ? 7 : p.licenceGoal ? 2 : 0, 7);

  let budget = 0;
  if (p.budgetUsd) {
    budget += 5;
    if (cheapestFitUsd && p.budgetUsd >= cheapestFitUsd) budget += 15;
    else if (cheapestFitUsd && p.budgetUsd >= cheapestFitUsd * 0.85) budget += 8;
  }
  add("Budget fits a real programme", budget, 20);

  const funding = { self: 15, family: 15, sponsor: 15, loan: 8, unsure: 0 } as const;
  add("Funding source", p.funding ? funding[p.funding] : 0, 15);
  add("English", p.english === "fluent" || p.english === "good" ? 10 : p.english === "basic" ? 4 : 0, 10);
  add("Medical", p.medical === "none" || p.medical === "glasses" ? 10 : p.medical === "unknown" ? 5 : 0, 10);
  add(
    "Start date",
    p.startMonths === undefined ? 0 : p.startMonths <= 6 ? 10 : p.startMonths <= 12 ? 6 : 2,
    10,
  );
  add("Passport verified", p.passportVerified ? 10 : 0, 10);

  const score = Math.min(100, parts.reduce((s, x) => s + x.points, 0));
  const tier = score >= 70 ? "hot" : score >= 40 ? "warm" : "cold";

  const needed: (keyof StudentProfile)[] = [
    "name", "country", "age", "licenceGoal", "budgetUsd", "funding", "english", "medical", "startMonths", "email", "whatsapp",
  ];
  const missing = needed.filter((k) => p[k] === undefined || p[k] === "");

  return { score, tier, parts, missing };
}

/** The fields a school needs before a referral is worth sending. */
export function referralReady(p: StudentProfile) {
  const required: (keyof StudentProfile)[] = [
    "name", "email", "whatsapp", "country", "residence", "age", "licenceGoal", "budgetUsd", "funding", "english", "medical", "startMonths",
  ];
  const missing = required.filter((k) => p[k] === undefined || p[k] === "");
  return { ok: missing.length === 0 && Boolean(p.passportVerified), missing, passport: Boolean(p.passportVerified) };
}
