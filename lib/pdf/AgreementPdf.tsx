import path from "path";
import { Circle, Defs, Document, Font, Image, LinearGradient, Page, Path, Rect, Stop, StyleSheet, Svg, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { fallbackPhoto, pickPhotos } from "./photos";
import { splitClause } from "@/lib/clause";
import QRCode from "qrcode";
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

const C = { orange: "#fe5200", ink: "#0b0d0f", cream: "#f6f4f1", line: "#e6e1da", muted: "#6b6f73", white: "#ffffff" };
const W = 595.28;

const s = StyleSheet.create({
  page: { fontFamily: ["PlexLatin", "Plex"] as unknown as string, fontSize: 9, color: C.ink, paddingTop: 36, paddingHorizontal: 40, paddingBottom: 58, lineHeight: 1.45 },
  label: { fontSize: 7, color: C.muted, letterSpacing: 1.2, fontWeight: 700 },
  mrz: { fontFamily: "Courier-Bold", fontSize: 7.6, letterSpacing: 0.9, color: C.ink },
  footer: { position: "absolute", bottom: 22, left: 40, right: 40, fontSize: 7, color: C.muted, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 5, flexDirection: "row", justifyContent: "space-between" },
});

type Img = { data: Buffer; format: "jpg" | "png" };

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
  kind?: "school" | "student";
};

const L = {
  en: { issued: "Issued by", signed: "Signed electronically on", parties: "THE PARTIES", terms: "TERMS", sign: "SIGNATURES", manager: "Ahmed Osman", managerRole: "Admissions & Agreements Manager", mismatch: "Warning: this copy does not match the record held by Nino Education.", record: "ELECTRONIC SIGNATURE RECORD", signedAt: "Signed", ip: "Signer IP address", version: "Agreement version", sigHash: "Signature image SHA-256", fp: "Document fingerprint (SHA-256)", note: "Signed electronically by drawing a signature on Nino Education's secure page. The fingerprint covers the full wording, the parties, the time, the IP address and the signature image; any change produces a different fingerprint. Nino keeps the original record.", scan: "Scan to read the fingerprint" },
  ar: { issued: "صادرة عن", signed: "تم التوقيع إلكترونيًا بتاريخ", parties: "الأطراف", terms: "البنود", sign: "التوقيعات", manager: "أحمد عثمان", managerRole: "مدير القبول والاتفاقيات", mismatch: "تنبيه: هذه النسخة لا تطابق السجل المحفوظ لدى نينو إديوكيشن.", record: "سجل التوقيع الإلكتروني", signedAt: "تاريخ التوقيع", ip: "عنوان IP للموقّع", version: "إصدار الاتفاقية", sigHash: "بصمة صورة التوقيع SHA-256", fp: "بصمة المستند SHA-256", note: "تم التوقيع إلكترونيًا برسم التوقيع على صفحة نينو إديوكيشن الآمنة. تشمل البصمة النص كاملًا والأطراف والوقت وعنوان IP وصورة التوقيع، وأي تعديل ينتج بصمة مختلفة. تحتفظ نينو بالسجل الأصلي.", scan: "امسح لقراءة البصمة" },
};

/** Passport-style machine-readable lines carrying the document's fingerprint. */
function mrzLines(d: SignedDoc) {
  const clean = (x: string) => x.toUpperCase().replace(/[^A-Z0-9]/g, "<");
  const name = clean(d.signerLines[0] ?? "").replace(/<+/g, "<").replace(/^<|<$/g, "") || "NINO";
  const date = d.signedAt.slice(0, 10).replace(/-/g, "");
  const pad = (x: string) => (x + "<".repeat(44)).slice(0, 44);
  const h = d.hash.startsWith("MISMATCH") ? "" : d.hash.toUpperCase();
  return [pad(`NE<${d.kind === "school" ? "SCH" : "STU"}<${name}<<${date}<<${clean(d.version)}`), pad(h.slice(0, 44)), pad(h.slice(44, 64) + "<<NINOEDUCATION<COM")];
}

function fmtDate(iso: string, lang: "ar" | "en") {
  return new Date(iso).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Johannesburg" });
}

/** A round seal drawn in vector, used for Nino's side of the signature. */
function Seal({ text }: { text: string }) {
  return (
    <Svg width={74} height={74} viewBox="0 0 74 74">
      <Circle cx={37} cy={37} r={34} stroke={C.orange} strokeWidth={1.6} fill="none" />
      <Circle cx={37} cy={37} r={28} stroke={C.orange} strokeWidth={0.7} fill="none" strokeDasharray="2 2" />
      <Path d="M 22 40 L 33 34 L 50 26 L 54 28 L 39 38 L 46 48 L 42 49 L 34 41 L 25 44 Z" fill={C.orange} />
      <Text x={37} y={60} style={{ fontSize: 6, fontWeight: 700 }} fill={C.orange} textAnchor="middle">
        {text}
      </Text>
    </Svg>
  );
}

function Doc({ d, photo, qr }: { d: SignedDoc; photo: Img | null; qr: string }) {
  const ar = d.lang === "ar";
  const t = L[d.lang];
  const align = ar ? ("right" as const) : ("left" as const);
  const row = ar ? ("row-reverse" as const) : ("row" as const);
  const lb = ar ? [s.label, { letterSpacing: 0, fontSize: 8 }] : s.label;
  return (
    <Document title={d.title} author="Nino Education">
      <Page size="A4" style={s.page}>
        {/* photo band */}
        <View style={{ marginTop: -36, marginHorizontal: -40, height: 140, backgroundColor: C.ink }}>
          {photo && (
            // eslint-disable-next-line jsx-a11y/alt-text
            <Image src={photo} style={{ position: "absolute", top: 0, left: 0, width: W, height: 140, objectFit: "cover" }} />
          )}
          <Svg width={W} height={140} style={{ position: "absolute", top: 0, left: 0 }}>
            <Defs>
              <LinearGradient id="band" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={C.ink} stopOpacity={0.35} />
                <Stop offset="1" stopColor={C.ink} stopOpacity={0.92} />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={W} height={140} fill="url(#band)" />
            <Rect x={0} y={137} width={W} height={3} fill={C.orange} />
          </Svg>
          <View style={{ paddingHorizontal: 40, paddingTop: 24, flexDirection: row, justifyContent: "space-between", alignItems: "center" }}>
            <View style={{ flexDirection: row, alignItems: "center", gap: 8 }}>
              {/* eslint-disable-next-line jsx-a11y/alt-text */}
              <Image src={path.join(root, "lib/pdf/assets/icon-white.png")} style={{ width: 24, height: 24 }} />
              <Text style={{ fontSize: 10.5, fontWeight: 700, color: C.white }}>{ar ? "نينو إديوكيشن" : "Nino Education"}</Text>
            </View>
          </View>
          <View style={{ position: "absolute", left: 40, right: 40, bottom: 20 }}>
            <Text style={{ fontSize: 22, fontWeight: 700, color: C.white, lineHeight: 1.25, textAlign: align }}>{d.title}</Text>
            <Text style={{ color: "#ffffffcc", marginTop: 3, textAlign: align }}>{d.subtitle}</Text>
          </View>
        </View>

        {/* parties */}
        <Text style={[lb, { marginTop: 14, textAlign: align }]}>{t.parties}</Text>
        <View style={{ flexDirection: row, gap: 10, marginTop: 6 }}>
          <View style={{ flex: 1, backgroundColor: C.cream, borderRadius: 10, padding: 10 }}>
            <Text style={[lb, { textAlign: align }]}>{t.issued}</Text>
            <Text style={{ fontWeight: 700, fontSize: 11, marginTop: 2, textAlign: align }}>Nino Education</Text>
            <Text style={{ color: C.muted, textAlign: align }}>ninoeducation.com</Text>
          </View>
          <View style={{ flex: 1, backgroundColor: C.cream, borderRadius: 10, padding: 10 }}>
            <Text style={[lb, { textAlign: align }]}>{d.signerLabel}</Text>
            <Text style={{ fontWeight: 700, fontSize: 11, marginTop: 2, textAlign: align }}>{d.signerLines[0]}</Text>
            <Text style={{ color: C.muted, textAlign: align }}>{d.signerLines.slice(1, 3).join(" · ")}</Text>
          </View>
        </View>

        {/* clauses */}
        <Text style={[lb, { marginTop: 16, marginBottom: 6, textAlign: align }]}>{t.terms}</Text>
        {d.clauses.map((c, i) => (
          <View key={i} wrap={false} style={{ flexDirection: row, marginBottom: 5, gap: 8 }}>
            <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ fontSize: 7.5, fontWeight: 700, color: C.white, lineHeight: 1 }}>{String(i + 1).padStart(2, "0")}</Text>
            </View>
            <Text style={{ flex: 1, textAlign: align, paddingTop: 2 }}>
              {splitClause(c)[0] ? <Text style={{ fontWeight: 700 }}>{splitClause(c)[0]}{ar ? ": " : ". "}</Text> : null}
              {splitClause(c)[1]}
            </Text>
          </View>
        ))}

        {/* signatures */}
        <View wrap={false}>
          <Text style={[lb, { marginTop: 10, textAlign: align }]}>{t.sign}</Text>
          <View style={{ flexDirection: row, gap: 10, marginTop: 6 }}>
            <View style={{ flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 10, padding: 10 }}>
              <Text style={[lb, { textAlign: align }]}>{d.signerLabel}</Text>
              {/* eslint-disable-next-line jsx-a11y/alt-text */}
              <Image src={d.signaturePng} style={{ height: 46, objectFit: "contain", marginVertical: 4 }} />
              <View style={{ borderTopWidth: 1, borderTopColor: C.ink, paddingTop: 3 }}>
                {d.signerLines.map((l, i) => (
                  <Text key={i} style={{ fontWeight: i === 0 ? 700 : 400, color: i > 1 ? C.muted : C.ink, textAlign: align }}>
                    {l}
                  </Text>
                ))}
                <Text style={{ color: C.muted, fontSize: 8, textAlign: align }}>{fmtDate(d.signedAt, d.lang)}</Text>
              </View>
            </View>
            <View style={{ flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 10, padding: 10 }}>
              <Text style={[lb, { textAlign: align }]}>{t.issued}</Text>
              <View style={{ alignItems: ar ? "flex-end" : "flex-start", marginVertical: 2 }}>
                <Seal text="NINO · SEALED" />
              </View>
              <View style={{ borderTopWidth: 1, borderTopColor: C.ink, paddingTop: 3 }}>
                <Text style={{ fontWeight: 700, textAlign: align }}>{t.manager}</Text>
                <Text style={{ textAlign: align }}>{t.managerRole}</Text>
                <Text style={{ color: C.muted, textAlign: align }}>Nino Education</Text>
              </View>
            </View>
          </View>
        </View>

        {/* electronic signature record (kept together) */}
        <View wrap={false} style={{ marginTop: 10 }}>
          <View style={{ flexDirection: row, gap: 10, backgroundColor: C.cream, borderRadius: 10, padding: 10 }}>
            <View style={{ flex: 1, fontSize: 7.8 }}>
              <Text style={[lb, { textAlign: align }]}>{t.record}</Text>
              <Text style={{ marginTop: 3, textAlign: align }}>
                {t.signedAt}: {new Date(d.signedAt).toUTCString()}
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
              <Text style={{ fontWeight: 700, textAlign: align, color: d.hash.startsWith("MISMATCH") ? "#b91c1c" : C.ink }}>
                {t.fp}: {d.hash.startsWith("MISMATCH") ? t.mismatch : d.hash}
              </Text>
              <Text style={{ color: C.muted, marginTop: 3, fontSize: 7, textAlign: align }}>{t.note}</Text>
            </View>
            <View style={{ width: 78, alignItems: "center" }}>
              {/* eslint-disable-next-line jsx-a11y/alt-text */}
              <Image src={qr} style={{ width: 70, height: 70 }} />
              <Text style={{ fontSize: 5.8, color: C.muted, textAlign: "center", marginTop: 3 }}>{t.scan}</Text>
            </View>
          </View>
          <View style={{ marginTop: 6, paddingHorizontal: 10 }}>
            {mrzLines(d).map((l, i) => (
              <Text key={i} style={s.mrz}>
                {l}
              </Text>
            ))}
          </View>
        </View>

        <View style={[s.footer, { flexDirection: row }]} fixed>
          <Text>Nino Education · {d.title}</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

export async function renderSignedPdf(d: SignedDoc) {
  const lib = await pickPhotos(d.documentId, [{ tag: "airfield", n: 1 }]).catch(() => ({}) as Record<string, (Img | null)[]>);
  const photo = lib.airfield?.[0] ?? (await fallbackPhoto().catch(() => null));
  const qr = await QRCode.toDataURL(`NINO EDUCATION · ${d.title} · SHA-256 ${d.hash}`, { margin: 0, width: 300 });
  return renderToBuffer(<Doc d={d} photo={photo} qr={qr} />);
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
    kind: "school",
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
    subtitle: ar ? `${r.studentName} · رقم الملف ${r.referenceCode}` : `${r.studentName} · File number ${r.referenceCode}`,
    documentId: r.documentId,
    clauses: r.clauses,
    signerLabel: ar ? (r.relation === "parent" ? "توقيع ولي الأمر" : "توقيع الطالب") : r.relation === "parent" ? "SIGNED BY PARENT / GUARDIAN" : "SIGNED BY THE STUDENT",
    kind: "student",
    signerLines: [r.signerName, r.relation === "parent" ? (ar ? `ولي أمر ${r.studentName}` : `Parent/guardian of ${r.studentName}`) : r.studentName],
    signaturePng,
    signedAt: r.signedAt,
    signerIp: r.signerIp,
    version: r.version,
    signatureSha256: r.signatureSha256,
    hash,
  });
}
