import type Anthropic from "@anthropic-ai/sdk";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { pilotPlans } from "@/db/schema";
import { SITE_URL } from "@/lib/constants";
import { cheapestFit, matchSchools, budgetFor } from "./matching";
import { mergeProfile, readiness, type StudentProfile } from "./profile";
import { savePlan, syncPlanProfile } from "./plans";
import { sendParentWelcome, sendPlanWelcome, syncApplication } from "./leads";
import { recordSignals } from "@/lib/school-ops/signals";
import { zar } from "@/lib/currency";
import { EGYPT_OFFER } from "@/lib/offers";
import { CITY_EN } from "@/lib/school-text";

// The advisor's tools. The model decides when to call them; the code
// here does all the real work (database, scoring, emails), so the model
// can't invent schools or prices.

export const TOOLS: Anthropic.Tool[] = [
  {
    name: "update_profile",
    description:
      "Save facts about the student as soon as you learn them. Only include fields you actually learned. Call this every time the student tells you something new about themselves.",
    input_schema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Full name" },
        email: { type: "string" },
        whatsapp: { type: "string", description: "WhatsApp number with country code" },
        residence: { type: "string", description: "ISO-2 code of the country they live in now, if different from nationality or relevant (e.g. Sudanese living in Egypt: EG)" },
        country: { type: "string", description: "ISO 3166-1 alpha-2 code of nationality. Careful: Saudi Arabia = SA, South Africa = ZA. Others e.g. AE, EG, IN, JO, SD" },
        age: { type: "number" },
        licenceGoal: { type: "string", enum: ["PPL", "CPL", "CPL_IR", "ATPL_INTEGRATED", "undecided"] },
        currentLevel: { type: "string", enum: ["none", "student_pilot", "ppl", "cpl"] },
        budgetUsd: { type: "number", description: "Total training budget in USD. Convert from local currency (for rand use about R17.4 per USD)" },
        funding: { type: "string", enum: ["self", "family", "sponsor", "loan", "unsure"] },
        english: { type: "string", enum: ["basic", "good", "fluent"] },
        medical: { type: "string", enum: ["none", "glasses", "concern", "unknown"] },
        startMonths: { type: "number", description: "Months from now they want to start (0 = asap)" },
        cityPref: { type: "string", enum: ["any", "johannesburg", "pretoria", "cape-town", "eastern-cape", "mpumalanga"] },
        accommodationNeeded: { type: "boolean" },
        parentInvolved: { type: "boolean", description: "True if a parent is chatting or paying" },
        parentName: { type: "string", description: "Parent/guardian name, if they share it" },
        parentEmail: { type: "string", description: "Parent/guardian email: they receive the plan and every update too" },
        parentWhatsapp: { type: "string", description: "Parent/guardian WhatsApp with country code" },
        notes: { type: "string", description: "Anything else important (concerns, constraints)" },
      },
    },
  },
  {
    name: "find_schools",
    description:
      "Get the real flight schools from Nino's database that best fit the student, ranked, with prices, location, duration and fit facts. Use only this data when recommending schools or quoting tuition.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "create_plan",
    description:
      "Create (or update) the student's personalised Pilot Plan page and PDF. Needs the student's name saved first. Pick 1-3 schools from find_schools results.",
    input_schema: {
      type: "object",
      properties: {
        schools: {
          type: "array",
          maxItems: 3,
          items: {
            type: "object",
            properties: {
              slug: { type: "string" },
              reason: { type: "string", description: "1-2 sentences in the student's language on why this school fits them specifically" },
            },
            required: ["slug", "reason"],
          },
        },
        summary: { type: "string", description: "2-3 sentence personal summary in the student's language" },
        nextSteps: { type: "array", items: { type: "string" }, maxItems: 5, description: "Concrete next steps in the student's language" },
      },
      required: ["schools", "summary", "nextSteps"],
    },
  },
  {
    name: "save_contact",
    description:
      "Register the student with Nino once name, email and WhatsApp are saved with update_profile. Creates their application, notifies the team, and emails them their Pilot Plan PDF if a plan exists.",
    input_schema: { type: "object", properties: {} },
  },
];

export type SessionState = {
  id: string;
  lang: "ar" | "en";
  profile: StudentProfile;
  applicationId: string | null;
  planId: string | null;
  score: number;
  tier: string;
  /** Invite code of the friend who referred this student (cookie). */
  inviteCode?: string | null;
  /** Run slow work (PDF + emails) after the reply; falls back to running now. */
  defer?: (fn: () => Promise<unknown>) => void;
};

export type SchoolCard = {
  slug: string;
  name: string;
  city: string;
  image: string | null;
  tuition: string;
  total: string;
  duration: string;
  accommodation: boolean;
  nextIntake: string | null;
  withinBudget: boolean | null;
  offer: boolean; // Egypt offer applies to this student at this school
  href: string;
  applyHref: string;
};

export type ToolEffect =
  | { type: "plan"; planId: string; url: string }
  | { type: "registered"; referenceCode: string | null }
  | { type: "schools"; schools: SchoolCard[] };

export async function runTool(
  name: string,
  input: Record<string, unknown>,
  state: SessionState,
): Promise<{ result: unknown; effect?: ToolEffect }> {
  switch (name) {
    case "update_profile": {
      const hadParent = state.profile.parentEmail;
      state.profile = mergeProfile(state.profile, input);
      if (state.planId) await syncPlanProfile(state.planId, state.profile);
      // A parent added after the plan exists gets the plan straight away.
      if (state.planId && state.profile.parentEmail && state.profile.parentEmail !== hadParent) {
        const planId = state.planId;
        (state.defer ?? ((fn) => void fn()))(() => sendParentWelcome(planId));
      }
      const r = readiness(state.profile, await cheapestFit(state.profile));
      state.score = r.score;
      state.tier = r.tier;
      return { result: { saved: true, stillMissing: r.missing } };
    }

    case "find_schools": {
      const matches = await matchSchools(state.profile, 5);
      if (!matches.length) return { result: { schools: [], note: "No matching schools in the database right now. Offer a free call with the team instead." } };
      await recordSignals(matches.map((m) => m.slug), "matched", { planId: state.id, verified: state.profile.passportVerified, country: state.profile.country });
      // The chat shows the top matches as cards; the model only comments.
      const local = state.profile.country === "ZA";
      const en = state.lang === "en";
      const inEgypt = (state.profile.residence ?? state.profile.country) === EGYPT_OFFER.country;
      const egyptOn = inEgypt && (!state.profile.licenceGoal || EGYPT_OFFER.goals.includes(state.profile.licenceGoal));
      const money = (lo: number, hi: number) => (local ? `${zar(lo)}–${zar(hi)}` : `$${lo.toLocaleString("en-US")}–$${hi.toLocaleString("en-US")}`);
      const cards: SchoolCard[] = matches.slice(0, 3).map((m) => {
        const b = budgetFor(m, local ? state.profile.accommodationNeeded === true : state.profile.accommodationNeeded !== false, local);
        return {
          slug: m.slug,
          name: en ? m.name : m.nameAr || m.name,
          city: en ? (CITY_EN[m.city.trim()] ?? m.city) : m.city,
          image: m.image ?? null,
          tuition: money(m.priceMinUsd, m.priceMaxUsd),
          total: money(b.totalMin, b.totalMax),
          duration: m.durationMonths,
          accommodation: m.hasAccommodation,
          nextIntake: m.nextIntake ?? null,
          withinBudget: state.profile.budgetUsd ? state.profile.budgetUsd >= m.priceMinUsd : null,
          offer: egyptOn && m.offerEligible,
          href: `${en ? "/en" : ""}/schools/${m.slug}`,
          applyHref: `${en ? "/en" : ""}/apply?school=${m.slug}`,
        };
      });
      return {
        effect: { type: "schools", schools: cards },
        result: {
          schools: matches.map((m) => ({
            slug: m.slug,
            name: m.name,
            nameAr: m.nameAr,
            city: m.city,
            airport: m.airport,
            tuitionUsd: `${m.priceMinUsd}-${m.priceMaxUsd}`,
            durationMonths: m.durationMonths,
            licences: m.licences,
            accommodation: m.hasAccommodation,
            nextIntake: m.nextIntake,
            fitFacts: m.facts,
            fullBudgetUsd: (({ totalMin, totalMax }) => `${totalMin}-${totalMax}`)(budgetFor(m, state.profile.accommodationNeeded !== false, state.profile.country === "ZA")),
            ...(state.profile.country === "ZA" ? { fullBudgetZar: (({ totalMin, totalMax }) => `${zar(totalMin)}-${zar(totalMax)}`)(budgetFor(m, state.profile.accommodationNeeded === true, true)), tuitionZar: `${zar(m.priceMinUsd)}-${zar(m.priceMaxUsd)}` } : {}),
            page: `${SITE_URL}${state.lang === "en" ? "/en" : ""}/schools/${m.slug}`,
            ...(inEgypt ? { egyptOffer: m.offerEligible } : {}),
          })),
        },
      };
    }

    case "create_plan": {
      if (!state.profile.name) return { result: { error: "Ask for and save the student's name first." } };
      const valid = new Set((await matchSchools(state.profile, 50)).map((m) => m.slug));
      const schools = ((input.schools as { slug: string; reason: string }[]) ?? []).filter((s) => valid.has(s.slug));
      if (!schools.length) return { result: { error: "Use slugs returned by find_schools." } };
      const planId = await savePlan({
        id: state.planId ?? undefined,
        sessionId: state.id,
        applicationId: state.applicationId,
        lang: state.lang,
        profile: state.profile,
        schools,
        summary: String(input.summary ?? ""),
        nextSteps: (input.nextSteps as string[]) ?? [],
        inviteCode: state.inviteCode,
      });
      state.planId = planId;
      await recordSignals(schools.map((s) => s.slug), "in_plan", { planId, verified: state.profile.passportVerified, country: state.profile.country });
      const url = `${SITE_URL}/plan/${planId}`;
      // Already registered? Send the PDF now.
      if (state.applicationId) {
        const appId = state.applicationId;
        (state.defer ?? ((fn) => void fn()))(() => sendPlanWelcome(planId, null).then(() => appId));
      }
      return {
        result: { planUrl: url, emailed: Boolean(state.applicationId), tell: "A card with the plan link and PDF button is shown to the student automatically, so do not paste the URL. Tell them it is ready, that they can share it with family, then ask for email and WhatsApp to send it." },
        effect: { type: "plan", planId, url },
      };
    }

    case "save_contact": {
      const synced = await syncApplication({
        applicationId: state.applicationId,
        profile: state.profile,
        lang: state.lang,
        score: state.score,
        tier: state.tier,
        planId: state.planId,
      });
      if (!synced) return { result: { error: "Need name, a valid email and WhatsApp saved via update_profile first." } };
      state.applicationId = synced.id;
      let emailed = false;
      if (state.planId) {
        await db.update(pilotPlans).set({ applicationId: synced.id, profile: state.profile }).where(eq(pilotPlans.id, state.planId));
        const planId = state.planId;
        (state.defer ?? ((fn) => void fn()))(() => sendPlanWelcome(planId, synced.referenceCode));
        emailed = true;
      }
      return {
        result: {
          registered: true,
          flightNumber: synced.referenceCode,
          planEmailed: emailed,
          tell: "Confirm they're registered, give the flight number, and say a human advisor will message them on WhatsApp within 24h.",
        },
        effect: { type: "registered", referenceCode: synced.referenceCode },
      };
    }
  }
  return { result: { error: `Unknown tool ${name}` } };
}
