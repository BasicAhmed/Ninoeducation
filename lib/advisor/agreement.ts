import { createHash } from "crypto";

// The referral agreement a school signs to receive a student's contact
// details. One source of truth for the wording: the signing page, the
// signed PDF and the fingerprint (hash) all use these clauses, so what
// the school saw is exactly what was signed and stored.

export const AGREEMENT_VERSION = "2026-12";
export const AGREEMENT_VERSION_V2 = "2026-12-B";
/** Agreements signed before this moment used the first, shorter wording. */
export const TERMS_V2_FROM = "2026-12-18T02:05:00Z";

const isV2 = (signedAt?: string | null) => !signedAt || signedAt >= TERMS_V2_FROM;

/** The wording a school signs today (or signed on a given date). */
export function agreementClauses(o: { schoolName: string; referenceCode: string; commissionPct: number }, signedAt?: string | null) {
  return isV2(signedAt) ? agreementClausesV2(o) : agreementClausesV1(o);
}

function agreementClausesV2(o: { schoolName: string; referenceCode: string; commissionPct: number }) {
  const ref = o.referenceCode;
  return [
    `Parties. This agreement is made between Nino Education ("Nino") and ${o.schoolName} (the "School") in respect of the student with file number ${ref} (the "Student").`,
    `Introduction. Nino has introduced the Student to the School. The Student is a "Referred Student" from the date the School first receives the Student's profile from Nino.`,
    `Nino's undertakings. Nino confirms that the Student's identity has been checked against their passport, that the Student has confirmed in writing that they are financially ready and intend to enrol, and that the profile sent to the School is accurate to the best of Nino's knowledge. Nino will not misrepresent the School, its prices or its programmes to the Student.`,
    `Admission decisions. The School alone decides whether to admit the Student. Nothing in this agreement obliges the School to offer a place.`,
    `Referral fee. If the Student enrols, the School pays Nino a referral fee of ${o.commissionPct}% of the Student's first tuition payment actually received by the School, excluding VAT.`,
    `Exclusions. The fee is not calculated on registration, application or booking deposits, accommodation, examination or licence fees, medical fees, or refundable security deposits.`,
    `Invoice and payment. Nino will invoice the School once the first tuition payment is received. The fee is payable within 30 days of the invoice date by bank transfer to the account stated on the invoice. VAT is added to Nino's fee where applicable.`,
    `Late payment. Amounts not paid when due may attract interest at the rate prescribed under the Prescribed Rate of Interest Act 55 of 1975, calculated from the due date until payment.`,
    `Refunds. If the School refunds the Student's first tuition payment in full within 60 days of receiving it, Nino will credit or refund its fee in the same proportion.`,
    `Protection period. This agreement applies if the Student enrols at the School, or at any campus, affiliate or partner school the School refers them to, within 24 months of the introduction, whether the Student later contacts the School through Nino or directly.`,
    `Non-circumvention. The School will not encourage the Student to apply directly in order to avoid the referral fee, and will not alter or misreport the Student's records for that purpose.`,
    `Reporting. The School will inform Nino in writing, quoting ${ref}, within 14 days of the Student enrolling and within 14 days of receiving the first tuition payment, and will provide reasonable written confirmation of the amount received on request.`,
    `No cost to the Student. The School will not pass the referral fee on to the Student and will not charge a Referred Student more than its published prices for the same programme.`,
    `Fair treatment. The School will treat the Student on the same terms as its other students, provide its current published prices before payment, and promptly inform Nino if its approval as an Aviation Training Organisation with the South African Civil Aviation Authority is suspended, withdrawn or materially restricted.`,
    `Confidentiality. Each party will keep the terms of this agreement, including the fee rate, confidential, except where disclosure is required by law.`,
    `Data protection. The School will use the Student's personal information only to process the Student's admission and training, will not use it for unrelated marketing or share it with third parties without the Student's consent, will protect it in line with the Protection of Personal Information Act 4 of 2013 (POPIA), and will notify Nino promptly of any data breach affecting the Student.`,
    `No guarantee of volume. Nino does not guarantee that any number of students will be referred or that any Referred Student will enrol.`,
    `Liability. Neither party is liable to the other for indirect or consequential loss. Nino is not responsible for the Student's fees, conduct or training outcomes, and the School is not responsible for Nino's advice to the Student.`,
    `Term and termination. Either party may end this agreement with 30 days' written notice. Fees for students introduced before termination remain payable under these terms.`,
    `Disputes. The parties will first try to resolve any dispute in good faith within 30 days. If it is not resolved, either party may refer it to mediation, and failing that to the courts of the Republic of South Africa.`,
    `Electronic signature. This agreement is signed electronically and is valid under the Electronic Communications and Transactions Act 25 of 2002. The person signing confirms they are authorised to sign on the School's behalf.`,
    `Entire agreement. This document is the entire agreement between the parties for the Student and is governed by the laws of the Republic of South Africa.`,
  ];
}

function agreementClausesV1(o: { schoolName: string; referenceCode: string; commissionPct: number }) {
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
    version: isV2(ref.termsAcceptedAt) ? AGREEMENT_VERSION_V2 : AGREEMENT_VERSION,
    schoolName,
    referenceCode,
    commissionPct: ref.commissionPct,
    clauses: agreementClauses({ schoolName, referenceCode, commissionPct: ref.commissionPct }, ref.termsAcceptedAt),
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
export const STUDENT_AGREEMENT_VERSION_V2 = "2026-12-B";

/** The wording a student signs today (or signed on a given date). */
export function studentClauses(lang: "ar" | "en", o: { name: string; referenceCode: string }, signedAt?: string | null) {
  return isV2(signedAt) ? studentClausesV2(lang, o) : studentClausesV1(lang, o);
}

function studentClausesV2(lang: "ar" | "en", o: { name: string; referenceCode: string }) {
  if (lang === "ar") {
    return [
      `الأطراف: أُبرمت هذه الاتفاقية بين نينو إديوكيشن ("نينو") والطالب ${o.name} (رقم الملف ${o.referenceCode}) ("الطالب").`,
      "الخدمة: تقدم نينو للطالب الاستشارة واختيار مدارس الطيران في جنوب أفريقيا وإعداد خطة الطيار وتقديم الطلبات ومتابعتها حتى التسجيل، إضافة إلى خدمات الوصول: الاستقبال في المطار والتوصيل عند المغادرة وشريحة الاتصال والمساعدة في إيجاد السكن والدعم خلال الأسبوع الأول.",
      "دون رسوم: جميع خدمات نينو مجانية للطالب. تتقاضى نينو رسوم إحالة من المدارس الشريكة، ولا تؤثر هذه الرسوم على الأسعار التي يدفعها الطالب.",
      "الشفافية: تفصح نينو بأنها تتقاضى رسومًا من المدارس الشريكة، وتلتزم بأن تكون توصياتها مبنية على احتياجات الطالب وميزانيته وأهدافه فقط.",
      "حرية الاختيار: للطالب الحرية الكاملة في اختيار أي مدرسة أو عدم الاختيار، والانسحاب من الخدمة في أي وقت دون أي التزام.",
      "التفويض: يفوّض الطالب نينو بإرسال ملفه (الاسم الأول، الجنسية، العمر، الرخصة المطلوبة، الميزانية، وحالة التحقق) إلى المدارس التي يوافق عليها فقط، ومشاركة بيانات التواصل مع المدرسة بعد توقيعها اتفاقية الإحالة مع نينو.",
      "جواز السفر: تُحفظ صورة جواز السفر بشكل خاص ومؤمّن لغرض التحقق من الهوية فقط، ولا تُرسل إلى المدارس دون موافقة الطالب.",
      "صحة المعلومات: يقر الطالب بأن جميع المعلومات والمستندات المقدمة صحيحة وتخصه. ويحق لنينو إيقاف الخدمة إذا ثبت تقديم معلومات غير صحيحة.",
      "الجدية: يقر الطالب بأنه جاد في الالتحاق بالتدريب وجاهز ماليًا قبل إرسال ملفه إلى المدارس، وبأن الانسحاب المتكرر بعد إرسال الملف قد يؤدي إلى إيقاف الخدمة.",
      "المدفوعات: يدفع الطالب رسوم التدريب والسكن مباشرة إلى المدرسة أو الجهة المختصة فقط. لا تستلم نينو أي رسوم دراسية من الطالب، وأي طلب دفع لنينو باسم الرسوم الدراسية لا يصدر عنها.",
      "الأسعار: الأسعار والمدد الواردة في خطة الطيار تقديرية، وقد تتغير بحسب المدرسة وسعر الصرف. يلتزم الطالب بتأكيد التكلفة النهائية كتابيًا مع المدرسة قبل الدفع.",
      "عدم الضمان: لا تضمن نينو القبول أو التأشيرة أو اجتياز الفحص الطبي أو الحصول على الرخصة أو مدة التدريب أو الوظيفة، إذ تعتمد هذه الأمور على المدرسة والجهات الرسمية والأحوال الجوية وأداء الطالب.",
      "مسؤولية المدرسة: تخضع جودة التدريب والسلامة وسياسات الاسترداد للعقد المبرم بين الطالب والمدرسة. وتلتزم نينو بمساعدة الطالب في متابعة أي شكوى لدى المدرسة.",
      "الاعتراف بالإحالة: تُعد المدارس التي تقدم نينو الطالب إليها إحالات من نينو لمدة 24 شهرًا. وإذا سجّل الطالب في إحداها خلال هذه المدة يُبلغ نينو ويذكر رقم ملفه، دون أن يترتب عليه أي مبلغ.",
      "حماية البيانات: تعالج نينو بيانات الطالب وفق قانون حماية المعلومات الشخصية في جنوب أفريقيا (POPIA)، وللطالب حق الاطلاع على بياناته وتصحيحها وطلب حذفها في أي وقت.",
      "التواصل: يوافق الطالب على تواصل نينو معه عبر البريد الإلكتروني أو الهاتف بشأن طلبه، ويحق له طلب إيقاف الرسائل غير الضرورية في أي وقت.",
      "القاصرون: إذا كان الطالب دون 18 عامًا، يوقّع ولي الأمر هذه الاتفاقية نيابة عنه ويقر بالاطلاع على بنودها.",
      "حدود المسؤولية: لا تتحمل نينو المسؤولية عن تصرفات المدارس أو الجهات الأخرى، ولا عن أي خسائر غير مباشرة.",
      "الشكاوى: يمكن للطالب تقديم أي شكوى إلى نينو، وتلتزم نينو بالرد خلال 7 أيام عمل.",
      "الإنهاء: يحق للطالب إنهاء هذه الاتفاقية في أي وقت برسالة إلى نينو. ويحق لنينو إنهاؤها في حال الإخلال بأحد بنودها.",
      "التوقيع الإلكتروني والقانون المطبق: تُوقّع هذه الاتفاقية إلكترونيًا وتُعد صحيحة وفق قانون الاتصالات والمعاملات الإلكترونية رقم 25 لسنة 2002، وتخضع لقوانين جمهورية جنوب أفريقيا.",
    ];
  }
  return [
    `Parties. This agreement is made between Nino Education ("Nino") and ${o.name}, file number ${o.referenceCode} (the "Student").`,
    "Services. Nino provides the Student with advice, flight school selection in South Africa, a Pilot Plan, and application support until enrolment, together with arrival services: airport pickup, drop-off on departure, a local SIM card, help finding accommodation and support during the first week.",
    "No charge. All of Nino's services are free to the Student. Nino receives a referral fee from partner schools, and this fee does not change the prices the Student pays.",
    "Transparency. Nino discloses that it is paid by partner schools and undertakes that its recommendations are based only on the Student's needs, budget and goals.",
    "Freedom of choice. The Student is free to choose any school, or none, and may withdraw from Nino's services at any time without obligation.",
    "Authorisation. The Student authorises Nino to send their profile (first name, nationality, age, intended licence, budget and verification status) only to schools the Student approves, and to share their contact details with a school once it has signed Nino's referral agreement.",
    "Passport. The Student's passport image is stored privately and securely for identity verification only, and is not sent to schools without the Student's consent.",
    "Accurate information. The Student confirms that all information and documents provided are true and their own. Nino may stop providing services if false information is provided.",
    "Commitment. The Student confirms that they intend to enrol and are financially ready before their file is sent to schools, and accepts that repeated withdrawal after files are sent may end Nino's services.",
    "Payments. The Student pays tuition and accommodation directly to the school or provider only. Nino never collects tuition from students; any request to pay tuition to Nino does not come from Nino.",
    "Prices. Prices and durations in the Pilot Plan are estimates and may change by school and exchange rate. The Student should confirm the final cost in writing with the school before paying.",
    "No guarantees. Nino does not guarantee admission, a visa, a medical certificate, a licence, a training duration or employment, which depend on the school, the authorities, the weather and the Student's own performance.",
    "School responsibility. Training quality, safety and refund policies are governed by the Student's contract with the school. Nino will assist the Student in raising any concern with the school.",
    "Referral recognition. Schools Nino introduces the Student to are Nino referrals for 24 months. If the Student enrols at one of them in that period, they will inform Nino and quote their file number. The Student is never charged for this.",
    "Data protection. Nino processes the Student's personal information in line with the Protection of Personal Information Act 4 of 2013 (POPIA). The Student may access, correct or request deletion of their information at any time.",
    "Communication. The Student agrees that Nino may contact them by email or phone about their application, and may opt out of non-essential messages at any time.",
    "Minors. If the Student is under 18, a parent or guardian signs this agreement on their behalf and confirms they have read its terms.",
    "Liability. Nino is not liable for the acts of schools or other third parties, or for any indirect loss.",
    "Complaints. The Student may raise any complaint with Nino, which will respond within 7 working days.",
    "Termination. The Student may end this agreement at any time by message to Nino. Nino may end it if its terms are breached.",
    "Electronic signature and governing law. This agreement is signed electronically and is valid under the Electronic Communications and Transactions Act 25 of 2002. It is governed by the laws of the Republic of South Africa.",
  ];
}

function studentClausesV1(lang: "ar" | "en", o: { name: string; referenceCode: string }) {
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
    version: isV2(plan.studentSignedAt) ? STUDENT_AGREEMENT_VERSION_V2 : STUDENT_AGREEMENT_VERSION,
    lang,
    referenceCode,
    studentName: plan.studentName,
    clauses: studentClauses(lang, { name: plan.studentName, referenceCode }, plan.studentSignedAt),
    signerName: plan.studentSignedName ?? "",
    relation: plan.studentSignedRelation === "parent" ? "parent" : "student",
    signedAt: plan.studentSignedAt,
    signerIp: plan.studentSignedIp,
    signatureSha256: sha256(plan.studentSignaturePng),
  };
}
