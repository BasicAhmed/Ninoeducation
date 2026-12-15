import path from "path";
import { Document, Font, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { SITE_URL, WHATSAPP_NUMBER } from "@/lib/constants";
import type { PlanView } from "@/lib/advisor/plans";

// The branded Pilot Plan PDF. Rendered on the server, attached to the
// welcome email and downloadable from the plan page.

const root = process.cwd();
// Two families: the Arabic subset has no Latin letters or digits, so
// every text style lists the Latin family first and falls back to Arabic.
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
// Keep words whole; the default hyphenation splits Arabic badly.
Font.registerHyphenationCallback((w) => [w]);

const C = { orange: "#fe5200", ink: "#0b0d0f", cream: "#f6f4f1", line: "#e6e1da", muted: "#6b6f73", white: "#ffffff" };

const s = StyleSheet.create({
  page: { fontFamily: ["PlexLatin", "Plex"] as unknown as string, fontSize: 10.5, color: C.ink, backgroundColor: C.white, paddingBottom: 56 },
  cover: { backgroundColor: C.ink, color: C.white, padding: 48, height: 330 },
  body: { paddingHorizontal: 44, paddingTop: 28 },
  h2: { fontSize: 15, fontWeight: 700, marginBottom: 8, marginTop: 14 },
  muted: { color: C.muted },
  card: { borderWidth: 1, borderColor: C.line, borderRadius: 10, padding: 14, marginBottom: 10 },
  chip: { backgroundColor: C.cream, borderRadius: 999, paddingVertical: 3, paddingHorizontal: 8, fontSize: 9, marginTop: 4 },
  footer: { position: "absolute", bottom: 22, left: 44, right: 44, fontSize: 8.5, color: C.muted, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 8 },
});

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

const T = {
  ar: {
    title: "خطة الطيار",
    for: "أُعدّت خصيصًا لـ",
    ref: "رقم الخطة",
    date: "التاريخ",
    profile: "ملفك",
    goal: "الهدف",
    budget: "الميزانية",
    start: "البدء",
    months: (m: number) => (m === 0 ? "فورًا" : `خلال ${m} شهر`),
    country: "البلد",
    schools: "المدارس المناسبة لك",
    from: "من",
    duration: "المدة",
    monthsShort: "شهر",
    housing: "سكن متاح",
    why: "لماذا تناسبك",
    budgetTitle: "ميزانيتك الكاملة",
    budgetFor: "على أساس",
    tuition: "رسوم التدريب",
    housingCost: "السكن",
    living: "المعيشة",
    extras: "التأشيرة والفحص الطبي والمصاريف الإدارية",
    total: "الإجمالي التقديري",
    timeline: "الجدول الزمني",
    steps: [
      ["الشهر 0", "اختيار المدرسة والقبول، الفحص الطبي، أوراق التأشيرة"],
      ["الشهر 1–2", "التأشيرة والسفر والسكن، وبدء الدراسة النظرية"],
      ["الشهر 2–6", "التدريب حتى رخصة PPL"],
      ["الشهر 6–14", "تجميع الساعات، الطيران الآلي، وامتحانات SACAA"],
      ["الشهر 12–18", "اختبار رخصة الطيار التجاري CPL"],
    ],
    next: "خطواتك القادمة",
    parents: "لولي الأمر",
    parentsText:
      "نينو إديوكيشن خدمة مجانية للطالب، تدفع لنا المدرسة رسوم إحالة. نرشح المدارس حسب احتياج ابنك وميزانيته، ونتابعه من القبول والتأشيرة حتى الوصول والتدريب.",
    contact: "تواصل معنا",
    disclaimer: "الأسعار تقديرية وتتغير حسب المدرسة وسعر الصرف. تأكد من السعر النهائي مع المدرسة قبل الدفع.",
    goals: { PPL: "رخصة طيار خاص PPL", CPL: "رخصة طيار تجاري CPL", CPL_IR: "CPL مع الطيران الآلي", ATPL_INTEGRATED: "برنامج ATPL متكامل", undecided: "لم يُحدد بعد" },
  },
  en: {
    title: "Pilot Plan",
    for: "Prepared for",
    ref: "Plan ID",
    date: "Date",
    profile: "Your profile",
    goal: "Goal",
    budget: "Budget",
    start: "Start",
    months: (m: number) => (m === 0 ? "Now" : `Within ${m} months`),
    country: "Country",
    schools: "Schools that fit you",
    from: "From",
    duration: "Duration",
    monthsShort: "months",
    housing: "Housing available",
    why: "Why it fits",
    budgetTitle: "Your full budget",
    budgetFor: "Based on",
    tuition: "Training fees",
    housingCost: "Housing",
    living: "Living costs",
    extras: "Visa, medical and admin",
    total: "Estimated total",
    timeline: "Timeline",
    steps: [
      ["Month 0", "Choose a school, admission, medical, visa paperwork"],
      ["Month 1–2", "Visa, travel, housing, start ground school"],
      ["Month 2–6", "Training to PPL"],
      ["Month 6–14", "Hour building, instrument flying and SACAA exams"],
      ["Month 12–18", "Commercial Pilot Licence (CPL) test"],
    ],
    next: "Your next steps",
    parents: "For parents",
    parentsText:
      "Nino Education is free for students; schools pay us a referral fee. We recommend schools based on your child's needs and budget, and support them from admission and visa through arrival and training.",
    contact: "Contact us",
    disclaimer: "Prices are estimates and vary by school and exchange rate. Confirm final pricing with the school before paying.",
    goals: { PPL: "Private Pilot Licence (PPL)", CPL: "Commercial Pilot Licence (CPL)", CPL_IR: "CPL with Instrument Rating", ATPL_INTEGRATED: "Integrated ATPL", undecided: "Not decided yet" },
  },
};

function Footer({ row }: { row: "row" | "row-reverse" }) {
  return (
    <View style={[s.footer, { flexDirection: row, justifyContent: "space-between" }]} fixed>
      <Text>Nino Education · ninoeducation.com</Text>
      <Text>WhatsApp +{WHATSAPP_NUMBER}</Text>
    </View>
  );
}

function PlanDoc({ plan }: { plan: PlanView }) {
  const ar = plan.lang === "ar";
  const t = T[plan.lang];
  const align = ar ? ("right" as const) : ("left" as const);
  const row = ar ? ("row-reverse" as const) : ("row" as const);
  const p = plan.profile;
  const top = plan.schools[0];
  const logo = path.join(root, "lib/pdf/assets/icon-white.png");
  const date = new Date(plan.createdAt).toLocaleDateString(ar ? "ar-EG" : "en-GB", { year: "numeric", month: "long", day: "numeric" });



  return (
    <Document title={`${t.title} — ${plan.studentName}`} author="Nino Education">
      <Page size="A4" style={s.page}>
        <View style={s.cover}>
          <View style={{ flexDirection: row, justifyContent: "space-between", alignItems: "center" }}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <View style={{ flexDirection: row, alignItems: "center", gap: 10 }}>
              <Image src={logo} style={{ width: 44, height: 44 }} />
              <Text style={{ fontSize: 13, fontWeight: 700 }}>{ar ? "نينو إديوكيشن" : "Nino Education"}</Text>
            </View>
            <Text style={{ fontSize: 9, color: "#ffffff99" }}>{t.ref}: {plan.id.slice(0, 8).toUpperCase()}</Text>
          </View>
          <Text style={{ fontSize: 11, color: C.orange, marginTop: 50, textAlign: align, letterSpacing: 2 }}>{t.title.toUpperCase()}</Text>
          <Text style={{ fontSize: 30, fontWeight: 700, marginTop: 6, textAlign: align }}>{plan.studentName}</Text>
          <Text style={{ fontSize: 12, color: "#ffffffbb", marginTop: 6, textAlign: align }}>
            {t.goals[p.licenceGoal ?? "undecided"]} · {date}
          </Text>
          {plan.summary ? <Text style={{ fontSize: 11, color: "#ffffffdd", marginTop: 18, lineHeight: 1.6, textAlign: align }}>{plan.summary}</Text> : null}
        </View>

        <View style={s.body}>
          <Text style={[s.h2, { textAlign: align }]}>{t.profile}</Text>
          <View style={{ flexDirection: row, gap: 8 }}>
            {[
              [t.goal, t.goals[p.licenceGoal ?? "undecided"]],
              [t.budget, p.budgetUsd ? usd(p.budgetUsd) : "—"],
              [t.start, p.startMonths !== undefined ? t.months(p.startMonths) : "—"],
              [t.country, plan.countryName ?? "—"],
            ].map(([k, v]) => (
              <View key={k} style={{ flex: 1, backgroundColor: C.cream, borderRadius: 8, padding: 10 }}>
                <Text style={{ fontSize: 8.5, color: C.muted, textAlign: align }}>{k}</Text>
                <Text style={{ fontSize: 11, fontWeight: 700, marginTop: 3, textAlign: align }}>{v}</Text>
              </View>
            ))}
          </View>

          <Text style={[s.h2, { textAlign: align }]}>{t.schools}</Text>
          {plan.schools.map((sc, i) => (
            <View key={sc.slug} style={s.card} wrap={false}>
              <View style={{ flexDirection: row, justifyContent: "space-between" }}>
                <Text style={{ fontSize: 13, fontWeight: 700, textAlign: align }}>
                  {i + 1}. {ar ? sc.nameAr : sc.name}
                </Text>
                <Text style={{ fontSize: 11, fontWeight: 700, color: C.orange }}>
                  {t.from} {usd(sc.priceMinUsd)}
                </Text>
              </View>
              <Text style={[s.muted, { marginTop: 3, textAlign: align }]}>
                {sc.city} · {sc.airport} · {t.duration} {sc.durationMonths} {t.monthsShort}
                {sc.hasAccommodation ? ` · ${t.housing}` : ""}
              </Text>
              {sc.reason ? (
                <Text style={{ marginTop: 6, lineHeight: 1.6, textAlign: align }}>
                  <Text style={{ fontWeight: 700 }}>{t.why}: </Text>
                  {sc.reason}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
        <Footer row={row} />
      </Page>

      <Page size="A4" style={s.page}>
        <View style={s.body}>
          {top ? (
            <>
              <Text style={[s.h2, { textAlign: align, marginTop: 0 }]}>{t.budgetTitle}</Text>
              <Text style={[s.muted, { textAlign: align, marginBottom: 8 }]}>
                {t.budgetFor}: {ar ? top.nameAr : top.name} · {top.budget.months} {t.monthsShort}
              </Text>
              {[
                [t.tuition, `${usd(top.budget.tuitionMin)} – ${usd(top.budget.tuitionMax)}`],
                [t.housingCost, usd(top.budget.housing)],
                [t.living, usd(top.budget.living)],
                [t.extras, usd(top.budget.extras)],
              ].map(([k, v]) => (
                <View key={k} style={{ flexDirection: row, justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: C.line, paddingVertical: 7 }}>
                  <Text>{k}</Text>
                  <Text>{v}</Text>
                </View>
              ))}
              <View style={{ flexDirection: row, justifyContent: "space-between", backgroundColor: C.ink, borderRadius: 8, padding: 12, marginTop: 8 }}>
                <Text style={{ color: C.white, fontWeight: 700 }}>{t.total}</Text>
                <Text style={{ color: C.orange, fontWeight: 700, fontSize: 13 }}>
                  {usd(top.budget.totalMin)} – {usd(top.budget.totalMax)}
                </Text>
              </View>
            </>
          ) : null}

          <Text style={[s.h2, { textAlign: align }]}>{t.timeline}</Text>
          {t.steps.map(([when, what]) => (
            <View key={when} style={{ flexDirection: row, marginBottom: 7, gap: 10 }}>
              <Text style={{ width: 80, fontWeight: 700, color: C.orange, textAlign: align }}>{when}</Text>
              <Text style={{ flex: 1, textAlign: align }}>{what}</Text>
            </View>
          ))}

          {plan.nextSteps.length ? (
            <>
              <Text style={[s.h2, { textAlign: align }]}>{t.next}</Text>
              {plan.nextSteps.map((step, i) => (
                <View key={i} style={{ flexDirection: row, marginBottom: 6, gap: 8 }}>
                  <Text style={{ fontWeight: 700, color: C.orange }}>{i + 1}</Text>
                  <Text style={{ flex: 1, textAlign: align, lineHeight: 1.5 }}>{step}</Text>
                </View>
              ))}
            </>
          ) : null}

          <View style={{ flexDirection: row, gap: 10, marginTop: 14 }} wrap={false}>
            <View style={{ flex: 3, backgroundColor: C.cream, borderRadius: 10, padding: 12 }}>
              <Text style={{ fontWeight: 700, textAlign: align }}>{t.parents}</Text>
              <Text style={{ marginTop: 4, lineHeight: 1.5, textAlign: align, fontSize: 9.5 }}>{t.parentsText}</Text>
            </View>
            <View style={{ flex: 2, borderWidth: 1, borderColor: C.orange, borderRadius: 10, padding: 12 }}>
              <Text style={{ fontWeight: 700, textAlign: align }}>{t.contact}</Text>
              <Text style={{ marginTop: 4, textAlign: align, fontSize: 9.5 }}>WhatsApp +{WHATSAPP_NUMBER}</Text>
              <Text style={{ marginTop: 2, textAlign: align, fontSize: 9.5 }}>ninoeducation.com</Text>
            </View>
          </View>

          <Text style={[s.muted, { fontSize: 8.5, marginTop: 14, textAlign: align }]}>{t.disclaimer}</Text>
        </View>
        <Footer row={row} />
      </Page>
    </Document>
  );
}

export function renderPlanPdf(plan: PlanView) {
  return renderToBuffer(<PlanDoc plan={plan} />);
}
