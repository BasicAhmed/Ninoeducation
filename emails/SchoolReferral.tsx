import { Button, Hr, Section, Text } from "@react-email/components";
import { EmailLayout, COLORS } from "./EmailLayout";
import { SITE_URL } from "@/lib/constants";

// Sent to a flight school's admissions inbox. Always English (schools'
// working language). Shows everything the school needs to judge the
// student EXCEPT how to contact them: contact details are released
// only after the school accepts the referral terms on its private page.

export type ReferralFacts = {
  referenceCode: string;
  firstName: string;
  nationality: string;
  age: number | null;
  goal: string;
  currentLevel: string;
  budget: string;
  funding: string;
  english: string;
  medical: string;
  start: string;
  accommodation: string;
  readiness: number;
  passportVerified: boolean;
  passportValidUntil: string | null;
  studentSignedAt?: string | null;
  commitmentAt?: string | null;
};

export function schoolReferralSubject(f: ReferralFacts, schoolName: string) {
  return `New verified student for ${schoolName}: ${f.firstName}, ${f.nationality} — ${f.goal} (${f.referenceCode})`;
}

export function SchoolReferralEmail({
  schoolName,
  facts,
  commissionPct,
  token,
  reminder = false,
}: {
  schoolName: string;
  facts: ReferralFacts;
  commissionPct: number;
  token: string;
  reminder?: boolean;
}) {
  const url = `${SITE_URL}/r/${token}`;
  const rows: [string, string][] = [
    ["Reference", facts.referenceCode],
    ["Student", facts.firstName],
    ["Nationality", facts.nationality],
    ["Age", facts.age ? String(facts.age) : "—"],
    ["Programme", facts.goal],
    ["Current level", facts.currentLevel],
    ["Training budget", facts.budget],
    ["Funding", facts.funding],
    ["English", facts.english],
    ["Medical (self-reported)", facts.medical],
    ["Wants to start", facts.start],
    ["Needs accommodation", facts.accommodation],
    [
      "Passport",
      facts.passportVerified
        ? `Verified by Nino ✓${facts.passportValidUntil ? ` (valid until ${facts.passportValidUntil})` : ""}`
        : "Not yet verified",
    ],
    ["Student agreement", facts.studentSignedAt ? `Signed with Nino ✓ (${facts.studentSignedAt.slice(0, 10)})` : "—"],
    ...(facts.commitmentAt
      ? ([["Seriousness declaration", `Funds for deposit + first tuition available now; ready to enrol on the stated date; replies within 48 h ✓ (${facts.commitmentAt.slice(0, 10)})`]] as [string, string][])
      : []),
    ["Nino readiness score", `${facts.readiness}/100`],
  ];

  return (
    <EmailLayout lang="en" previewText={`${facts.firstName} from ${facts.nationality} wants to train with ${schoolName}.`} footerNote="Nino Education · Student referrals for South African flight schools · ninoeducation.com">
      {reminder ? (
        <Text style={{ fontSize: "12px", color: COLORS.orange, fontWeight: 700, margin: "0 0 8px" }}>REMINDER — awaiting your response</Text>
      ) : null}
      <Text style={{ fontSize: "20px", fontWeight: 700, color: COLORS.ink, margin: "0 0 8px" }}>A verified student has chosen {schoolName}</Text>
      <Text style={{ fontSize: "14px", color: "rgba(11,13,15,0.7)", lineHeight: "1.6", margin: "0 0 20px" }}>
        {facts.firstName} built a training plan with Nino Education and selected your school. Their profile and documents have been checked by
        our team. Contact details are released on your private referral page once you sign the referral agreement (summary below).
      </Text>

      <Section style={{ border: "1px solid #e6e1da", borderRadius: "12px", padding: "8px 16px" }}>
        {rows.map(([k, v]) => (
          <table key={k} width="100%" style={{ borderBottom: "1px solid #f0ece6" }}>
            <tbody>
              <tr>
                <td style={{ fontSize: "12px", color: "rgba(11,13,15,0.55)", padding: "7px 0", width: "45%" }}>{k}</td>
                <td style={{ fontSize: "13px", color: COLORS.ink, fontWeight: 600, padding: "7px 0" }}>{v}</td>
              </tr>
            </tbody>
          </table>
        ))}
      </Section>

      <Section style={{ backgroundColor: COLORS.cream, borderRadius: "12px", padding: "16px", marginTop: "20px" }}>
        <Text style={{ fontSize: "13px", fontWeight: 700, color: COLORS.ink, margin: "0 0 6px" }}>Referral terms</Text>
        <Text style={{ fontSize: "13px", color: "rgba(11,13,15,0.75)", lineHeight: "1.6", margin: 0 }}>
          Referral fee for this student: <strong style={{ color: COLORS.orange }}>{commissionPct}% of the first tuition payment</strong> (excluding
          any registration or application deposit), payable to Nino Education within 30 days of that payment. The fee applies if this student
          enrols at your school within 24 months of this referral ({facts.referenceCode}), whether they contact you through Nino or directly.
          No fee is due if the student does not enrol.
        </Text>
      </Section>

      <Section style={{ textAlign: "center", margin: "24px 0 6px" }}>
        <Button href={url} style={{ backgroundColor: COLORS.orange, color: "#fff", borderRadius: "999px", padding: "14px 28px", fontSize: "15px", fontWeight: 700 }}>
          Review &amp; sign
        </Button>
      </Section>
      <Text style={{ fontSize: "12px", color: "rgba(11,13,15,0.5)", textAlign: "center", margin: "6px 0 0" }}>
        Sign the referral agreement online to get contact details, or ask for more information.
      </Text>
      <Hr style={{ borderColor: "rgba(11,13,15,0.1)", margin: "20px 0 0" }} />
    </EmailLayout>
  );
}
