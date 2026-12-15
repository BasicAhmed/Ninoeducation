"use server";

import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/admin-auth";
import { ADMIN_NOTIFICATION_EMAIL } from "@/lib/constants";
import { applyFindings, enrichSchool } from "./enrich";
import { sendCampaign, sendMonthlyReports, sendAdminDigest, type CampaignTemplate } from "./outreach";
import { previousMonth } from "./signals";

async function guard() {
  if (!(await isAdmin())) throw new Error("unauthorized");
}

export async function findSchoolInfoAction(slug: string, overwriteEmail = false) {
  await guard();
  try {
    const r = await enrichSchool(slug, { overwriteEmail });
    return { ok: true as const, ...r };
  } catch (err) {
    const e = err as { status?: number; error?: { error?: { message?: string } }; message?: string };
    return { ok: false as const, slug, error: `${e.status ? `E${e.status} ` : ""}${e.error?.error?.message ?? e.message ?? "failed"}`.slice(0, 200) };
  }
}

export async function applyFindingsAction(slug: string) {
  await guard();
  const ok = await applyFindings(slug);
  revalidatePath("/admin/school-ops");
  revalidatePath("/admin/referrals");
  return ok;
}

export async function revalidateOps() {
  await guard();
  revalidatePath("/admin/school-ops");
  revalidatePath("/admin/referrals");
}

export async function sendReportsAction(test: boolean) {
  await guard();
  const r = await sendMonthlyReports(previousMonth(), test ? { testTo: ADMIN_NOTIFICATION_EMAIL } : {});
  revalidatePath("/admin/school-ops");
  return r;
}

export async function sendCampaignAction(input: { template: CampaignTemplate; subject: string; body: string; includeStats: boolean; test: boolean }) {
  await guard();
  if (!input.subject.trim() || !input.body.trim()) return { sent: 0, skipped: 0, failed: 0, total: 0, error: "empty" };
  const r = await sendCampaign({
    template: input.template,
    subject: input.subject.slice(0, 200),
    body: input.body.slice(0, 5000),
    includeStats: input.includeStats,
    period: previousMonth(),
    testTo: input.test ? ADMIN_NOTIFICATION_EMAIL : undefined,
  });
  revalidatePath("/admin/school-ops");
  return r;
}

export async function sendDigestAction() {
  await guard();
  return sendAdminDigest();
}

export async function suggestReplyAction(sessionId: string, stageLabel: string) {
  await guard();
  const { suggestReply } = await import("@/lib/advisor/assist");
  try {
    return { ok: true as const, ...(await suggestReply(sessionId, stageLabel)) };
  } catch (err) {
    const e = err as { status?: number; message?: string };
    return { ok: false as const, error: `${e.status ? `E${e.status} ` : ""}${e.message ?? "failed"}`.slice(0, 200) };
  }
}

export async function sendTeamMessageAction(sessionId: string, subject: string, body: string) {
  await guard();
  if (!subject.trim() || !body.trim()) return { sent: false, error: "empty" };
  const { sendTeamMessage } = await import("@/lib/advisor/assist");
  return sendTeamMessage(sessionId, subject.slice(0, 150), body.slice(0, 3000));
}

export async function setOfferEligibleAction(slug: string, on: boolean) {
  await guard();
  const { db } = await import("@/db/client");
  const { flightSchools } = await import("@/db/schema");
  const { eq } = await import("drizzle-orm");
  await db.update(flightSchools).set({ offerEligible: on, updatedAt: new Date().toISOString() }).where(eq(flightSchools.slug, slug));
  revalidatePath("/admin/school-ops");
  revalidatePath("/offers/egypt");
  revalidatePath("/en/offers/egypt");
}
