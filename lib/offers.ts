// Nino's offers, in one place so the site, the AI advisor, the apply form
// and the plan page all apply exactly the same rules.

/** Free for every Nino student, from every country. */
export const FREE_SERVICES = {
  ar: ["استقبال من المطار عند الوصول", "توصيل للمطار عند المغادرة", "شريحة اتصال (SIM) جنوب أفريقية", "مساعدة في إيجاد السكن", "دعم بعد الوصول: البنك، المواصلات، الأسبوع الأول"],
  en: ["Airport pickup when you arrive", "Airport drop-off when you leave", "A South African SIM card", "Help finding accommodation", "Arrival support: bank, transport, your first week"],
};

/** Egypt offer: students living in Egypt (any nationality) who register through Nino → first month's accommodation free. */
export const EGYPT_OFFER = {
  country: "EG", // country of residence, not nationality
  // PPL or CPL programmes only (CPL with instrument rating counts as CPL).
  goals: ["PPL", "CPL", "CPL_IR"] as string[],
  title: { ar: "عرض خاص للمقيمين في مصر", en: "Special offer for students living in Egypt" },
  headline: { ar: "الشهر الأول سكن مجاني", en: "First month's accommodation free" },
  short: {
    ar: "سجّل عبر نينو واحصل على الشهر الأول سكن مجانًا، بالإضافة إلى الاستقبال والتوصيل من وإلى المطار وشريحة الاتصال.",
    en: "Register through Nino and get your first month's accommodation free, plus airport pickup and drop-off and a SIM card.",
  },
  terms: {
    ar: [
      "للطلاب المقيمين في مصر وقت التسجيل، من أي جنسية (مصريين، سودانيين، وغيرهم). قد يُطلب إثبات الإقامة.",
      "لبرامج PPL أو CPL فقط (لا يشمل ATPL أو تقييمات منفصلة فقط).",
      "في مدارس الطيران المشاركة في العرض فقط.",
      "التسجيل وإرسال الملف عبر نينو (خطة طيار، جواز موثّق، اتفاقية موقّعة، إقرار الجدية).",
      "يُفعّل بعد تسجيل الطالب في المدرسة ودفع أول قسط دراسي.",
      "السكن المجاني: الشهر الأول في سكن يرشحه نينو، بقيمة سكن طلابي عادي. لا يُستبدل نقدًا.",
      "لا يُجمع مع عروض أخرى. يحق لنينو تعديل العرض أو إيقافه في أي وقت دون أثر على الطلاب المسجلين مسبقًا.",
    ],
    en: [
      "For students living in Egypt when they register, of any nationality (Egyptian, Sudanese and others). Proof of residence may be requested.",
      "PPL or CPL programmes only (not ATPL or standalone ratings).",
      "At participating flight schools only.",
      "Registered and sent through Nino (Pilot Plan, verified passport, signed agreement, seriousness declaration).",
      "Activated once the student enrols at the school and pays the first tuition instalment.",
      "Free accommodation: the first month in housing arranged by Nino, at a standard student-housing level. No cash alternative.",
      "Can't be combined with other offers. Nino may change or end the offer at any time without affecting students already registered.",
    ],
  },
};

export type OfferCheck = {
  applies: boolean; // lives in Egypt (or Egyptian, residence unknown)
  eligible: boolean; // every condition met so far
  items: { ok: boolean | null; ar: string; en: string }[]; // null = not decided yet
};

/**
 * Where a student stands on the Egypt offer. `goal` uses advisor values
 * (PPL, CPL, CPL_IR, ATPL_INTEGRATED, undecided) or apply-form values
 * (PPL, CPL, IR, ME, ATPL_THEORY).
 */
export function egyptOfferCheck(x: {
  residence?: string | null; // country the student lives in now
  country?: string | null; // nationality, used only when residence isn't known yet
  goal?: string | null;
  schools: { slug: string; offerEligible: boolean }[]; // the student's chosen/plan schools (empty = not chosen yet)
  eligibleSchoolNames?: string[];
  passportVerified?: boolean;
  sentThroughNino?: boolean;
  stage?: "apply" | "plan";
}): OfferCheck {
  const lives = x.residence ? x.residence === EGYPT_OFFER.country : null;
  // Show it to anyone living in Egypt; and to Egyptians whose residence we don't know yet.
  if (lives === false || (lives === null && x.country !== EGYPT_OFFER.country)) return { applies: false, eligible: false, items: [] };
  const goalOk = x.goal ? EGYPT_OFFER.goals.includes(x.goal) : null;
  const anyEligible = x.schools.some((s) => s.offerEligible);
  const schoolOk = x.schools.length ? anyEligible : null;
  const names = x.eligibleSchoolNames?.length ? x.eligibleSchoolNames.join("، ") : "";
  const namesEn = x.eligibleSchoolNames?.length ? x.eligibleSchoolNames.join(", ") : "";
  const items: OfferCheck["items"] = [
    lives
      ? { ok: true, ar: "مقيم في مصر", en: "Living in Egypt" }
      : { ok: null, ar: "تأكيد أنك مقيم في مصر حاليًا", en: "Confirm you currently live in Egypt" },
    {
      ok: goalOk,
      ar: goalOk === false ? "اختر برنامج PPL أو CPL (العرض لا يشمل البرامج الأخرى)" : "برنامج PPL أو CPL",
      en: goalOk === false ? "Choose a PPL or CPL programme (other programmes aren't included)" : "A PPL or CPL programme",
    },
    {
      ok: schoolOk,
      ar:
        schoolOk === false
          ? `اختر مدرسة مشاركة في العرض${names ? `: ${names}` : ""}`
          : schoolOk
            ? "مدرسة مشاركة في العرض"
            : `مدرسة مشاركة في العرض${names ? ` (${names})` : ""}`,
      en:
        schoolOk === false
          ? `Pick a participating school${namesEn ? `: ${namesEn}` : ""}`
          : schoolOk
            ? "A participating school"
            : `A participating school${namesEn ? ` (${namesEn})` : ""}`,
    },
  ];
  if (x.stage === "plan") {
    items.push(
      { ok: Boolean(x.passportVerified), ar: "توثيق الجواز على صفحة خطتك", en: "Verify your passport on your plan page" },
      { ok: Boolean(x.sentThroughNino), ar: "إرسال ملفك للمدرسة عبر نينو", en: "Send your file to the school through Nino" },
      { ok: null, ar: "التسجيل في المدرسة ودفع أول قسط (يُفعّل العرض)", en: "Enrol and pay the first instalment (activates the offer)" },
    );
  } else {
    items.push({ ok: null, ar: "إكمال التسجيل عبر نينو حتى التحاقك بالمدرسة", en: "Complete your registration through Nino until you enrol" });
  }
  const eligible = items.every((i) => i.ok !== false) && goalOk !== null && lives === true;
  return { applies: true, eligible, items };
}
