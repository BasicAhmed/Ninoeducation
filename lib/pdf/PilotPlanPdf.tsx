import path from "path";
import QRCode from "qrcode";
import { Circle, Defs, Document, Font, Image, Line, LinearGradient, Page, Path, Rect, Stop, StyleSheet, Svg, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { SITE_URL, WHATSAPP_NUMBER } from "@/lib/constants";
import { CITIES } from "@/lib/landing-data";
import { FREE_SERVICES } from "@/lib/offers";
import { isLocal, zar } from "@/lib/currency";
import type { PlanView } from "@/lib/advisor/plans";
import { fallbackPhoto, loadImage, pickPhotos } from "./photos";

// The Pilot Plan PDF, designed as a pilot's document rather than a
// brochure: a boarding pass on a real photo, the training drawn as a
// flight route with waypoints, schools with their own photos, the budget
// as a fuel check, and a cockpit-style pre-flight checklist. Real photos
// come from the team's library (Admin → Photos) and each school's cover.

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

const C = { orange: "#fe5200", ink: "#0b0d0f", ink2: "#16191d", cream: "#f6f4f1", line: "#e6e1da", muted: "#6b6f73", white: "#ffffff", green: "#16a34a" };
const W = 595.28;
const H = 841.89;

const s = StyleSheet.create({
  page: { fontFamily: ["PlexLatin", "Plex"] as unknown as string, fontSize: 10.5, color: C.ink, backgroundColor: C.white },
  pad: { paddingHorizontal: 40 },
  kicker: { fontSize: 8.5, letterSpacing: 2.5, color: C.orange, fontWeight: 700 },
  h1: { fontSize: 24, fontWeight: 700, marginTop: 4 },
  muted: { color: C.muted },
  label: { fontSize: 6.5, letterSpacing: 1.4, color: C.muted, fontWeight: 700 },
  ident: { fontSize: 11, fontWeight: 700, letterSpacing: 1.5 },
  footer: { position: "absolute", bottom: 18, left: 40, right: 40, fontSize: 7.5, color: C.muted, flexDirection: "row", justifyContent: "space-between" },
});

type Img = { data: Buffer; format: "jpg" | "png" };

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

const T = {
  ar: {
    title: "خطة الطيار",
    goals: { PPL: "رخصة طيار خاص PPL", CPL: "رخصة طيار تجاري CPL", CPL_IR: "CPL مع الطيران الآلي", ATPL_INTEGRATED: "برنامج ATPL متكامل", undecided: "رحلتك في الطيران" },
    route: "الخطة الزمنية للتدريب",
    routeSub: "المراحل المتوقعة حتى الحصول على الرخصة. التواريخ تقديرية وتتأثر بالأحوال الجوية ووتيرة التدريب.",
    wp: { APPLY: "القبول واستكمال المستندات", ARRIV: "الوصول وبدء الدراسة النظرية", FIRST: "بدء التدريب العملي", SOLO1: "الطيران المنفرد الأول", PPL01: "رخصة الطيار الخاص", XCTRY: "مرحلة تجميع الساعات", CPL20: "رخصة الطيار التجاري" },
    logbook: "ساعات الطيران المطلوبة",
    hours: "ساعة",
    where: "موقع التدريب",
    schools: "مدارس الطيران المقترحة",
    best: "التوصية الأولى",
    tuition: "رسوم التدريب",
    duration: "المدة",
    months: "شهر",
    housing: "سكن متوفر",
    why: "سبب الترشيح",
    fuel: "تقييم الميزانية",
    fuelSub: "التكلفة التقديرية مقارنة بميزانيتك",
    yourBudget: "الميزانية المتاحة",
    enough: "الميزانية المتاحة تغطي التكلفة التقديرية للبرنامج.",
    short: (x: string) => `يوجد فرق تقديري قدره ${x}. يمكن لفريق نينو مناقشة البدائل: مدرسة بتكلفة أقل، أو التدريب على مراحل، أو خيارات التمويل.`,
    noBudget: "يرجى تزويدنا بالميزانية المتاحة لإتمام التقييم.",
    items: { tuition: "التدريب", housing: "السكن", living: "المعيشة", extras: "التأشيرة والطبي والمصاريف", extrasLocal: "الطبي والاختبارات والمواد" },
    total: "الإجمالي التقديري",
    free: "خدمات مقدمة دون رسوم",
    checklist: "الخطوات التالية",
    checklistSub: "يرجى استكمال البنود التالية لإرسال ملفك إلى المدارس.",
    ck: [
      ["خطة الطيار", "مكتملة"],
      ["جواز السفر", "الرفع عبر صفحة الخطة"],
      ["الاتفاقية", "التوقيع الإلكتروني"],
      ["الفحص الطبي", "حجز موعد Class 1"],
      ["ملف القبول", "الإرسال عبر نينو"],
    ],
    parents: "لولي الأمر",
    parentsText: "خدمات نينو إديوكيشن مجانية للطالب، إذ تتقاضى الشركة أتعابها من مدارس الطيران. تستند التوصيات إلى احتياجات الطالب وميزانيته فقط، ويستمر الفريق في المتابعة حتى بدء التدريب.",
    scan: "امسح الرمز للاطلاع على الخطة",
    cleared: "نينو إديوكيشن",
    disclaimer: "الأسعار تقديرية وقابلة للتغيير بحسب المدرسة وسعر الصرف. يرجى تأكيد التكلفة النهائية مع المدرسة قبل السداد.",
    photo: "جنوب أفريقيا",
  },
  en: {
    title: "Pilot Plan",
    goals: { PPL: "Private Pilot Licence (PPL)", CPL: "Commercial Pilot Licence (CPL)", CPL_IR: "CPL with Instrument Rating", ATPL_INTEGRATED: "Integrated ATPL", undecided: "Your flying journey" },
    route: "Training timeline",
    routeSub: "Expected stages through to licence issue. Dates are estimates and depend on weather and training pace.",
    wp: { APPLY: "Admission and documents", ARRIV: "Arrival and ground school", FIRST: "Flight training begins", SOLO1: "First solo flight", PPL01: "Private Pilot Licence", XCTRY: "Hour building", CPL20: "Commercial Pilot Licence" },
    logbook: "Required flight hours",
    hours: "hrs",
    where: "Training location",
    schools: "Recommended flight schools",
    best: "FIRST RECOMMENDATION",
    tuition: "Training fees",
    duration: "Duration",
    months: "months",
    housing: "Housing available",
    why: "Reason for recommendation",
    fuel: "Budget assessment",
    fuelSub: "Estimated cost against your stated budget",
    yourBudget: "Stated budget",
    enough: "Your stated budget covers the estimated programme cost.",
    short: (x: string) => `There is an estimated shortfall of ${x}. Nino can discuss alternatives: a lower-cost school, staged training, or funding options.`,
    noBudget: "Please share your available budget so the assessment can be completed.",
    items: { tuition: "Training", housing: "Housing", living: "Living", extras: "Visa, medical, admin", extrasLocal: "Medical, exams, materials" },
    total: "Estimated total",
    free: "Services provided at no charge",
    checklist: "Next steps",
    checklistSub: "Please complete the following items so your file can be sent to schools.",
    ck: [
      ["Pilot Plan", "COMPLETED"],
      ["Passport", "UPLOAD VIA PLAN PAGE"],
      ["Agreement", "ELECTRONIC SIGNATURE"],
      ["Medical", "BOOK CLASS 1 EXAM"],
      ["Application file", "SUBMIT VIA NINO"],
    ],
    parents: "For parents",
    parentsText: "Nino Education's services are free for students; our fees are paid by the flight schools. Recommendations are based solely on the student's needs and budget, and our team continues to support the student until training begins.",
    scan: "Scan to view the plan online",
    cleared: "NINO EDUCATION",
    disclaimer: "Prices are estimates and vary by school and exchange rate. Confirm final pricing with the school before paying.",
    photo: "South Africa",
  },
};

// ---------- pieces ----------

/** A real photo, or (if none) a runway drawn in brand colours. */
function Photo({ img, w, h, radius = 0 }: { img: Img | null; w: number; h: number; radius?: number }) {
  if (img)
    return (
      // eslint-disable-next-line jsx-a11y/alt-text
      <Image src={img} style={{ width: w, height: h, objectFit: "cover", borderRadius: radius }} />
    );
  return (
    <View style={{ width: w, height: h, borderRadius: radius, backgroundColor: C.ink2, overflow: "hidden" }}>
      <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <Path d={`M ${w * 0.38} ${h} L ${w * 0.47} 0 L ${w * 0.53} 0 L ${w * 0.62} ${h} Z`} fill="#22262b" />
        {Array.from({ length: 7 }).map((_, i) => (
          <Rect key={i} x={w / 2 - 1.5} y={i * (h / 7) + 4} width={3} height={h / 14} fill={C.orange} opacity={0.35 + i * 0.09} />
        ))}
      </Svg>
    </View>
  );
}

/** Darkens the bottom of a full-bleed photo so white text reads. */
function Shade({ w, h, from = 0.15, to = 0.92 }: { w: number; h: number; from?: number; to?: number }) {
  return (
    <Svg width={w} height={h} style={{ position: "absolute", top: 0, left: 0 }}>
      <Defs>
        <LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={C.ink} stopOpacity={from} />
          <Stop offset="0.45" stopColor={C.ink} stopOpacity={from + 0.1} />
          <Stop offset="1" stopColor={C.ink} stopOpacity={to} />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={w} height={h} fill="url(#shade)" />
    </Svg>
  );
}

function Footer({ id, ar }: { id: string; ar: boolean }) {
  return (
    <View style={[s.footer, { flexDirection: ar ? "row-reverse" : "row" }]} fixed>
      <Text>Nino Education · ninoeducation.com · WhatsApp +{WHATSAPP_NUMBER}</Text>
      <Text>PLAN {id.slice(0, 8).toUpperCase()}</Text>
    </View>
  );
}

function Field({ label, value, big, align }: { label: string; value: string; big?: boolean; align: "left" | "right" }) {
  return (
    <View>
      <Text style={[s.label, { textAlign: align }]}>{label}</Text>
      <Text style={{ fontSize: big ? 22 : 11, fontWeight: 700, marginTop: 2, textAlign: align }}>{value}</Text>
    </View>
  );
}

// ---------- document ----------

type Assets = {
  cover: Img;
  airfield: (Img | null)[]; // never empty (falls back to the bundled photo)
  libAirfield: Img[]; // only real library photos
  life: (Img | null)[];
  city: Img | null;
  schools: (Img | null)[];
  qr: string;
  realSA: boolean; // the cover is from the South Africa library
};

function PlanDoc({ plan, a }: { plan: PlanView; a: Assets }) {
  const ar = plan.lang === "ar";
  const t = T[plan.lang];
  const align = ar ? ("right" as const) : ("left" as const);
  const row = ar ? ("row-reverse" as const) : ("row" as const);
  // Arabic letters must stay joined: no letter spacing on Arabic text.
  const k = ar ? [s.kicker, { letterSpacing: 0, fontSize: 10 }] : s.kicker;
  const lb = ar ? [s.label, { letterSpacing: 0, fontSize: 7.5 }] : s.label;
  const p = plan.profile;
  const top = plan.schools[0];
  const local = isLocal(p);
  const money = (n: number) => (local ? zar(n) : usd(n));
  const goal = t.goals[(p.licenceGoal ?? "undecided") as keyof typeof t.goals] ?? t.goals.undecided;

  // Timeline: start month from what the student told Nino.
  const start = new Date();
  start.setMonth(start.getMonth() + Math.max(1, p.startMonths ?? 2));
  const dur = top ? Number(top.durationMonths.split("-").pop()) || 16 : 16;
  const fmt = (offset: number) => {
    const d = new Date(start);
    d.setMonth(d.getMonth() + offset);
    return d.toLocaleDateString("en-GB", { month: "short", year: "numeric" }).toUpperCase();
  };
  const waypoints: [string, string, number][] = [
    ["APPLY", t.wp.APPLY, -1],
    local ? ["FIRST", t.wp.FIRST, 0] : ["ARRIV", t.wp.ARRIV, 0],
    ["SOLO1", t.wp.SOLO1, 2],
    ["PPL01", t.wp.PPL01, Math.round(dur * 0.33)],
    ["XCTRY", t.wp.XCTRY, Math.round(dur * 0.6)],
    ["CPL20", t.wp.CPL20, dur],
  ];

  const from = (p.residence ?? p.country ?? "").toUpperCase() || "—";
  const to = top?.airportCode ?? "FA??";
  const flight = `NE${plan.id.replace(/[^A-Za-z0-9]/g, "").slice(0, 4).toUpperCase()}`;

  // Budget fuel check
  const b = top?.budget;
  const total = b ? b.totalMax : 0;
  const parts = b
    ? [
        [t.items.tuition, b.tuitionMax, C.orange],
        [t.items.housing, b.housing, "#ff8a4c"],
        [t.items.living, b.living, "#ffb48a"],
        [local ? t.items.extrasLocal : t.items.extras, b.extras, "#ffd7c2"],
      ].filter(([, v]) => (v as number) > 0)
    : [];
  const gaugeW = W - 80;
  const budget = p.budgetUsd ?? 0;
  const scale = Math.max(total, budget) * 1.08 || 1;
  const shortBy = budget && b ? Math.max(0, b.totalMin - budget) : 0;

  const city = top ? CITIES.find((c) => c.matchAr.some((m) => top.city.includes(m)) || c.name.en === top.city) : undefined;

  return (
    <Document title={`${t.title} — ${plan.studentName}`} author="Nino Education">
      {/* ================= 1. COVER: boarding pass ================= */}
      <Page size="A4" style={[s.page, { backgroundColor: C.ink }]}>
        <View style={{ position: "absolute", top: 0, left: 0 }}>
          <Photo img={a.cover} w={W} h={H} />
          <Shade w={W} h={H} from={0.2} to={0.96} />
        </View>

        <View style={[s.pad, { paddingTop: 34, flexDirection: row, justifyContent: "space-between", alignItems: "center" }]}>
          <View style={{ flexDirection: row, alignItems: "center", gap: 8 }}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image src={path.join(root, "lib/pdf/assets/icon-white.png")} style={{ width: 30, height: 30 }} />
            <Text style={{ color: C.white, fontSize: 11, fontWeight: 700 }}>{ar ? "نينو إديوكيشن" : "Nino Education"}</Text>
          </View>
          {a.realSA && <Text style={{ color: "#ffffffaa", fontSize: 8, letterSpacing: ar ? 0 : 1.5 }}>{t.photo.toUpperCase()}</Text>}
        </View>

        <View style={[s.pad, { position: "absolute", left: 0, right: 0, bottom: 260 }]}>
          <Text style={[k, { textAlign: align, fontSize: 11 }]}>{t.title.toUpperCase()}</Text>
          <Text style={{ color: C.white, fontSize: 38, fontWeight: 700, marginTop: 6, textAlign: align, lineHeight: 1.15 }}>{plan.studentName}</Text>
          <Text style={{ color: "#ffffffcc", fontSize: 12, marginTop: 6, textAlign: align }}>{goal}</Text>
        </View>

        {/* Boarding pass */}
        <View style={{ position: "absolute", left: 32, right: 32, bottom: 42, height: 196, backgroundColor: C.white, borderRadius: 16, flexDirection: "row" }}>
          <View style={{ flex: 1, padding: 18 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontSize: 8, letterSpacing: 2, fontWeight: 700, color: C.orange }}>PILOT TRAINING PLAN</Text>
              <Text style={{ fontSize: 8, color: C.muted }}>REF {flight}</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", marginTop: 14 }}>
              <View>
                <Field label="ORIGIN" value={from} big align="left" />
                <Text style={{ fontSize: 7.5, color: C.muted }}>{plan.countryName ?? ""}</Text>
              </View>
              <View style={{ flex: 1, marginHorizontal: 12 }}>
                <Svg width={150} height={16} viewBox="0 0 200 16">
                  <Line x1="0" y1="8" x2="182" y2="8" stroke={C.line} strokeWidth={1.4} strokeDasharray="4 4" />
                  <Path d="M 186 8 L 176 3 L 178 8 L 176 13 Z" fill={C.orange} />
                </Svg>
              </View>
              <View>
                <Field label="TRAINING BASE" value={to} big align="left" />
                <Text style={{ fontSize: 7.5, color: C.muted }}>{city ? city.name.en : "South Africa"}</Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", marginTop: 16, gap: 18 }}>
              <Field label="CANDIDATE" value={plan.studentName.split(/\s+/).slice(0, 2).join(" ").toUpperCase()} align="left" />
            </View>
            <View style={{ flexDirection: "row", marginTop: 10, gap: 22 }}>
              <Field label="INTENDED START" value={fmt(0)} align="left" />
              <Field label="PROGRAMME" value={(p.licenceGoal ?? "CPL").replace("_", " ").replace("INTEGRATED", "")} align="left" />
            </View>
          </View>
          {/* perforation */}
          <View style={{ width: 1, marginVertical: 14, borderLeftWidth: 1.2, borderLeftColor: C.line, borderStyle: "dashed" }} />
          <View style={{ position: "absolute", right: 128, top: -8, width: 16, height: 16, borderRadius: 8, backgroundColor: C.ink }} />
          <View style={{ position: "absolute", right: 128, bottom: -8, width: 16, height: 16, borderRadius: 8, backgroundColor: C.ink }} />
          <View style={{ width: 136, padding: 16, alignItems: "center", justifyContent: "center" }}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image src={a.qr} style={{ width: 92, height: 92 }} />
            <Text style={{ fontSize: 6.5, color: C.muted, marginTop: 6, textAlign: "center" }}>{t.scan}</Text>
          </View>
        </View>
      </Page>

      {/* ================= 2. FLIGHT PATH ================= */}
      <Page size="A4" style={s.page}>
        <View style={[s.pad, { paddingTop: 40 }]}>
          <Text style={[k, { textAlign: align }]}>{t.route.toUpperCase()}</Text>
          <Text style={[s.h1, { textAlign: align }]}>{t.route}</Text>
          <Text style={[s.muted, { marginTop: 4, textAlign: align, lineHeight: 1.5 }]}>{plan.summary || t.routeSub}</Text>
        </View>

        {/* Route map: a climbing dashed route with waypoints */}
        <View style={{ marginTop: 22, marginHorizontal: 40, height: 250, backgroundColor: C.ink, borderRadius: 18, overflow: "hidden" }}>
          <Svg width={W - 80} height={250} viewBox={`0 0 ${W - 80} 250`}>
            {/* faint grid like a chart */}
            {Array.from({ length: 9 }).map((_, i) => (
              <Line key={`v${i}`} x1={i * 64} y1={0} x2={i * 64} y2={250} stroke="#ffffff" strokeOpacity={0.05} strokeWidth={1} />
            ))}
            {Array.from({ length: 5 }).map((_, i) => (
              <Line key={`h${i}`} x1={0} y1={i * 60} x2={W - 80} y2={i * 60} stroke="#ffffff" strokeOpacity={0.05} strokeWidth={1} />
            ))}
            <Path d={`M 30 205 C 120 200, 140 150, 200 140 S 300 110, 340 90 S 440 40, ${W - 110} 34`} stroke={C.orange} strokeWidth={2.4} fill="none" strokeDasharray="7 5" />
            {waypoints.map((_, i) => {
              const pts = [
                [30, 205],
                [118, 182],
                [200, 140],
                [290, 108],
                [380, 70],
                [W - 110, 34],
              ][i];
              return (
                <Circle key={i} cx={pts[0]} cy={pts[1]} r={i === waypoints.length - 1 ? 8 : 5.5} fill={i === waypoints.length - 1 ? C.orange : C.ink} stroke={C.orange} strokeWidth={2.2} />
              );
            })}
          </Svg>
          {waypoints.map(([id, name, off], i) => {
            const pts = [
              [30, 205],
              [118, 182],
              [200, 140],
              [290, 108],
              [380, 70],
              [W - 110, 34],
            ][i];
            const below = i < 3;
            return (
              <View key={id} style={{ position: "absolute", left: Math.max(10, Math.min(pts[0] - 34, W - 80 - 100)), top: below ? pts[1] + 10 : pts[1] - 46, width: 96 }}>
                <Text style={{ color: C.white, fontSize: 8, fontWeight: 700, letterSpacing: 1.2 }}>{`STAGE ${i + 1}`}</Text>
                <Text style={{ color: "#ffffffb3", fontSize: 7.5 }}>{name}</Text>
                <Text style={{ color: C.orange, fontSize: 7, fontWeight: 700 }}>{fmt(off)}</Text>
              </View>
            );
          })}
        </View>

        {/* Logbook hours */}
        <View style={[s.pad, { marginTop: 22 }]}>
          <Text style={[lb, { textAlign: align }]}>{t.logbook.toUpperCase()}</Text>
          <View style={{ marginTop: 8, height: 12, backgroundColor: C.cream, borderRadius: 6, flexDirection: "row", overflow: "hidden" }}>
            <View style={{ width: `${(45 / 200) * 100}%`, backgroundColor: "#ffb48a" }} />
            <View style={{ flex: 1, backgroundColor: C.orange }} />
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 4 }}>
            <Text style={{ fontSize: 8, color: C.muted }}>0 {t.hours}</Text>
            <Text style={{ fontSize: 8, color: C.muted }}>45 {t.hours} · PPL</Text>
            <Text style={{ fontSize: 8, fontWeight: 700 }}>200 {t.hours} · CPL</Text>
          </View>
        </View>

        {/* Where you'll fly */}
        <View style={[s.pad, { marginTop: 22, flexDirection: row, gap: 14 }]}>
          <Photo img={a.city ?? a.airfield[0] ?? null} w={230} h={170} radius={14} />
          <View style={{ flex: 1 }}>
            <Text style={[k, { textAlign: align }]}>{t.where.toUpperCase()}</Text>
            <Text style={{ fontSize: 16, fontWeight: 700, marginTop: 4, textAlign: align }}>
              {city ? city.name[plan.lang] : top?.city ?? ""}
              {top ? ` · ${top.airportCode}` : ""}
            </Text>
            {city && <Text style={{ marginTop: 6, fontSize: 9.5, lineHeight: 1.55, textAlign: align }}>{city.weather[plan.lang]}</Text>}
            {city && <Text style={{ marginTop: 6, fontSize: 9, color: C.muted, lineHeight: 1.5, textAlign: align }}>{city.altitude[plan.lang]}</Text>}
          </View>
        </View>
        <Footer id={plan.id} ar={ar} />
      </Page>

      {/* ================= 3. SCHOOLS ================= */}
      <Page size="A4" style={s.page}>
        <View style={[s.pad, { paddingTop: 40 }]}>
          <Text style={[k, { textAlign: align }]}>{t.schools.toUpperCase()}</Text>
          <Text style={[s.h1, { textAlign: align, marginBottom: 14 }]}>{t.schools}</Text>
          {plan.schools.slice(0, 3).map((sc, i) => (
            <View key={sc.slug} wrap={false} style={{ flexDirection: row, marginBottom: 14, borderRadius: 16, borderWidth: 1, borderColor: i === 0 ? C.orange : C.line, overflow: "hidden" }}>
              <View>
                <Photo img={a.schools[i] ?? a.libAirfield[(i + 1) % Math.max(1, a.libAirfield.length)] ?? null} w={168} h={i === 0 ? 210 : 180} />
                {i === 0 && (
                  <Text style={{ position: "absolute", top: 10, left: 10, backgroundColor: C.orange, color: C.white, fontSize: 7, fontWeight: 700, letterSpacing: 1, paddingVertical: 3, paddingHorizontal: 7, borderRadius: 8 }}>
                    {t.best}
                  </Text>
                )}
              </View>
              <View style={{ flex: 1, padding: 14 }}>
                <View style={{ flexDirection: row, justifyContent: "space-between", alignItems: "center" }}>
                  <Text style={{ fontSize: 14, fontWeight: 700, textAlign: align, flex: 1 }}>{ar ? sc.nameAr : sc.name}</Text>
                  <Text style={{ fontSize: 9, fontWeight: 700, letterSpacing: 1.2, color: C.white, backgroundColor: C.ink, paddingVertical: 3, paddingHorizontal: 6, borderRadius: 4 }}>{sc.airportCode}</Text>
                </View>
                <Text style={[s.muted, { fontSize: 9, marginTop: 3, textAlign: align }]}>{sc.city}</Text>
                <View style={{ flexDirection: row, gap: 14, marginTop: 10 }}>
                  <View>
                    <Text style={[lb, { textAlign: align }]}>{t.tuition.toUpperCase()}</Text>
                    <Text style={{ fontSize: 12, fontWeight: 700, color: C.orange, marginTop: 2 }}>
                      {money(sc.priceMinUsd)}–{money(sc.priceMaxUsd)}
                    </Text>
                  </View>
                  <View>
                    <Text style={[lb, { textAlign: align }]}>{t.duration.toUpperCase()}</Text>
                    <Text style={{ fontSize: 12, fontWeight: 700, marginTop: 2, textAlign: align }}>
                      {sc.durationMonths} {t.months}
                    </Text>
                  </View>
                </View>
                <View style={{ flexDirection: row, flexWrap: "wrap", gap: 4, marginTop: 8 }}>
                  {sc.fleet.map((f) => (
                    <Text key={f} style={{ fontSize: 7.5, backgroundColor: C.cream, paddingVertical: 2, paddingHorizontal: 6, borderRadius: 6 }}>
                      {f}
                    </Text>
                  ))}
                  {sc.hasAccommodation && <Text style={{ fontSize: 7.5, backgroundColor: C.cream, paddingVertical: 2, paddingHorizontal: 6, borderRadius: 6 }}>{t.housing}</Text>}
                </View>
                {sc.reason ? (
                  <Text style={{ marginTop: 8, fontSize: 9, lineHeight: 1.5, textAlign: align }}>
                    <Text style={{ fontWeight: 700 }}>{t.why}: </Text>
                    {sc.reason}
                  </Text>
                ) : null}
              </View>
            </View>
          ))}
        </View>
        <Footer id={plan.id} ar={ar} />
      </Page>

      {/* ================= 4. FUEL CHECK ================= */}
      <Page size="A4" style={s.page}>
        <View style={[s.pad, { paddingTop: 40 }]}>
          <Text style={[k, { textAlign: align }]}>{t.fuel.toUpperCase()}</Text>
          <Text style={[s.h1, { textAlign: align }]}>{t.fuelSub}</Text>

          {b && (
            <View style={{ marginTop: 26 }}>
              {/* stacked cost bar with the student's budget as a marker */}
              <View style={{ height: 34, flexDirection: "row", borderRadius: 10, overflow: "hidden", backgroundColor: C.cream, width: gaugeW }}>
                {parts.map(([k, v, col]) => (
                  <View key={k as string} style={{ width: ((v as number) / scale) * gaugeW, backgroundColor: col as string }} />
                ))}
              </View>
              {budget > 0 && (
                <View style={{ position: "absolute", top: -12, left: Math.min(gaugeW - 2, (budget / scale) * gaugeW), alignItems: "center" }}>
                  <View style={{ width: 2.5, height: 58, backgroundColor: C.ink }} />
                  <Text style={{ fontSize: 7.5, fontWeight: 700, marginTop: 2 }}>
                    {t.yourBudget} {money(budget)}
                  </Text>
                </View>
              )}
              <View style={{ flexDirection: row, flexWrap: "wrap", gap: 12, marginTop: budget > 0 ? 30 : 10 }}>
                {parts.map(([k, v, col]) => (
                  <View key={k as string} style={{ flexDirection: row, alignItems: "center", gap: 5 }}>
                    <View style={{ width: 9, height: 9, borderRadius: 3, backgroundColor: col as string }} />
                    <Text style={{ fontSize: 9 }}>
                      {k as string} <Text style={{ fontWeight: 700 }}>{money(v as number)}</Text>
                    </Text>
                  </View>
                ))}
              </View>

              <View style={{ marginTop: 18, flexDirection: row, justifyContent: "space-between", alignItems: "center", backgroundColor: C.ink, borderRadius: 14, padding: 16 }}>
                <Text style={{ color: C.white, fontWeight: 700 }}>{t.total}</Text>
                <Text style={{ color: C.orange, fontWeight: 700, fontSize: 16 }}>
                  {money(b.totalMin)} – {money(b.totalMax)}
                </Text>
              </View>
              <Text style={{ marginTop: 10, fontSize: 10.5, fontWeight: 700, color: !budget ? C.muted : shortBy ? "#b45309" : C.green, textAlign: align }}>
                {!budget ? t.noBudget : shortBy ? t.short(money(shortBy)) : t.enough}
              </Text>
            </View>
          )}

          {/* Free services */}
          <Text style={[k, { marginTop: 30, textAlign: align }]}>{t.free.toUpperCase()}</Text>
          <View style={{ flexDirection: row, flexWrap: "wrap", gap: 8, marginTop: 8 }}>
            {FREE_SERVICES[plan.lang].slice(0, local ? 3 : 5).map((x) => (
              <Text key={x} style={{ fontSize: 9, backgroundColor: C.cream, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10 }}>
                {x}
              </Text>
            ))}
          </View>
        </View>

        {/* photo strip: life in South Africa */}
        <View style={{ position: "absolute", bottom: 46, left: 40, right: 40, flexDirection: "row", gap: 10 }}>
          <Photo img={a.life[0] ?? a.libAirfield[1] ?? a.airfield[0] ?? null} w={(W - 90) * 0.6} h={190} radius={14} />
          <Photo img={a.life[1] ?? a.libAirfield[2] ?? null} w={(W - 90) * 0.4} h={190} radius={14} />
        </View>
        <Footer id={plan.id} ar={ar} />
      </Page>

      {/* ================= 5. PRE-FLIGHT CHECKLIST ================= */}
      <Page size="A4" style={[s.page, { backgroundColor: C.ink, color: C.white }]}>
        <View style={[s.pad, { paddingTop: 44 }]}>
          <Text style={[k, { textAlign: align }]}>{t.checklist.toUpperCase()}</Text>
          <Text style={[s.h1, { color: C.white, textAlign: align }]}>{t.checklist}</Text>
          <Text style={{ color: "#ffffff99", marginTop: 4, textAlign: align }}>{t.checklistSub}</Text>

          <View style={{ marginTop: 20, borderWidth: 1, borderColor: "#ffffff26", borderRadius: 14, padding: 16 }}>
            {[...t.ck, ...plan.nextSteps.slice(0, 4).map((x) => [x, ""] as [string, string])].map(([k, v], i) => (
              <View key={i} style={{ flexDirection: row, alignItems: "flex-end", marginBottom: 11 }}>
                <View style={{ width: 11, height: 11, borderWidth: 1.2, borderColor: i === 0 ? C.orange : "#ffffff66", backgroundColor: i === 0 ? C.orange : "transparent", borderRadius: 2, marginHorizontal: 6 }} />
                <Text style={{ fontSize: 10, color: C.white, maxWidth: v ? 230 : 440, textAlign: align }}>{k}</Text>
                {v ? (
                  <>
                    <View style={{ flex: 1, borderBottomWidth: 1, borderBottomColor: "#ffffff40", borderStyle: "dotted", marginHorizontal: 6, marginBottom: 3 }} />
                    <Text style={{ fontSize: 9, fontWeight: 700, color: C.orange, letterSpacing: 0.8 }}>{v}</Text>
                  </>
                ) : null}
              </View>
            ))}
          </View>

          <View style={{ marginTop: 18, flexDirection: row, gap: 14 }} wrap={false}>
            <View style={{ flex: 1, backgroundColor: "#ffffff0d", borderRadius: 14, padding: 14 }}>
              <Text style={{ fontWeight: 700, textAlign: align }}>{t.parents}</Text>
              <Text style={{ marginTop: 5, fontSize: 9, lineHeight: 1.55, color: "#ffffffcc", textAlign: align }}>{t.parentsText}</Text>
              <Text style={{ marginTop: 8, fontSize: 9, color: "#ffffff99", textAlign: align }}>WhatsApp +{WHATSAPP_NUMBER} · ninoeducation.com</Text>
            </View>
            <View style={{ width: 150, backgroundColor: C.white, borderRadius: 14, padding: 12, alignItems: "center" }}>
              {/* eslint-disable-next-line jsx-a11y/alt-text */}
              <Image src={a.qr} style={{ width: 110, height: 110 }} />
              <Text style={{ fontSize: 7.5, color: C.ink, marginTop: 6, textAlign: "center" }}>{t.scan}</Text>
            </View>
          </View>
        </View>

        {/* the runway: last thing they see */}
        <View style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 210 }}>
          <Photo img={a.airfield[0] ?? null} w={W} h={210} />
          <Shade w={W} h={210} from={0.85} to={0.35} />
          <View style={{ position: "absolute", left: 0, right: 0, top: 78, alignItems: "center" }}>
            <Text style={{ fontSize: 24, fontWeight: 700, color: C.white, letterSpacing: ar ? 0 : 4 }}>{t.cleared}</Text>
            <Text style={{ fontSize: 8, color: "#ffffffaa", marginTop: 6, maxWidth: 420, textAlign: "center" }}>{t.disclaimer}</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function renderPlanPdf(plan: PlanView) {
  // Real photos: the team's library first, then each school's own cover.
  const lib = await pickPhotos(plan.id, [
    { tag: "cover", n: 1 },
    { tag: "airfield", n: 3 },
    { tag: "life", n: 2 },
  ]).catch(() => ({}) as Record<string, (Img | null)[]>);
  const top = plan.schools[0];
  const citySlug = top ? CITIES.find((c) => c.matchAr.some((m) => top.city.includes(m)))?.slug : undefined;
  const [cityPhotos, schoolLib, schoolCovers] = await Promise.all([
    citySlug ? pickPhotos(plan.id, [{ tag: `city-${citySlug}`, n: 1 }]).catch(() => ({}) as Record<string, (Img | null)[]>) : Promise.resolve({} as Record<string, (Img | null)[]>),
    Promise.all(plan.schools.slice(0, 3).map((sc) => pickPhotos(plan.id, [{ tag: `school-${sc.slug}`, n: 1 }]).then((r) => r[`school-${sc.slug}`]?.[0] ?? null).catch(() => null))),
    Promise.all(plan.schools.slice(0, 3).map((sc) => loadImage(sc.image))),
  ]);
  const fallback = await fallbackPhoto();
  const libAirfield = (lib.airfield ?? []).filter(Boolean) as Img[];
  const airfield = libAirfield.length ? libAirfield : [fallback];
  const cover = lib.cover?.[0] ?? schoolLib[0] ?? schoolCovers[0] ?? airfield[0] ?? fallback;
  const qr = await QRCode.toDataURL(`${SITE_URL}/plan/${plan.id}`, { margin: 0, width: 360, color: { dark: "#0b0d0f", light: "#ffffff" } });

  const assets: Assets = {
    cover,
    airfield,
    libAirfield,
    realSA: Boolean(lib.cover?.[0] || libAirfield.length),
    life: (lib.life ?? []).filter(Boolean) as Img[],
    city: cityPhotos[`city-${citySlug}`]?.[0] ?? null,
    schools: plan.schools.slice(0, 3).map((_, i) => schoolLib[i] ?? schoolCovers[i] ?? null),
    qr,
  };
  return renderToBuffer(<PlanDoc plan={plan} a={assets} />);
}
