"use server";

import { randomUUID } from "crypto";
import { db } from "@/db/client";
import { applications, applicationEvents } from "@/db/schema";
import { sendEmail } from "@/lib/email";
import { NewApplicationAdminEmail } from "@/emails/NewApplicationAdmin";
import { ADMIN_NOTIFICATION_EMAIL } from "@/lib/constants";
import { COUNTRIES } from "@/lib/countries";

export type QuickLeadState = { ok: boolean; error?: "name" | "phone" | "country" | "server"; ref?: string };

function generateReferenceCode() {
  const year = new Date().getFullYear().toString().slice(-2);
  return `NE${year}-${Math.floor(1000 + Math.random() * 9000)}`;
}

/**
 * The short form: name, WhatsApp number and country. Most visitors
 * arrive on a guide while still researching and won't fill a 7-step
 * application; this captures them as a lead the team can message,
 * saved in the same applications table so it shows up in admin.
 */
export async function submitQuickLead(_prev: QuickLeadState, formData: FormData): Promise<QuickLeadState> {
  // Honeypot: real people never see or fill this field.
  if (String(formData.get("company") || "")) return { ok: true };

  const fullName = String(formData.get("fullName") || "").trim();
  const countryCode = String(formData.get("country") || "");
  const rawPhone = String(formData.get("whatsapp") || "").replace(/[^\d+]/g, "");
  const lang = String(formData.get("lang") || "") === "en" ? "en" : "ar";
  const source = String(formData.get("source") || "").slice(0, 200);
  const interest = String(formData.get("interest") || "").slice(0, 200);

  if (fullName.length < 2) return { ok: false, error: "name" };
  const country = COUNTRIES.find((c) => c.code === countryCode);
  if (!country) return { ok: false, error: "country" };

  // Accept local or international format; prefix the country's dial
  // code when the visitor typed a local number.
  const digits = rawPhone.replace(/^\+/, "").replace(/^00/, "");
  if (digits.length < 7 || digits.length > 15) return { ok: false, error: "phone" };
  const dial = country.dialCode.replace(/\D/g, "");
  const phone = rawPhone.startsWith("+") || rawPhone.startsWith("00") || digits.startsWith(dial)
    ? `+${digits}`
    : `+${dial}${digits.replace(/^0+/, "")}`;

  const now = new Date().toISOString();
  const id = randomUUID();
  const notes = `طلب سريع من صفحة: ${source}${interest ? ` — ${interest}` : ""}`;

  let referenceCode = "";
  try {
    for (let attempt = 0; attempt < 6; attempt++) {
      referenceCode = generateReferenceCode();
      try {
        await db.insert(applications).values({
          id,
          fullName,
          nationality: country.name,
          phone,
          whatsapp: phone,
          email: "",
          desiredLicense: "undecided",
          notes,
          status: "new",
          preferredLang: lang,
          referenceCode,
          createdAt: now,
          updatedAt: now,
        });
        break;
      } catch (err: unknown) {
        const dup = typeof err === "object" && err !== null && "code" in err && err.code === "23505";
        if (!dup || attempt === 5) throw err;
      }
    }
    await db.insert(applicationEvents).values({
      id: randomUUID(),
      applicationId: id,
      type: "created",
      message: "طلب سريع (اسم + واتساب)",
      createdAt: now,
    });
  } catch (err) {
    console.error("submitQuickLead failed:", err);
    return { ok: false, error: "server" };
  }

  await sendEmail({
    to: ADMIN_NOTIFICATION_EMAIL,
    subject: `⚡ عميل جديد (طلب سريع): ${fullName} — ${country.name}`,
    react: NewApplicationAdminEmail({
      fullName,
      referenceCode,
      applicantType: null,
      ageGroup: null,
      educationStatus: null,
      nationality: country.name,
      currentResidence: null,
      email: "",
      phone,
      whatsapp: phone,
      desiredLicense: "undecided",
      currentLicense: null,
      estimatedBudget: null,
      fundingSource: null,
      accommodationBudgetOk: null,
      englishLevel: null,
      medicalConcern: null,
      preferredStart: null,
      notes,
      schoolName: null,
    }),
  });

  return { ok: true, ref: referenceCode };
}
