import { Bell, FileText, HeartHandshake, Home, ShieldCheck, Wallet } from "lucide-react";
import { AudiencePage } from "@/components/AudiencePage";
import { AskNino } from "@/components/advisor/AskNino";
import { getLang } from "@/lib/i18n/get-lang";
import { buildMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const lang = await getLang();
  return buildMetadata({
    path: "/for-parents",
    lang,
    title: lang === "ar" ? "لأولياء الأمور: كيف ترافق ابنك ليصبح طيارًا | نينو إديوكيشن" : "For Parents: Supporting Your Child to Become a Pilot | Nino Education",
    description:
      lang === "ar"
        ? "كل ما يحتاجه ولي الأمر: التكلفة الحقيقية، الأمان، السكن، المتابعة، وكيف تعمل نينو مجانًا."
        : "What parents need to know: the real cost, safety, housing, progress updates, and how Nino works for free.",
  });
}

export default async function ForParents() {
  const lang = await getLang();
  const ar = lang === "ar";
  return (
    <AudiencePage
      lang={lang}
      kicker={ar ? "لأولياء الأمور" : "For parents"}
      title={ar ? "قرار كبير. خلّيه واضح بالأرقام." : "A big decision. Make it with real numbers."}
      intro={
        ar
          ? "نينو يبني لابنك خطة طيار بالمدارس المناسبة والتكلفة الكاملة والجدول الزمني، ويتابع كل خطوة حتى التسجيل، وتصلك التحديثات أولًا بأول. مجانًا."
          : "Nino builds your child a Pilot Plan with matched schools, the full cost and a timeline, then follows every step to enrolment, with updates along the way. Free for families."
      }
      heroCta={
        <AskNino
          prompt={ar ? "أنا ولي أمر وابني يريد أن يصبح طيارًا. كم التكلفة وكيف نبدأ؟" : "I'm a parent and my child wants to become a pilot. What does it cost and how do we start?"}
          fallbackHref={ar ? "/consultation" : "/en/consultation"}
          className="inline-flex items-center gap-2 rounded-full bg-nino-orange px-6 py-3 font-medium"
        >
          {ar ? "اسأل نينو كولي أمر" : "Ask Nino as a parent"}
        </AskNino>
      }
      stepsTitle={ar ? "كيف نرافق ابنك" : "How we walk with your child"}
      steps={
        ar
          ? [
              { title: "محادثة مع المستشار", body: "ابنك (أو أنت) يتحدث مع نينو، ويحصل على إجابات صادقة وأسعار حقيقية." },
              { title: "خطة الطيار", body: "ملف PDF بالمدارس المناسبة والميزانية الكاملة، تقدر تراجعه معه." },
              { title: "توثيق واتفاقية", body: "توثيق الجواز واتفاقية واضحة توقّع رقميًا، وتصلك نسخة." },
              { title: "المدارس ترد", body: "نرسل ملفه للمدارس التي يختارها، وتصلكم كل الردود." },
              { title: "القبول والتأشيرة", body: "نساعد في الأوراق والتأشيرة والوصول والسكن." },
              { title: "متابعة مستمرة", body: "تذكيرات وتحديثات تلقائية بكل خطوة على صفحة الخطة والإيميل." },
            ]
          : [
              { title: "A conversation with the advisor", body: "Your child (or you) talks to Nino and gets honest answers and real school fees." },
              { title: "The Pilot Plan", body: "A PDF with matched schools and the full budget you can review together." },
              { title: "Verification and agreement", body: "Passport verified and a clear agreement signed digitally, with a copy by email." },
              { title: "Schools respond", body: "We send their profile to the schools they choose, and every reply reaches you." },
              { title: "Admission and visa", body: "Help with paperwork, visa (for international students), arrival and housing." },
              { title: "Updates at every step", body: "Automatic updates on the plan page and by email, so nothing is a surprise." },
            ]
      }
      benefitsTitle={ar ? "ما يهم ولي الأمر" : "What parents care about"}
      benefits={
        ar
          ? [
              { icon: Wallet, title: "التكلفة الحقيقية", body: "رسوم التدريب من المدارس نفسها، مع السكن والمعيشة والمصاريف، بدون مفاجآت." },
              { icon: ShieldCheck, title: "مدارس معتمدة", body: "فقط مدارس معتمدة من هيئة الطيران المدني في جنوب أفريقيا SACAA." },
              { icon: Home, title: "السكن", body: "خيارات سكن قريبة من المطارات وأسعارها معروفة مسبقًا." },
              { icon: Bell, title: "تحديثات", body: "تعرف متى رد المدرسة ومتى يحتاج ابنك خطوة جديدة." },
              { icon: FileText, title: "كل شيء مكتوب", body: "الخطة والاتفاقية بصيغة PDF تحتفظ بها." },
              { icon: HeartHandshake, title: "مجاني للعائلة", body: "المدرسة هي التي تدفع لنا، والترشيح حسب احتياج ابنك فقط." },
            ]
          : [
              { icon: Wallet, title: "The real cost", body: "Fees from the schools themselves, plus housing, living and extras. No surprises." },
              { icon: ShieldCheck, title: "Approved schools only", body: "Only schools approved by the South African Civil Aviation Authority (SACAA)." },
              { icon: Home, title: "Housing", body: "Places to stay near the airfields, with prices known in advance." },
              { icon: Bell, title: "Updates", body: "Know when a school replies and when your child has a next step." },
              { icon: FileText, title: "Everything in writing", body: "The plan and the agreement as PDFs you keep." },
              { icon: HeartHandshake, title: "Free for families", body: "Schools pay us; recommendations follow your child's needs and budget only." },
            ]
      }
      faq={
        ar
          ? [
              { q: "هل نينو مجانية فعلًا؟", a: "نعم. المدارس الشريكة تدفع لنا رسوم إحالة عند تسجيل الطالب. لا ندفعك أي شيء." },
              { q: "كم تكلف رخصة الطيار التجاري؟", a: "في جنوب أفريقيا من الصفر حتى CPL تقريبًا 40,000 إلى 55,000 دولار رسوم تدريب، قبل السكن والمعيشة. خطة الطيار تعطيك الرقم الكامل لكل مدرسة." },
              { q: "هل جنوب أفريقيا آمنة للطلاب؟", a: "مثل أي بلد كبير، تختلف المناطق. نرشح سكنًا قريبًا من المطارات في مناطق يسكنها الطلاب، ونعطي نصائح الوصول والتنقل." },
              { q: "هل الرخصة معترف بها في بلدنا؟", a: "رخصة SACAA وفق معايير ICAO، وتحوّل في أغلب الدول بعد اختبارات التحويل. تجد تفاصيل كل دولة في أدلتنا." },
            ]
          : [
              { q: "Is Nino really free?", a: "Yes. Partner schools pay us a referral fee when a student enrols. Families pay us nothing." },
              { q: "What does a commercial pilot licence cost?", a: "In South Africa, zero to CPL is roughly $40,000–55,000 in training fees before housing and living. The Pilot Plan gives the full number for each matched school." },
              { q: "Is South Africa safe for students?", a: "Like any large country, it depends on the area. We suggest student housing near the airfields and give arrival and getting-around advice." },
              { q: "Is the licence recognised at home?", a: "A SACAA licence follows ICAO standards and can be converted in most countries after conversion exams. Each country guide explains the process." },
            ]
      }
    />
  );
}
