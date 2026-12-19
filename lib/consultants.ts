// Nino's aviation consultants. Students who had a call pick theirs when
// applying through the chat. To add someone, add a line here.
export const CONSULTANTS = [
  { id: "ahmed-osman", ar: "أحمد عثمان", en: "Ahmed Osman" },
  { id: "muhammad-yasir", ar: "محمد ياسر", en: "Muhammad Yasir" },
  { id: "ibrahim-hassan", ar: "إبراهيم حسن", en: "Ibrahim Hassan" },
  { id: "jasim-isam", ar: "جاسم عصام", en: "Jasim Isam" },
  { id: "muhannad-ali", ar: "مهند علي", en: "Muhannad Ali" },
  { id: "umar-amin", ar: "عمر أمين", en: "Umar Amin" },
  { id: "muhammad-ahmed", ar: "محمد أحمد", en: "Muhammad Ahmed" },
  { id: "abbas-ali", ar: "عباس علي", en: "Abbas Ali" },
] as const;

export type ConsultantId = (typeof CONSULTANTS)[number]["id"];

export function consultantName(id: string | undefined | null, lang: "ar" | "en") {
  const c = CONSULTANTS.find((x) => x.id === id);
  return c ? c[lang] : null;
}
