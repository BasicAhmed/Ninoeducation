import { eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { pilotPlans } from "@/db/schema";

// Student referral programme: a student who invites a friend earns a
// reward once that friend enrols and the school pays Nino's invoice.
export const REWARD_USD = Number(process.env.REFERRAL_REWARD_USD) || 200;

export async function inviteStats(planId: string) {
  const rows = await db
    .select({ status: pilotPlans.rewardStatus, n: sql<number>`count(*)::int` })
    .from(pilotPlans)
    .where(eq(pilotPlans.referredBy, planId))
    .groupBy(pilotPlans.rewardStatus);
  const by = Object.fromEntries(rows.map((r) => [r.status ?? "none", Number(r.n)]));
  const joined = rows.reduce((a, r) => a + Number(r.n), 0);
  const earned = (by.payable ?? 0) + (by.paid ?? 0);
  return { joined, earned, earnedUsd: earned * REWARD_USD, paidUsd: (by.paid ?? 0) * REWARD_USD };
}
