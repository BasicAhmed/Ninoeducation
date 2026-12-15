import path from "path";
import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import "./AgreementPdf"; // registers the fonts

// Commission invoice to a flight school. English (schools are in South
// Africa). Bank details come from NINO_BANK_DETAILS so they never live in code.

const root = process.cwd();
const C = { orange: "#fe5200", ink: "#0b0d0f", cream: "#f6f4f1", line: "#e6e1da", muted: "#6b6f73" };
const s = StyleSheet.create({
  page: { fontFamily: ["PlexLatin", "Plex"] as unknown as string, fontSize: 10, color: C.ink, padding: 44, lineHeight: 1.45 },
  label: { fontSize: 7.5, color: C.muted, letterSpacing: 1 },
  cell: { paddingVertical: 8, paddingHorizontal: 10 },
});

export type InvoiceData = {
  number: string;
  issuedAt: string;
  dueAt: string;
  schoolName: string;
  schoolEmail: string | null;
  studentName: string;
  referenceCode: string | null;
  firstTuitionUsd: number;
  commissionPct: number;
  amountUsd: number;
  paid: boolean;
};

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

function Invoice({ d }: { d: InvoiceData }) {
  const bank = (process.env.NINO_BANK_DETAILS || "Bank details will be sent separately by Nino Education.").split(/\\n|\n/);
  return (
    <Document title={`Invoice ${d.number}`} author="Nino Education">
      <Page size="A4" style={s.page}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image src={path.join(root, "lib/pdf/assets/icon-color.png")} style={{ width: 28, height: 28 }} />
            <Text style={{ fontSize: 12, fontWeight: 700 }}>Nino Education</Text>
          </View>
          <View>
            <Text style={{ fontSize: 22, fontWeight: 700, textAlign: "right" }}>INVOICE</Text>
            <Text style={{ color: C.muted, textAlign: "right" }}>{d.number}</Text>
          </View>
        </View>

        {d.paid && (
          <Text style={{ marginTop: 14, alignSelf: "flex-end", color: "#15803d", borderWidth: 1.5, borderColor: "#15803d", borderRadius: 4, paddingHorizontal: 8, paddingVertical: 2, fontWeight: 700 }}>
            PAID
          </Text>
        )}

        <View style={{ flexDirection: "row", marginTop: 26, gap: 20 }}>
          <View style={{ flex: 1 }}>
            <Text style={s.label}>BILL TO</Text>
            <Text style={{ fontWeight: 700, marginTop: 3 }}>{d.schoolName}</Text>
            {d.schoolEmail && <Text style={{ color: C.muted }}>{d.schoolEmail}</Text>}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.label}>ISSUED</Text>
            <Text style={{ marginTop: 3 }}>{day(d.issuedAt)}</Text>
            <Text style={[s.label, { marginTop: 8 }]}>DUE</Text>
            <Text style={{ marginTop: 3, fontWeight: 700 }}>{day(d.dueAt)}</Text>
          </View>
        </View>

        <View style={{ marginTop: 26, borderWidth: 1, borderColor: C.line, borderRadius: 8 }}>
          <View style={{ flexDirection: "row", backgroundColor: C.ink, borderTopLeftRadius: 8, borderTopRightRadius: 8 }}>
            <Text style={[s.cell, { flex: 3, color: "#fff", fontWeight: 700 }]}>Description</Text>
            <Text style={[s.cell, { flex: 1, color: "#fff", fontWeight: 700, textAlign: "right" }]}>Amount</Text>
          </View>
          <View style={{ flexDirection: "row" }}>
            <View style={[s.cell, { flex: 3 }]}>
              <Text style={{ fontWeight: 700 }}>Student referral commission</Text>
              <Text style={{ color: C.muted }}>
                {d.studentName}
                {d.referenceCode ? ` · Nino ref ${d.referenceCode}` : ""}
              </Text>
              <Text style={{ color: C.muted }}>
                {d.commissionPct}% of first tuition payment {usd(d.firstTuitionUsd)} (registration deposit excluded), per the signed referral agreement.
              </Text>
            </View>
            <Text style={[s.cell, { flex: 1, textAlign: "right" }]}>{usd(d.amountUsd)}</Text>
          </View>
          <View style={{ flexDirection: "row", borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.cream }}>
            <Text style={[s.cell, { flex: 3, fontWeight: 700 }]}>Total due (USD)</Text>
            <Text style={[s.cell, { flex: 1, textAlign: "right", fontWeight: 700, color: C.orange, fontSize: 13 }]}>{usd(d.amountUsd)}</Text>
          </View>
        </View>

        <View style={{ marginTop: 22, backgroundColor: C.cream, borderRadius: 8, padding: 12 }}>
          <Text style={s.label}>PAYMENT DETAILS</Text>
          {bank.map((l, i) => (
            <Text key={i} style={{ marginTop: i ? 0 : 4 }}>
              {l}
            </Text>
          ))}
          <Text style={{ marginTop: 6, color: C.muted }}>Please use {d.number} as the payment reference. Payable in USD or the ZAR equivalent on the payment date.</Text>
        </View>

        <Text style={{ position: "absolute", bottom: 26, left: 44, right: 44, fontSize: 7.5, color: C.muted, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 6 }} fixed>
          Nino Education · ninoeducation.com · Commission applies only to the first tuition payment of students referred by Nino, never to registration deposits.
        </Text>
      </Page>
    </Document>
  );
}

export function renderInvoicePdf(d: InvoiceData) {
  return renderToBuffer(<Invoice d={d} />);
}
