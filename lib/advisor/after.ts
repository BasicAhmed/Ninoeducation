import { isLocal } from "@/lib/currency";
import type { StudentProfile } from "./profile";

// What a student does after a school accepts them: documents, deposit,
// arrival. South Africans skip the visa/travel items.

export const FILES_BUCKET = "student-files";

export type FileKind = { key: string; ar: string; en: string; hintAr: string; hintEn: string; intlOnly?: boolean };

export const FILE_KINDS: FileKind[] = [
  { key: "offer_letter", ar: "خطاب القبول من المدرسة", en: "Offer letter from the school", hintAr: "الخطاب الرسمي الذي أرسلته المدرسة", hintEn: "The official letter the school sent you" },
  { key: "proof_of_funds", ar: "إثبات القدرة المالية", en: "Proof of funds", hintAr: "كشف حساب بنكي حديث لك أو لمن يموّلك", hintEn: "A recent bank statement, yours or your sponsor's" },
  { key: "deposit_receipt", ar: "إيصال دفع العربون", en: "Deposit payment receipt", hintAr: "إيصال تحويل رسوم التسجيل للمدرسة", hintEn: "Receipt for the registration deposit you paid the school" },
  { key: "medical", ar: "شهادة الفحص الطبي SACAA", en: "SACAA medical certificate", hintAr: "Class 1 أو Class 2 إن وُجدت", hintEn: "Class 1 or Class 2, if you have it" },
  { key: "police_clearance", ar: "شهادة حسن السيرة والسلوك", en: "Police clearance certificate", hintAr: "مطلوبة لطلب التأشيرة", hintEn: "Needed for the study visa", intlOnly: true },
  { key: "visa", ar: "تأشيرة الدراسة", en: "Study visa", hintAr: "ارفعها عند صدورها", hintEn: "Upload it once it's issued", intlOnly: true },
  { key: "flight_ticket", ar: "تذكرة الطيران", en: "Flight ticket", hintAr: "رحلتك إلى جنوب أفريقيا", hintEn: "Your flight to South Africa", intlOnly: true },
];

export const fileKindsFor = (p: StudentProfile) => FILE_KINDS.filter((k) => !k.intlOnly || !isLocal(p));

export type AfterAcceptance = {
  deposit?: { amountUsd: number; paidOn: string; reportedAt: string };
  arrival?: { date: string; flight: string | null; pickup: boolean; housing: boolean; sim?: boolean; reportedAt: string };
};

/** A school has said yes (or the student is already enrolled). */
export const ACCEPTED = ["interested", "enrolled", "invoiced", "paid"];
