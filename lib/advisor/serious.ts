import type { StudentProfile } from "./profile";

// The gate before a student's file reaches a flight school. Schools must
// be able to trust that every Nino referral is a real, funded student
// who will enrol, so sending is strict on purpose:
//  1. hard rules in code (funding, start date, medical, readiness, budget),
//  2. a written declaration the student ticks item by item and confirms
//     by typing a phrase, stored with the time and IP,
//  3. the team can suspend support for anyone who doesn't follow through.

export const MIN_SEND_SCORE = 60;
export const MAX_START_MONTHS = 12;

export type Block = { key: string; ar: string; en: string };

/** Reasons this student cannot send to any school yet. */
export function sendBlocks(p: StudentProfile, score: number): Block[] {
  const b: Block[] = [];
  if (!p.funding || p.funding === "unsure")
    b.push({ key: "funding", ar: "حدد كيف ستدفع تكاليف التدريب (ذاتي، الأهل، جهة راعية، قرض).", en: "Confirm how you will pay for training (yourself, family, a sponsor or a loan)." });
  if (p.startMonths === undefined || p.startMonths > MAX_START_MONTHS)
    b.push({ key: "start", ar: `نرسل الملفات فقط لمن سيبدأ خلال ${MAX_START_MONTHS} شهرًا.`, en: `We only send files for students starting within ${MAX_START_MONTHS} months.` });
  if (p.medical === "concern")
    b.push({ key: "medical", ar: "احصل على الفحص الطبي SACAA Class 1 أولًا، ثم أرسل ملفك.", en: "Get your SACAA Class 1 medical first, then send your file." });
  if (score < MIN_SEND_SCORE)
    b.push({ key: "score", ar: `جاهزيتك ${score}/100. الحد الأدنى للإرسال ${MIN_SEND_SCORE}. أكمل ملفك مع نينو.`, en: `Your readiness is ${score}/100; sending needs at least ${MIN_SEND_SCORE}. Complete your profile with Nino.` });
  return b;
}

/** A school is out of reach if the budget doesn't cover its lowest fee. */
export function schoolAffordable(p: StudentProfile, school: { priceMinUsd: number }) {
  return Boolean(p.budgetUsd && p.budgetUsd >= school.priceMinUsd);
}

export const PHRASE = { ar: "أنا جاد ومستعد ماليًا", en: "I am serious and financially ready" };

export const DECLARATIONS = {
  ar: [
    "المبلغ المطلوب للتسجيل وأول قسط دراسي متوفر الآن لدي أو لدى من يموّلني، وليس مجرد خطة.",
    "سأبدأ التدريب في الموعد الذي ذكرته، وأنا جاهز للتسجيل إذا قبلتني المدرسة.",
    "سأرد على المدرسة وعلى نينو خلال 48 ساعة من أي رسالة.",
    "كل المعلومات التي قدمتها صحيحة، وأتحمل مسؤولية أي معلومة خاطئة.",
    "أفهم أن الإرسال بدون جدية أو استعداد مالي يعني أن نينو سيوقف دعمي، وأن المدارس لن تأخذ ملفي بجدية وقد تؤخره أو ترفضه.",
  ],
  en: [
    "The money for the deposit and the first tuition payment is available now, to me or to whoever funds me. It is not just a plan.",
    "I will start training on the date I gave, and I am ready to enrol if a school accepts me.",
    "I will reply to the school and to Nino within 48 hours of any message.",
    "Everything I have told Nino is true, and I am responsible for any wrong information.",
    "I understand that sending without being serious or financially ready means Nino will stop supporting me, and schools will not take my file seriously and may delay or reject it.",
  ],
} as const;

export type Commitment = { at: string; ip: string | null; lang: "ar" | "en"; phrase: string; declarations: string[] };

// Forgiving on how it's typed: case, spaces, Arabic diacritics and alef/yaa forms.
const norm = (s: string) =>
  s
    .normalize("NFKC")
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[إأآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/[.!،,]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/** Check the declaration the student submitted. */
export function validCommitment(lang: "ar" | "en", ticked: boolean[], phrase: string) {
  return ticked.length === DECLARATIONS[lang].length && ticked.every(Boolean) && norm(phrase) === norm(PHRASE[lang]);
}
