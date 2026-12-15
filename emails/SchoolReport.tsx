import { Button, Hr, Link, Section, Text } from "@react-email/components";
import { EmailLayout, COLORS } from "./EmailLayout";

// Emails to flight schools that carry demand numbers: the monthly
// report and admin campaigns. Always English. Every one ends with the
// school's private portal link (view stats, update fees/intake/contact)
// and a one-click unsubscribe.

export type ReportNumbers = {
  profileViews: number;
  matched: number;
  inPlans: number;
  verifiedInterested: number;
  referrals: number;
  enrolled: number;
  countries: string[]; // display names
};

export type MarketNumbers = { students: number; verified: number; avgBudget: number | null; cplShare: number; topCountries: string[] };

const muted = "rgba(11,13,15,0.62)";

function Stat({ n, label }: { n: number | string; label: string }) {
  return (
    <td style={{ width: "33%", padding: "10px 4px", textAlign: "center", backgroundColor: COLORS.cream, borderRadius: "12px" }}>
      <div style={{ fontSize: "24px", fontWeight: 700, color: COLORS.ink }}>{n}</div>
      <div style={{ fontSize: "11px", color: muted, marginTop: "2px" }}>{label}</div>
    </td>
  );
}

export function SchoolReportEmail({
  schoolName,
  heading,
  intro,
  body,
  period,
  stats,
  market,
  portalUrl,
  unsubscribeUrl,
  ctaLabel = "Open your school dashboard",
  staleNote,
}: {
  schoolName: string;
  heading: string;
  intro?: string;
  body?: string; // free text (campaigns); paragraphs separated by blank lines
  period?: string;
  stats?: ReportNumbers;
  market?: MarketNumbers;
  portalUrl: string;
  unsubscribeUrl: string;
  ctaLabel?: string;
  staleNote?: string;
}) {
  return (
    <EmailLayout
      lang="en"
      previewText={intro ?? heading}
      footerNote={`Sent to ${schoolName} by Nino Education, the free enrolment service connecting international students with SACAA flight schools.`}
    >
      <Text style={{ fontSize: "12px", color: COLORS.orange, fontWeight: 700, margin: "0 0 6px", textTransform: "uppercase", letterSpacing: "0.06em" }}>
        {schoolName}
        {period ? ` · ${period}` : ""}
      </Text>
      <Text style={{ fontSize: "20px", fontWeight: 700, color: COLORS.ink, margin: "0 0 10px" }}>{heading}</Text>
      {intro && <Text style={{ fontSize: "14px", color: muted, lineHeight: "1.7", margin: "0 0 16px" }}>{intro}</Text>}

      {stats && (
        <Section>
          <table width="100%" cellPadding={0} cellSpacing={6} style={{ borderCollapse: "separate" }}>
            <tbody>
              <tr>
                <Stat n={stats.profileViews} label="Profile views" />
                <Stat n={stats.matched} label="AI advisor matches" />
                <Stat n={stats.inPlans} label="Pilot Plans shortlisted" />
              </tr>
              <tr>
                <Stat n={stats.verifiedInterested} label="Passport-verified students" />
                <Stat n={stats.referrals} label="Referrals sent to you" />
                <Stat n={stats.enrolled} label="Enrolled" />
              </tr>
            </tbody>
          </table>
          {stats.countries.length > 0 && (
            <Text style={{ fontSize: "13px", color: muted, margin: "8px 0 0" }}>Interested students came from: {stats.countries.join(", ")}.</Text>
          )}
        </Section>
      )}

      {body &&
        body
          .split(/\n\s*\n/)
          .filter(Boolean)
          .map((p, i) => (
            <Text key={i} style={{ fontSize: "14px", color: COLORS.ink, lineHeight: "1.7", margin: "0 0 12px", whiteSpace: "pre-line" }}>
              {p}
            </Text>
          ))}

      {market && market.students > 0 && (
        <Section style={{ marginTop: "12px", padding: "14px 16px", backgroundColor: COLORS.cream, borderRadius: "12px" }}>
          <Text style={{ fontSize: "13px", fontWeight: 700, margin: "0 0 4px", color: COLORS.ink }}>Across all schools on Nino</Text>
          <Text style={{ fontSize: "13px", color: muted, margin: 0, lineHeight: "1.7" }}>
            {market.students} students built a Pilot Plan
            {market.verified ? `, ${market.verified} with a verified passport` : ""}. {market.cplShare}% are aiming for a full CPL
            {market.avgBudget ? `, average training budget $${market.avgBudget.toLocaleString("en-US")}` : ""}.
            {market.topCountries.length ? ` Top nationalities: ${market.topCountries.join(", ")}.` : ""}
          </Text>
        </Section>
      )}

      {staleNote && (
        <Text style={{ fontSize: "13px", color: "#9a3412", backgroundColor: "#fff7ed", padding: "10px 14px", borderRadius: "10px", margin: "16px 0 0" }}>{staleNote}</Text>
      )}

      <Section style={{ textAlign: "center", marginTop: "22px" }}>
        <Button href={portalUrl} style={{ backgroundColor: COLORS.orange, color: "#fff", borderRadius: "999px", padding: "14px 28px", fontSize: "15px", fontWeight: 700 }}>
          {ctaLabel}
        </Button>
      </Section>
      <Text style={{ fontSize: "12px", color: muted, textAlign: "center", margin: "10px 0 0" }}>
        Keep your fees, next intake and admissions email up to date there; students see changes immediately.
      </Text>
      <Hr style={{ borderColor: "rgba(11,13,15,0.08)", margin: "20px 0 10px" }} />
      <Text style={{ fontSize: "11px", color: "rgba(11,13,15,0.4)", textAlign: "center", margin: 0 }}>
        Not the right inbox? Reply to this email.{" "}
        <Link href={unsubscribeUrl} style={{ color: "rgba(11,13,15,0.5)" }}>
          Unsubscribe from reports
        </Link>
      </Text>
    </EmailLayout>
  );
}
