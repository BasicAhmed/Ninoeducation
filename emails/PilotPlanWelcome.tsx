import { Button, Section, Text } from "@react-email/components";
import { EmailLayout, COLORS } from "./EmailLayout";
import { SITE_URL } from "@/lib/constants";

const COPY = {
  ar: {
    subject: (n: string) => `خطة الطيار الخاصة بك جاهزة يا ${n} ✈️`,
    preview: "المدارس المناسبة لك، ميزانيتك الكاملة، وخطواتك القادمة — مرفقة PDF.",
    hi: (n: string) => `أهلًا ${n}، خطتك جاهزة!`,
    body: "أرفقنا لك خطة الطيار الخاصة بك كملف PDF: المدارس التي تناسب ميزانيتك وهدفك، التكلفة الكاملة، والجدول الزمني حتى رخصة الطيار التجاري. شاركها مع أهلك.",
    ref: "رقم رحلتك",
    stepsTitle: "خطوتك القادمة لتصل للمدارس",
    steps: [
      "افتح خطتك وارفع صورة جواز السفر (صفحة البيانات).",
      "نتحقق منه تلقائيًا خلال دقيقة.",
      "وقّع اتفاقيتك واختر المدارس، ونرسل ملفك الموثّق لها مباشرة. وستصلك رسالة عند كل خطوة.",
    ],
    cta: "افتح خطتي",
    details: "بياناتك",
    detailsNote: "إذا كان هناك خطأ، صححه في المحادثة مع نينو.",
    prices: "أسعار مدارس الطيران — محدّثة تلقائيًا",
    pricesNote: (d: string) => `أسعار التدريب من قاعدة بياناتنا اليوم (${d}). ★ = مدارس خطتك.`,
    school: "المدرسة",
    price: "رسوم التدريب",
    months: "شهر",
    human: "مستشار من فريقنا يتابع معك خلال 24 ساعة، ونينو الذكي متاح لأسئلتك في أي وقت على صفحة خطتك.",
    footer: "وصلك هذا الإيميل لأنك طلبت خطة طيار من مستشار نينو الذكي.",
  },
  en: {
    subject: (n: string) => `Your Pilot Plan is ready, ${n} ✈️`,
    preview: "Your matched schools, full budget and next steps — PDF attached.",
    hi: (n: string) => `Hi ${n}, your plan is ready!`,
    body: "Your personal Pilot Plan is attached as a PDF: the schools that fit your budget and goal, the full cost, and your timeline to a Commercial Pilot Licence. Share it with your family.",
    ref: "Your flight number",
    stepsTitle: "Your next step to reach schools",
    steps: [
      "Open your plan and upload your passport photo page.",
      "We verify it automatically in about a minute.",
      "Sign your agreement and choose your schools; we send them your verified profile. You'll get an update at every step.",
    ],
    cta: "Open my plan",
    details: "Your details",
    detailsNote: "If anything is wrong, correct it in the chat with Nino.",
    prices: "Flight school prices — updated automatically",
    pricesNote: (d: string) => `Training fees from our database today (${d}). ★ = schools in your plan.`,
    school: "School",
    price: "Training fees",
    months: "months",
    human: "An advisor from our team will follow up within 24 hours, and Nino AI is on your plan page for questions anytime.",
    footer: "You received this email because you asked Nino's AI advisor for a Pilot Plan.",
  },
};

export const pilotPlanWelcomeSubject = (lang: "ar" | "en", name: string) => COPY[lang].subject(name.split(/\s+/)[0] || name);

export function PilotPlanWelcomeEmail({
  lang,
  name,
  planId,
  referenceCode,
  details = [],
  prices = [],
}: {
  lang: "ar" | "en";
  name: string;
  planId: string;
  referenceCode: string | null;
  details?: [string, string][];
  prices?: { name: string; city: string; range: string; months: string; matched: boolean }[];
}) {
  const t = COPY[lang];
  const first = name.split(/\s+/)[0] || name;
  const url = `${SITE_URL}/plan/${planId}`;
  return (
    <EmailLayout lang={lang} previewText={t.preview} footerNote={t.footer}>
      <Text style={{ fontSize: "20px", fontWeight: 700, color: COLORS.ink, margin: "0 0 8px" }}>{t.hi(first)}</Text>
      <Text style={{ fontSize: "14px", color: "rgba(11,13,15,0.7)", lineHeight: "1.7", margin: "0 0 20px" }}>{t.body}</Text>

      {referenceCode ? (
        <Section style={{ backgroundColor: COLORS.ink, borderRadius: "12px", padding: "16px", textAlign: "center", marginBottom: "20px" }}>
          <Text style={{ fontSize: "11px", color: "rgba(255,255,255,0.5)", margin: "0 0 4px" }}>{t.ref}</Text>
          <Text dir="ltr" style={{ fontSize: "22px", fontWeight: 700, color: COLORS.orange, margin: 0, fontFamily: "monospace" }}>
            {referenceCode}
          </Text>
        </Section>
      ) : null}

      {details.length > 0 && (
        <Section style={{ border: "1px solid #e6e1da", borderRadius: "12px", padding: "6px 14px", marginBottom: "20px" }}>
          <Text style={{ fontSize: "14px", fontWeight: 700, color: COLORS.ink, margin: "8px 0 4px" }}>{t.details}</Text>
          {details.map(([k, v]) => (
            <table key={k} width="100%" style={{ borderBottom: "1px solid #f0ece6" }}>
              <tbody>
                <tr>
                  <td style={{ fontSize: "12px", color: "rgba(11,13,15,0.55)", padding: "6px 0", width: "40%" }}>{k}</td>
                  <td style={{ fontSize: "13px", color: COLORS.ink, fontWeight: 600, padding: "6px 0" }}>{v}</td>
                </tr>
              </tbody>
            </table>
          ))}
          <Text style={{ fontSize: "11px", color: "rgba(11,13,15,0.5)", margin: "6px 0 8px" }}>{t.detailsNote}</Text>
        </Section>
      )}

      {prices.length > 0 && (
        <Section style={{ marginBottom: "20px" }}>
          <Text style={{ fontSize: "14px", fontWeight: 700, color: COLORS.ink, margin: "0 0 4px" }}>{t.prices}</Text>
          <Text style={{ fontSize: "11px", color: "rgba(11,13,15,0.5)", margin: "0 0 8px" }}>
            {t.pricesNote(new Date().toISOString().slice(0, 10))}
          </Text>
          <table width="100%" cellPadding={0} cellSpacing={0} style={{ border: "1px solid #e6e1da", borderRadius: "12px" }}>
            <tbody>
              {prices.map((s) => (
                <tr key={s.name} style={{ backgroundColor: s.matched ? "#fff4ee" : "#ffffff" }}>
                  <td style={{ fontSize: "12px", padding: "7px 10px", borderBottom: "1px solid #f0ece6", color: COLORS.ink }}>
                    {s.matched ? "★ " : ""}
                    <strong>{s.name}</strong>
                    <br />
                    <span style={{ color: "rgba(11,13,15,0.55)" }}>
                      {s.city} · {s.months} {t.months}
                    </span>
                  </td>
                  <td dir="ltr" style={{ fontSize: "12px", padding: "7px 10px", borderBottom: "1px solid #f0ece6", color: COLORS.orange, fontWeight: 700, whiteSpace: "nowrap" }}>
                    {s.range}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      )}

      <Text style={{ fontSize: "15px", fontWeight: 700, color: COLORS.ink, margin: "0 0 8px" }}>{t.stepsTitle}</Text>
      {t.steps.map((s, i) => (
        <Text key={i} style={{ fontSize: "14px", color: "rgba(11,13,15,0.75)", margin: "0 0 6px", lineHeight: "1.6" }}>
          <span style={{ color: COLORS.orange, fontWeight: 700 }}>{i + 1}. </span>
          {s}
        </Text>
      ))}

      <Section style={{ textAlign: "center", margin: "24px 0 8px" }}>
        <Button
          href={url}
          style={{ backgroundColor: COLORS.orange, color: "#fff", borderRadius: "999px", padding: "14px 28px", fontSize: "15px", fontWeight: 700 }}
        >
          {t.cta}
        </Button>
      </Section>

      <Text style={{ fontSize: "13px", color: "rgba(11,13,15,0.6)", textAlign: "center", margin: "16px 0 0" }}>{t.human}</Text>
    </EmailLayout>
  );
}
