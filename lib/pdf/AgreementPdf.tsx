import path from "path";
import { Document, Font, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import type { SignatureRecord } from "@/lib/advisor/agreement";

// Signed agreements (school referral agreement, student representation
// agreement) as PDFs. Arabic or English; one signer plus Nino as issuer.

const root = process.cwd();
Font.register({
  family: "PlexLatin",
  fonts: [
    { src: path.join(root, "lib/pdf/fonts/ibm-plex-sans-arabic-latin-400-normal.woff"), fontWeight: 400 },
    { src: path.join(root, "lib/pdf/fonts/ibm-plex-sans-arabic-latin-700-normal.woff"), fontWeight: 700 },
  ],
});
Font.register({
  family: "Plex",
  fonts: [
    { src: path.join(root, "lib/pdf/fonts/ibm-plex-sans-arabic-arabic-400-normal.woff"), fontWeight: 400 },
    { src: path.join(root, "lib/pdf/fonts/ibm-plex-sans-arabic-arabic-700-normal.woff"), fontWeight: 700 },
  ],
});
Font.registerHyphenationCallback((w) => [w]);

const C = { orange: "#fe5200", ink: "#0b0d0f", cream: "#f6f4f1", line: "#e6e1da", muted: "#6b6f73" };

const s = StyleSheet.create({
  page: { fontFamily: ["PlexLatin", "Plex"] as unknown as string, fontSize: 9.5, color: C.ink, padding: 40, paddingBottom: 54, lineHeight: 1.45 },
  label: { fontSize: 7.5, color: C.muted, letterSpacing: 1 },
  footer: { position: "absolute", bottom: 22, left: 40, right: 40, fontSize: 7, color: C.muted, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 5 },
});

export type SignedDoc = {
  lang: "ar" | "en";
  title: string;
  subtitle: string;
  documentId: string;
  clauses: string[];
  signerLabel: string;
  signerLines: string[]; // name first
  signaturePng: string;
  signedAt: string;
  signerIp: string | null;
  version: string;
  signatureSha256: string;
  hash: string;
};

const L = {
  en: { issued: "Issued by", record: "ELECTRONIC SIGNATURE RECORD", signed: "Signed", ip: "Signer IP address", version: "Agreement version", sigHash: "Signature image SHA-256", fp: "Document fingerprint (SHA-256)", note: "Signed electronically by drawing a signature on Nino Education's secure page. The fingerprint covers the full wording, the parties, the time, the IP address and the signature image; any change produces a different fingerprint. Nino keeps the original record.", doc: "Document" },
  ar: { issued: "صادرة عن", record: "سجل التوقيع الإلكتروني", signed: "تاريخ التوقيع", ip: "عنوان IP للموقّع", version: "إصدار الاتفاقية", sigHash: "بصمة صورة التوقيع SHA-256", fp: "بصمة المستند SHA-256", note: "تم التوقيع إلكترونيًا برسم التوقيع على صفحة نينو إديوكيشن الآمنة. البصمة تشمل النص كاملًا والأطراف والوقت وعنوان IP وصورة التوقيع، وأي تغيير ينتج بصمة مختلفة. تحتفظ نينو بالسجل الأصلي.", doc: "مستند" },
};

function Doc({ d }: { d: SignedDoc }) {
  const ar = d.lang === "ar";
  const t = L[d.lang];
  const align = ar ? ("right" as const) : ("left" as const);
  const row = ar ? ("row-reverse" as const) : ("row" as const);
  return (
    <Document title={d.title} author="Nino Education">
      <Page size="A4" style={s.page}>
        <View style={{ flexDirection: row, justifyContent: "space-between", alignItems: "center" }}>
          <View style={{ flexDirection: row, alignItems: "center", gap: 8 }}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image src={path.join(root, "lib/pdf/assets/icon-color.png")} style={{ width: 26, height: 26 }} />
            <Text style={{ fontSize: 11, fontWeight: 700 }}>{ar ? "نينو إديوكيشن" : "Nino Education"}</Text>
          </View>
          <Text style={{ fontSize: 7.5, color: C.muted }}>
            {t.doc} {d.documentId.slice(0, 8).toUpperCase()}
          </Text>
        </View>

        <Text style={{ fontSize: 18, fontWeight: 700, marginTop: 20, lineHeight: 1.3, textAlign: align }}>{d.title}</Text>
        <Text style={{ color: C.muted, marginTop: 4, textAlign: align }}>{d.subtitle}</Text>

        <View style={{ marginTop: 14 }}>
          {d.clauses.map((c, i) => (
            <View key={i} style={{ flexDirection: row, marginBottom: 5, gap: 6 }}>
              <Text style={{ width: 14, fontWeight: 700, color: C.orange, textAlign: align }}>{i + 1}</Text>
              <Text style={{ flex: 1, textAlign: align }}>{c}</Text>
            </View>
          ))}
        </View>

        <View style={{ flexDirection: row, gap: 12, marginTop: 12 }} wrap={false}>
          <View style={{ flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 8, padding: 10 }}>
            <Text style={[s.label, { textAlign: align }]}>{d.signerLabel}</Text>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image src={d.signaturePng} style={{ height: 52, objectFit: "contain", marginVertical: 4 }} />
            <View style={{ borderTopWidth: 1, borderTopColor: C.ink, paddingTop: 3 }}>
              {d.signerLines.map((l, i) => (
                <Text key={i} style={{ fontWeight: i === 0 ? 700 : 400, color: i > 1 ? C.muted : C.ink, textAlign: align }}>
                  {l}
                </Text>
              ))}
            </View>
          </View>
          <View style={{ flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 8, padding: 10 }}>
            <Text style={[s.label, { textAlign: align }]}>{t.issued}</Text>
            <Text style={{ fontSize: 15, fontWeight: 700, color: C.orange, marginVertical: 18, textAlign: align }}>Nino Education</Text>
            <View style={{ borderTopWidth: 1, borderTopColor: C.ink, paddingTop: 3 }}>
              <Text style={{ fontWeight: 700, textAlign: align }}>Nino Education</Text>
              <Text style={{ color: C.muted, textAlign: align }}>ninoeducation.com</Text>
            </View>
          </View>
        </View>

        <View style={{ backgroundColor: C.cream, borderRadius: 8, padding: 10, marginTop: 10, fontSize: 8 }} wrap={false}>
          <Text style={[s.label, { textAlign: align }]}>{t.record}</Text>
          <Text style={{ marginTop: 3, textAlign: align }}>
            {t.signed}: {new Date(d.signedAt).toUTCString()}
          </Text>
          <Text style={{ textAlign: align }}>
            {t.ip}: {d.signerIp ?? "—"}
          </Text>
          <Text style={{ textAlign: align }}>
            {t.version}: {d.version}
          </Text>
          <Text style={{ textAlign: align }}>
            {t.sigHash}: {d.signatureSha256}
          </Text>
          <Text style={{ fontWeight: 700, textAlign: align }}>
            {t.fp}: {d.hash}
          </Text>
          <Text style={{ color: C.muted, marginTop: 3, fontSize: 7, textAlign: align }}>{t.note}</Text>
        </View>

        <Text style={s.footer} fixed>
          Nino Education · {d.title} · {d.documentId}
        </Text>
      </Page>
    </Document>
  );
}

export function renderSignedPdf(d: SignedDoc) {
  return renderToBuffer(<Doc d={d} />);
}

/** School referral agreement. */
export function renderAgreementPdf(r: SignatureRecord, hash: string, signaturePng: string) {
  return renderSignedPdf({
    lang: "en",
    title: "Student Referral Agreement",
    subtitle: `${r.schoolName} · Student ${r.referenceCode} · Referral fee ${r.commissionPct}% of first tuition payment`,
    documentId: r.documentId,
    clauses: r.clauses,
    signerLabel: "SIGNED FOR THE SCHOOL",
    signerLines: [r.signerName, r.signerRole, r.signerEmail, r.schoolName],
    signaturePng,
    signedAt: r.signedAt,
    signerIp: r.signerIp,
    version: r.version,
    signatureSha256: r.signatureSha256,
    hash,
  });
}

/** Student representation agreement, in the plan's language. */
export function renderStudentAgreementPdf(r: import("@/lib/advisor/agreement").StudentSignatureRecord, hash: string, signaturePng: string) {
  const ar = r.lang === "ar";
  return renderSignedPdf({
    lang: r.lang,
    title: ar ? "اتفاقية تمثيل الطالب" : "Student Representation Agreement",
    subtitle: ar ? `${r.studentName} · رقم الرحلة ${r.referenceCode}` : `${r.studentName} · Flight number ${r.referenceCode}`,
    documentId: r.documentId,
    clauses: r.clauses,
    signerLabel: ar ? (r.relation === "parent" ? "توقيع ولي الأمر" : "توقيع الطالب") : r.relation === "parent" ? "SIGNED BY PARENT / GUARDIAN" : "SIGNED BY THE STUDENT",
    signerLines: [r.signerName, r.relation === "parent" ? (ar ? `ولي أمر ${r.studentName}` : `Parent/guardian of ${r.studentName}`) : r.studentName],
    signaturePng,
    signedAt: r.signedAt,
    signerIp: r.signerIp,
    version: r.version,
    signatureSha256: r.signatureSha256,
    hash,
  });
}
