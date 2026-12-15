import { BadgeCheck, BarChart3, FileSignature, Inbox, LayoutDashboard, Wallet } from "lucide-react";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { pilotPlans, studentDocuments } from "@/db/schema";
import { AudiencePage } from "@/components/AudiencePage";
import { PartnerForm } from "@/components/PartnerForm";
import { getLang } from "@/lib/i18n/get-lang";
import { buildMetadata } from "@/lib/seo";
import { getPublishedSchools } from "@/lib/schools";
import { NATIONALITIES } from "@/lib/landing-data";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const lang = await getLang();
  return buildMetadata({
    path: "/for-schools",
    lang,
    title: lang === "ar" ? "لمدارس الطيران: طلاب موثّقون عبر نينو إديوكيشن" : "For Flight Schools: Verified Student Referrals | Nino Education",
    description:
      lang === "ar"
        ? "انضم لشبكة نينو: طلاب دوليون وجنوب أفريقيون موثّقون، لوحة للمدرسة، تقارير شهرية، وعمولة فقط عند التسجيل."
        : "Join Nino's partner network: passport-verified international and South African students, a school dashboard, monthly demand reports, and commission only when a student enrols.",
  });
}

export default async function ForSchools() {
  const lang = await getLang();
  const ar = lang === "ar";
  const [schools, counts] = await Promise.all([
    getPublishedSchools(),
    Promise.all([
      db.select({ n: sql<number>`count(*)::int` }).from(pilotPlans),
      db.select({ n: sql<number>`count(*)::int` }).from(studentDocuments).where(sql`${studentDocuments.status} = 'verified'`),
    ])
      .then(([a, b]) => ({ plans: Number(a[0]?.n ?? 0), verified: Number(b[0]?.n ?? 0) }))
      .catch(() => ({ plans: 0, verified: 0 })),
  ]);
  const { plans, verified } = counts;

  // Show live numbers only once they say something.
  const stats = [
    { value: String(schools.length), label: ar ? "مدرسة على نينو" : "schools on Nino" },
    { value: String(NATIONALITIES.length + 1), label: ar ? "دولة نستقطب منها الطلاب" : "source countries" },
    ...(plans >= 10 ? [{ value: String(plans), label: ar ? "خطة طيار" : "Pilot Plans built" }] : []),
    ...(verified >= 5 ? [{ value: String(verified), label: ar ? "جواز موثّق" : "passports verified" }] : []),
    { value: "24/7", label: ar ? "مستشار ذكي للطلاب" : "AI student advisor" },
  ].slice(0, 4);

  return (
    <AudiencePage
      lang={lang}
      kicker={ar ? "لمدارس الطيران" : "For flight schools"}
      title={ar ? "طلاب جاهزون وموثّقون، مباشرة إلى بريد القبول" : "Ready, verified students, straight to your admissions inbox"}
      intro={
        ar
          ? "نينو يستقطب طلابًا من الخليج وشمال أفريقيا والهند وجنوب أفريقيا، ويؤهلهم بالذكاء الاصطناعي، ويوثّق جوازاتهم، ثم يرسلهم إليك. بدون رسوم اشتراك."
          : "Nino attracts students from the Gulf, North Africa, India and South Africa, qualifies them with an AI advisor, verifies their passport and budget, then introduces them to schools that fit. No sign-up fee, no monthly fee."
      }
      heroCta={
        <a href="#join" className="rounded-full bg-nino-orange px-6 py-3 font-medium">
          {ar ? "انضم كمدرسة شريكة" : "Become a partner school"}
        </a>
      }
      stats={stats}
      stepsTitle={ar ? "كيف يعمل" : "How it works"}
      steps={
        ar
          ? [
              { title: "الطالب يتحدث مع نينو", body: "المستشار الذكي يعرف هدفه وميزانيته وتمويله ولغته وحالته الطبية، ويقترح المدارس المناسبة بأسعارها الحقيقية." },
              { title: "التوثيق", body: "الطالب يوثّق جوازه (فحص آلي للسطر المقروء آليًا وتاريخ الانتهاء والاسم) ويوقّع اتفاقيته مع نينو." },
              { title: "تصلك الإحالة", body: "ملف كامل بالحقائق التي تحتاجها، بدون بيانات التواصل. تراجعه وتقرر." },
              { title: "تقبل وتوقّع رقميًا", body: "عند القبول توقّع اتفاقية الإحالة إلكترونيًا، وتظهر لك بيانات الطالب فورًا." },
              { title: "الطالب يسجّل", body: "نتابع الطالب حتى التسجيل والتأشيرة والوصول." },
              { title: "العمولة عند الدفع فقط", body: "نسبة من أول قسط دراسي فقط، وليس من رسوم التسجيل، وتظهر لك قبل القبول." },
            ]
          : [
              { title: "The student talks to Nino", body: "Our AI advisor learns their goal, budget, funding, English and medical situation, and matches them with schools using your real fees." },
              { title: "Verified before you see them", body: "Passport checked automatically (machine-readable zone check digits, expiry, name match), and the student signs an agreement with Nino." },
              { title: "You receive a referral", body: "A complete profile with everything you need to decide. Contact details stay hidden until you accept." },
              { title: "Accept and sign digitally", body: "Accept on a private page with a drawn signature; the student's contact details are released instantly and a sealed PDF is emailed to you." },
              { title: "The student enrols", body: "We keep the student moving through admission, visa and arrival, with automatic reminders on both sides." },
              { title: "Commission only on enrolment", body: "A percentage of the first tuition payment, never the registration deposit, shown on each referral before you accept." },
            ]
      }
      benefitsTitle={ar ? "ما تحصل عليه" : "What your school gets"}
      benefits={
        ar
          ? [
              { icon: BadgeCheck, title: "طلاب موثّقون", body: "جواز موثّق، ميزانية حقيقية، واتفاقية موقعة قبل أن يصلك الطالب." },
              { icon: LayoutDashboard, title: "لوحة المدرسة", body: "رابط خاص لتحديث أسعارك ودفعاتك وإيميل القبول، وتظهر التغييرات فورًا." },
              { icon: BarChart3, title: "تقارير شهرية", body: "كم طالبًا شاهد مدرستك، طابقها، ووضعها في خطته، ومن أي دول." },
              { icon: Inbox, title: "إحالات مرتبة", body: "إحالة واحدة واضحة لكل طالب، مع تذكير تلقائي إذا لم ترد." },
              { icon: FileSignature, title: "اتفاقيات رقمية", body: "توقيع إلكتروني مع بصمة SHA-256 وملف PDF مختوم." },
              { icon: Wallet, title: "بدون تكلفة مقدمة", body: "لا اشتراك ولا رسوم شهرية. تدفع فقط عندما يسجل الطالب ويدفع." },
            ]
          : [
              { icon: BadgeCheck, title: "Verified students", body: "Verified passport, a realistic budget and a signed commitment before a student ever reaches you." },
              { icon: LayoutDashboard, title: "School dashboard", body: "A private link to keep your fees, intakes, seats and admissions email current. Changes go live instantly." },
              { icon: BarChart3, title: "Monthly demand reports", body: "How many students viewed, matched and shortlisted your school, and where they come from." },
              { icon: Inbox, title: "Clean referrals", body: "One clear referral per student, with automatic reminders so none slip through." },
              { icon: FileSignature, title: "Digital agreements", body: "Drawn e-signatures with a SHA-256 fingerprint and a sealed PDF for your records." },
              { icon: Wallet, title: "No upfront cost", body: "No listing or monthly fee. You pay only when a referred student enrols and pays tuition." },
            ]
      }
      faq={
        ar
          ? [
              { q: "كم العمولة؟", a: "بين 5% و15% من أول قسط دراسي فقط، حسب جاهزية الطالب، ولا تُحسب على رسوم التسجيل. النسبة مكتوبة في كل إحالة قبل قبولها." },
              { q: "هل نلتزم بقبول كل الطلاب؟", a: "لا. أنت تقرر في كل إحالة: قبول، طلب معلومات، أو اعتذار." },
              { q: "من أين يأتي الطلاب؟", a: "الخليج وشمال أفريقيا والسودان والهند، وجنوب أفريقيين يتدربون في بلدهم." },
            ]
          : [
              { q: "What is the commission?", a: "Between 5% and 15% of the student's first tuition payment only, depending on how ready the student is. Never on the registration deposit. The exact rate is on every referral before you accept it." },
              { q: "Do we have to accept every student?", a: "No. For each referral you choose: accept, ask for more information, or decline." },
              { q: "Where do the students come from?", a: "The Gulf, North Africa, Sudan and India, plus South Africans training at home." },
              { q: "What if a student contacts us directly?", a: "Every referral is time-stamped and signed, so a student introduced by Nino stays a Nino referral even if they later contact you directly." },
              { q: "How do we update our fees?", a: "From your school dashboard link, any time. Your monthly report email includes it too." },
            ]
      }
    >
      <section id="join" className="bg-nino-cream px-5 py-20 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <h2 className="font-display text-3xl md:text-4xl">{ar ? "اطلب الانضمام" : "Request a partnership"}</h2>
          <p className="mt-2 text-nino-ink/65">{ar ? "نرد خلال يوم عمل واحد." : "We reply within one working day."}</p>
          <div className="mt-6">
            <PartnerForm lang={lang} />
          </div>
        </div>
      </section>
    </AudiencePage>
  );
}
