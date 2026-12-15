import { Button, Section, Text } from "@react-email/components";
import { EmailLayout, COLORS } from "./EmailLayout";

// One flexible admin notification for the AI enrolment system:
// new advisor lead, passport check, referral sent, school response.
export function AdvisorAdminAlertEmail({
  title,
  lines,
  ctaUrl,
  ctaLabel,
  lang = "ar",
}: {
  lang?: "ar" | "en";
  title: string;
  lines: [string, string][];
  ctaUrl?: string;
  ctaLabel?: string;
}) {
  return (
    <EmailLayout lang={lang} previewText={title} footerNote={lang === "ar" ? "تنبيه من نظام نينو الذكي" : "Nino Education · ninoeducation.com"}>
      <Text style={{ fontSize: "18px", fontWeight: 700, color: COLORS.ink, margin: "0 0 14px" }}>{title}</Text>
      {lines.map(([k, v]) => (
        <Text key={k} style={{ fontSize: "13px", color: COLORS.ink, margin: "0 0 6px", lineHeight: "1.6" }}>
          <span style={{ color: "rgba(11,13,15,0.55)" }}>{k}: </span>
          <strong>{v}</strong>
        </Text>
      ))}
      {ctaUrl ? (
        <Section style={{ textAlign: "center", marginTop: "20px" }}>
          <Button href={ctaUrl} style={{ backgroundColor: COLORS.orange, color: "#fff", borderRadius: "999px", padding: "12px 24px", fontSize: "14px", fontWeight: 700 }}>
            {ctaLabel ?? "فتح"}
          </Button>
        </Section>
      ) : null}
    </EmailLayout>
  );
}
