import { Button, Section, Text } from "@react-email/components";
import { EmailLayout, COLORS } from "./EmailLayout";

// Short student-facing notices from the enrolment system (reminders,
// school responses). Copy is passed in already translated.
export function StudentNoticeEmail({
  lang,
  title,
  body,
  ctaUrl,
  ctaLabel,
}: {
  lang: "ar" | "en";
  title: string;
  body: string;
  ctaUrl: string;
  ctaLabel: string;
}) {
  return (
    <EmailLayout
      lang={lang}
      previewText={body.slice(0, 90)}
      footerNote={lang === "ar" ? "وصلك هذا الإيميل لأن لديك خطة طيار مع نينو إديوكيشن." : "You received this because you have a Pilot Plan with Nino Education."}
    >
      <Text style={{ fontSize: "20px", fontWeight: 700, color: COLORS.ink, margin: "0 0 8px" }}>{title}</Text>
      <Text style={{ fontSize: "14px", color: "rgba(11,13,15,0.72)", lineHeight: "1.7", margin: "0 0 20px", whiteSpace: "pre-line" }}>{body}</Text>
      <Section style={{ textAlign: "center" }}>
        <Button href={ctaUrl} style={{ backgroundColor: COLORS.orange, color: "#fff", borderRadius: "999px", padding: "14px 28px", fontSize: "15px", fontWeight: 700 }}>
          {ctaLabel}
        </Button>
      </Section>
    </EmailLayout>
  );
}
