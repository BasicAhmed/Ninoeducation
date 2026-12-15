import { createHash } from "crypto";

// The referral agreement a school signs to receive a student's contact
// details. One source of truth for the wording: the signing page, the
// signed PDF and the fingerprint (hash) all use these clauses, so what
// the school saw is exactly what was signed and stored.

export const AGREEMENT_VERSION = "2026-12";

export function agreementClauses(o: { schoolName: string; referenceCode: string; commissionPct: number }) {
  return [
    `Referral. Nino Education ("Nino") has introduced the student with reference ${o.referenceCode} (the "Student") to ${o.schoolName} (the "School").`,
    `Fee. If the Student enrols at the School, the School pays Nino a referral fee of ${o.commissionPct}% of the Student's first tuition payment. Registration, application and booking deposits are excluded from the calculation.`,
    `Payment. The fee is due within 30 days of the School receiving the Student's first tuition payment, against Nino's invoice.`,
    `Protection period. This agreement applies if the Student enrols at the School, or at any campus, affiliate or partner school the School refers them to, within 24 months of the referral date, whether the Student contacts the School through Nino or directly.`,
    `No enrolment, no fee. Nothing is payable if the Student does not enrol.`,
    `Updates. The School will tell Nino promptly when the Student enrols and when the first tuition payment is received, quoting ${o.referenceCode}.`,
    `Data protection. The School will use the Student's personal information only to process their admission and will protect it in line with the Protection of Personal Information Act (POPIA).`,
    `Governing law. This agreement is governed by the laws of the Republic of South Africa. The person signing confirms they are authorised to sign on the School's behalf.`,
  ];
}

export type SignatureRecord = {
  documentId: string;
  version: string;
  schoolName: string;
  referenceCode: string;
  commissionPct: number;
  clauses: string[];
  signerName: string;
  signerRole: string;
  signerEmail: string;
  signedAt: string;
  signerIp: string | null;
  signatureSha256: string;
};

export function sha256(s: string) {
  return createHash("sha256").update(s).digest("hex");
}

/** Fingerprint of everything that was signed, including the drawn signature. */
export function agreementHash(r: SignatureRecord | StudentSignatureRecord) {
  return sha256(JSON.stringify(r));
}

/** Accepts only a reasonably sized PNG data URL from the signature pad. */
export function validSignature(dataUrl: string | undefined) {
  if (!dataUrl || !dataUrl.startsWith("data:image/png;base64,")) return false;
  const bytes = (dataUrl.length - 22) * 0.75;
  return bytes > 800 && bytes < 300_000;
}

/** Rebuilds the exact signed record from a stored referral. */
export function recordFromReferral(
  ref: {
    id: string;
    referenceCode: string | null;
    commissionPct: number;
    termsAcceptedBy: string | null;
    signerRole: string | null;
    signerEmail: string | null;
    termsAcceptedAt: string | null;
    termsAcceptedIp: string | null;
    signaturePng: string | null;
  },
  schoolName: string,
): SignatureRecord | null {
  if (!ref.termsAcceptedAt || !ref.signaturePng) return null;
  const referenceCode = ref.referenceCode ?? "";
  return {
    documentId: ref.id,
    version: AGREEMENT_VERSION,
    schoolName,
    referenceCode,
    commissionPct: ref.commissionPct,
    clauses: agreementClauses({ schoolName, referenceCode, commissionPct: ref.commissionPct }),
    signerName: ref.termsAcceptedBy ?? "",
    signerRole: ref.signerRole ?? "",
    signerEmail: ref.signerEmail ?? "",
    signedAt: ref.termsAcceptedAt,
    signerIp: ref.termsAcceptedIp,
    signatureSha256: sha256(ref.signaturePng),
  };
}

// ---------------------------------------------------------------
// Student representation agreement (signed on the Pilot Plan page)
// ---------------------------------------------------------------

export const STUDENT_AGREEMENT_VERSION = "2026-12";

export function studentClauses(lang: "ar" | "en", o: { name: string; referenceCode: string }) {
  if (lang === "ar") {
    return [
      `تساعد نينو إديوكيشن ("نينو") الطالب ${o.name} (رقم الرحلة ${o.referenceCode}) على اختيار مدارس الطيران في جنوب أفريقيا والتقديم لها، مجانًا للطالب. المدارس الشريكة هي التي تدفع لنينو رسوم الإحالة.`,
      "يفوّض الطالب نينو بإرسال ملفه (الاسم الأول، الجنسية، العمر، الهدف، الميزانية، وحالة التوثيق) للمدارس التي يختارها، ومشاركة بيانات التواصل مع المدرسة بعد توقيعها اتفاقية الإحالة مع نينو.",
      "يؤكد الطالب أن المعلومات وجواز السفر المقدمة صحيحة وتخصه.",
      "المدارس التي تعرّف نينو الطالب عليها تُعد إحالات من نينو لمدة 24 شهرًا. إذا سجّل الطالب في إحداها خلال هذه المدة يبلغ نينو ويذكر رقم رحلته، ولن يُطلب منه دفع أي شيء مقابل ذلك.",
      "الطالب حر في اختيار أي مدرسة أو عدم الاختيار. لا تضمن نينو القبول أو التأشيرة أو الرخصة أو الوظيفة.",
      "تحفظ نينو بيانات الطالب بشكل آمن وتستخدمها فقط لأغراض القبول والتأشيرة وفق قانون حماية المعلومات الشخصية (POPIA)، ويحق للطالب طلب حذفها في أي وقت.",
      "إذا كان الطالب دون 18 سنة، يوقّع ولي الأمر نيابة عنه.",
      "تخضع هذه الاتفاقية لقوانين جمهورية جنوب أفريقيا.",
    ];
  }
  return [
    `Nino Education ("Nino") helps the student ${o.name} (flight number ${o.referenceCode}) choose and apply to flight schools in South Africa, free of charge to the student. Partner schools pay Nino a referral fee.`,
    "The student authorises Nino to send their profile (first name, nationality, age, goal, budget and verification status) to the schools they choose, and to share their contact details with a school once it signs Nino's referral agreement.",
    "The student confirms that the information and passport they provided are true and their own.",
    "Schools Nino introduces the student to are Nino referrals for 24 months. If the student enrols at one of them in that period, they will tell Nino and quote their flight number. The student is never charged for this.",
    "The student is free to choose any school, or none. Nino does not guarantee admission, a visa, a licence or a job.",
    "Nino stores the student's data securely and uses it only for admission and visa support, in line with POPIA. The student may ask for it to be deleted at any time.",
    "If the student is under 18, a parent or guardian signs on their behalf.",
    "This agreement is governed by the laws of the Republic of South Africa.",
  ];
}

export type StudentSignatureRecord = {
  documentId: string;
  version: string;
  lang: "ar" | "en";
  referenceCode: string;
  studentName: string;
  clauses: string[];
  signerName: string;
  relation: "student" | "parent";
  signedAt: string;
  signerIp: string | null;
  signatureSha256: string;
};

export function studentRecord(
  plan: {
    id: string;
    lang: string;
    studentName: string;
    studentSignedAt: string | null;
    studentSignedName: string | null;
    studentSignedRelation: string | null;
    studentSignedIp: string | null;
    studentSignaturePng: string | null;
  },
  referenceCode: string,
): StudentSignatureRecord | null {
  if (!plan.studentSignedAt || !plan.studentSignaturePng) return null;
  const lang = plan.lang === "en" ? "en" : "ar";
  return {
    documentId: plan.id,
    version: STUDENT_AGREEMENT_VERSION,
    lang,
    referenceCode,
    studentName: plan.studentName,
    clauses: studentClauses(lang, { name: plan.studentName, referenceCode }),
    signerName: plan.studentSignedName ?? "",
    relation: plan.studentSignedRelation === "parent" ? "parent" : "student",
    signedAt: plan.studentSignedAt,
    signerIp: plan.studentSignedIp,
    signatureSha256: sha256(plan.studentSignaturePng),
  };
}
