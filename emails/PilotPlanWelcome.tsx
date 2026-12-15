import { Button, Section, Text } from "@react-email/components";
import { EmailLayout, COLORS } from "./EmailLayout";
import { SITE_URL, WHATSAPP_NUMBER } from "@/lib/constants";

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
      "اختر المدارس، ونرسل ملفك الموثّق لها مباشرة.",
    ],
    cta: "افتح خطتي",
    human: "مستشار من فريقنا سيتواصل معك خلال 24 ساعة. تريد الحديث الآن؟",
    wa: "راسلنا على واتساب",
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
      "Choose your schools and we send them your verified profile.",
    ],
    cta: "Open my plan",
    human: "An advisor from our team will message you within 24 hours. Want to talk now?",
    wa: "Message us on WhatsApp",
    footer: "You received this email because you asked Nino's AI advisor for a Pilot Plan.",
  },
};

export const pilotPlanWelcomeSubject = (lang: "ar" | "en", name: string) => COPY[lang].subject(name.split(/\s+/)[0] || name);

export function PilotPlanWelcomeEmail({
  lang,
  name,
  planId,
  referenceCode,
}: {
  lang: "ar" | "en";
  name: string;
  planId: string;
  referenceCode: string | null;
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

      <Text style={{ fontSize: "13px", color: "rgba(11,13,15,0.6)", textAlign: "center", margin: "16px 0 6px" }}>{t.human}</Text>
      <Section style={{ textAlign: "center" }}>
        <Button
          href={`https://wa.me/${WHATSAPP_NUMBER}`}
          style={{ backgroundColor: "#25D366", color: "#fff", borderRadius: "999px", padding: "10px 22px", fontSize: "13px", fontWeight: 700 }}
        >
          {t.wa}
        </Button>
      </Section>
    </EmailLayout>
  );
}
