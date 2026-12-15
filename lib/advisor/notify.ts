import { randomUUID } from "crypto";
import { desc, eq, like, and } from "drizzle-orm";
import { db } from "@/db/client";
import { applicationEvents, pilotPlans } from "@/db/schema";
import { sendEmail } from "@/lib/email";
import { SITE_URL } from "@/lib/constants";
import { StudentNoticeEmail } from "@/emails/StudentNotice";
import type { StudentProfile } from "./profile";

// The student's automatic communication channel. Every step of the
// journey calls notifyStudent(), which does two things:
//   1. emails the student (in their language) with the next step, and
//   2. records the same message as an update on their plan page, so the
//      plan page is a running timeline of their journey.

export type JourneyEvent =
  | "passport_verified"
  | "passport_review"
  | "passport_rejected"
  | "agreement_signed"
  | "sent_to_schools"
  | "school_viewed"
  | "school_interested"
  | "school_needs_info"
  | "school_declined"
  | "enrolled"
  | "reminder_passport"
  | "reminder_sign"
  | "reminder_send";

type Copy = { subject: string; title: string; body: string; cta: string };

function copy(lang: "ar" | "en", ev: JourneyEvent, first: string, x: { school?: string; schools?: string }): Copy {
  const ar = lang === "ar";
  const open = ar ? "افتح خطتي" : "Open my plan";
  const m: Record<JourneyEvent, Copy> = {
    passport_verified: ar
      ? { subject: `✅ تم توثيق جوازك يا ${first}`, title: "جوازك موثّق!", body: "تحققنا من جواز سفرك بنجاح. الخطوة التالية: وقّع اتفاقية التمثيل على صفحة خطتك، ثم اختر المدارس ونرسل لها ملفك الموثّق.", cta: open }
      : { subject: `✅ Your passport is verified, ${first}`, title: "Passport verified!", body: "Your passport checked out. Next: sign your representation agreement on your plan page, then choose your schools and we'll send them your verified profile.", cta: open },
    passport_review: ar
      ? { subject: "استلمنا جوازك — قيد المراجعة", title: "جوازك قيد المراجعة", body: "استلمنا صورة جوازك وسيراجعها فريقنا يدويًا خلال 24 ساعة. سنبلغك فور الانتهاء.", cta: open }
      : { subject: "We received your passport — under review", title: "Passport under review", body: "We received your passport and our team will review it by hand within 24 hours. We'll let you know as soon as it's done.", cta: open },
    passport_rejected: ar
      ? { subject: "نحتاج صورة جواز أوضح", title: "لم نتمكن من التحقق", body: "لم نتمكن من قبول صورة الجواز: إما أنها ليست صفحة بيانات جواز ساري، أو أن الاسم فيه لا يطابق اسم المتقدم. ارفع صورة واضحة لصفحة البيانات لجوازك أنت.", cta: open }
      : { subject: "We need a clearer passport photo", title: "We couldn't verify it", body: "We couldn't accept the passport photo: either it isn't the data page of a valid passport, or the name doesn't match the applicant. Upload a clear photo of the data page of your own passport.", cta: open },
    agreement_signed: ar
      ? { subject: "✍️ تم توقيع اتفاقيتك", title: "تم التوقيع!", body: "مرفقة نسختك الموقّعة. الخطوة الأخيرة: اختر المدارس من صفحة خطتك ونرسل لها ملفك الموثّق فورًا.", cta: open }
      : { subject: "✍️ Your agreement is signed", title: "Signed!", body: "Your signed copy is attached. Last step: choose your schools on your plan page and we'll send them your verified profile straight away.", cta: open },
    sent_to_schools: ar
      ? { subject: `📨 أرسلنا ملفك إلى ${x.schools}`, title: "ملفك وصل للمدارس", body: `أرسلنا ملفك الموثّق إلى: ${x.schools}. المدارس عادة ترد خلال أيام قليلة، وسنبلغك فور أي رد.`, cta: open }
      : { subject: `📨 Your profile was sent to ${x.schools}`, title: "Your profile is with the schools", body: `We sent your verified profile to: ${x.schools}. Schools usually respond within a few days, and we'll tell you the moment they do.`, cta: open },
    school_viewed: ar
      ? { subject: `👀 ${x.school} فتحت ملفك`, title: "المدرسة تراجع ملفك", body: `${x.school} فتحت ملفك الآن. سنبلغك فور ردها.`, cta: open }
      : { subject: `👀 ${x.school} opened your profile`, title: "The school is reviewing you", body: `${x.school} just opened your profile. We'll tell you as soon as they respond.`, cta: open },
    school_interested: ar
      ? { subject: `🎉 ${x.school} مهتمة بك`, title: `${x.school} مهتمة بملفك!`, body: "راجعت المدرسة ملفك الموثّق ووقّعت اتفاقيتها معنا. سيتواصل معك فريق نينو خلال 24 ساعة لترتيب القبول والرسوم والتأشيرة.", cta: open }
      : { subject: `🎉 ${x.school} is interested in you`, title: `${x.school} is interested!`, body: "The school reviewed your verified profile and signed its agreement with us. Nino's team will contact you within 24 hours to arrange admission, fees and visa.", cta: open },
    school_needs_info: ar
      ? { subject: `${x.school} لديها سؤال`, title: "المدرسة تحتاج معلومة", body: `${x.school} طلبت معلومات إضافية عن ملفك. سيتواصل معك فريق نينو قريبًا، ويمكنك سؤال نينو الذكي في أي وقت.`, cta: open }
      : { subject: `${x.school} has a question`, title: "The school needs a detail", body: `${x.school} asked for more information about your profile. Nino's team will contact you shortly, and you can ask Nino AI anytime.`, cta: open },
    school_declined: ar
      ? { subject: "تحديث على طلبك", title: "لا تقلق، عندك خيارات", body: `${x.school} لن تكمل مع ملفك هذه المرة. خطتك فيها مدارس أخرى مناسبة، ويمكنك إرسال ملفك لها من صفحة خطتك.`, cta: open }
      : { subject: "An update on your application", title: "Don't worry, you have options", body: `${x.school} won't be moving forward this time. Your plan has other good-fit schools, and you can send your profile to them from your plan page.`, cta: open },
    enrolled: ar
      ? { subject: `🛫 مبروك يا ${first}!`, title: "أنت رسميًا طالب طيار!", body: `تم تسجيلك في ${x.school}. فريق نينو معك في التأشيرة والسفر والسكن حتى أول رحلة تدريب. مبروك!`, cta: open }
      : { subject: `🛫 Congratulations, ${first}!`, title: "You're officially a student pilot!", body: `You're enrolled at ${x.school}. Nino's team is with you for visa, travel and housing all the way to your first flight. Congratulations!`, cta: open },
    reminder_passport: ar
      ? { subject: `${first}، خطوة واحدة وتوصل ملفك للمدارس ✈️`, title: "خطتك تنتظرك", body: "ارفع صورة جواز سفرك على صفحة خطتك. نتحقق منها خلال دقيقة، ثم توقّع وتختار مدارسك.", cta: open }
      : { subject: `${first}, one step to reach the schools ✈️`, title: "Your plan is waiting", body: "Upload your passport photo on your plan page. We verify it in about a minute, then you sign and pick your schools.", cta: open },
    reminder_sign: ar
      ? { subject: "باقي توقيعك فقط ✍️", title: "جوازك موثّق — باقي التوقيع", body: "وقّع اتفاقية التمثيل على صفحة خطتك (أقل من دقيقة) ونرسل ملفك للمدارس مباشرة.", cta: open }
      : { subject: "Just your signature left ✍️", title: "Passport verified — one signature left", body: "Sign your representation agreement on your plan page (under a minute) and we'll send your profile to schools right away.", cta: open },
    reminder_send: ar
      ? { subject: "ملفك جاهز للمدارس 📨", title: "ملفك موثّق وموقّع", body: "كل شيء جاهز! اختر المدارس من صفحة خطتك ونرسل ملفك الآن.", cta: open }
      : { subject: "Your profile is ready for schools 📨", title: "Verified and signed", body: "Everything's ready! Pick your schools on your plan page and we'll send your profile now.", cta: open },
  };
  return m[ev];
}

export async function notifyStudent(
  planId: string,
  ev: JourneyEvent,
  x: { school?: string; schools?: string; attachments?: { filename: string; content: Buffer }[] } = {},
) {
  try {
    const [plan] = await db.select().from(pilotPlans).where(eq(pilotPlans.id, planId)).limit(1);
    if (!plan) return;
    const lang = plan.lang === "en" ? "en" : "ar";
    const p = plan.profile as StudentProfile;
    const first = plan.studentName.split(/\s+/)[0] || plan.studentName;
    const c = copy(lang, ev, first, x);
    // South Africans don't need a visa or flights.
    if (ev === "enrolled" && p.country === "ZA")
      c.body =
        lang === "ar"
          ? `تم تسجيلك في ${x.school}. فريق نينو معك حتى أول رحلة تدريب. مبروك!`
          : `You're enrolled at ${x.school}. Nino's team is with you all the way to your first training flight. Congratulations!`;

    if (plan.applicationId) {
      await db.insert(applicationEvents).values({
        id: randomUUID(),
        applicationId: plan.applicationId,
        type: `notice:${ev}`,
        message: `${c.title} — ${c.body}`,
        createdAt: new Date().toISOString(),
      });
    }
    if (p.email) {
      await sendEmail({
        to: p.email,
        subject: c.subject,
        react: StudentNoticeEmail({ lang, title: c.title, body: c.body, ctaUrl: `${SITE_URL}/plan/${planId}`, ctaLabel: c.cta }),
        attachments: x.attachments,
      });
    }
    // Parents get the same journey updates, framed for them.
    if (p.parentEmail && p.parentEmail !== p.email && ev !== "school_viewed") {
      await sendEmail({
        to: p.parentEmail,
        subject: lang === "ar" ? `تحديث عن رحلة ${first}: ${c.title}` : `Update on ${first}'s pilot journey: ${c.title}`,
        react: StudentNoticeEmail({
          lang,
          title: lang === "ar" ? `${first}: ${c.title}` : `${first}: ${c.title}`,
          body:
            (lang === "ar"
              ? `${p.parentName ? `أهلًا ${p.parentName}، ` : ""}هذا تحديث تلقائي عن رحلة ${first} لدراسة الطيران مع نينو إديوكيشن:\n\n`
              : `${p.parentName ? `Hello ${p.parentName}, ` : ""}here is an automatic update on ${first}'s pilot training journey with Nino Education:\n\n`) + c.body,
          ctaUrl: `${SITE_URL}/plan/${planId}`,
          ctaLabel: lang === "ar" ? "افتح خطة الطيار" : "Open the Pilot Plan",
        }),
      }).catch(() => {});
    }
  } catch (err) {
    console.error(`[notify] ${ev} failed:`, err);
  }
}

/** The updates feed shown on the plan page. */
export async function planUpdates(applicationId: string | null) {
  if (!applicationId) return [];
  return db
    .select({ type: applicationEvents.type, message: applicationEvents.message, createdAt: applicationEvents.createdAt })
    .from(applicationEvents)
    .where(and(eq(applicationEvents.applicationId, applicationId), like(applicationEvents.type, "notice:%")))
    .orderBy(desc(applicationEvents.createdAt))
    .limit(20);
}

/** A one-off message on the student's timeline + email (and parent). */
export async function notifyCustom(planId: string, msg: { ar: { title: string; body: string }; en: { title: string; body: string } }, type = "notice:custom") {
  try {
    const [plan] = await db.select().from(pilotPlans).where(eq(pilotPlans.id, planId)).limit(1);
    if (!plan) return;
    const lang = plan.lang === "en" ? "en" : "ar";
    const c = msg[lang];
    const p = plan.profile as StudentProfile;
    if (plan.applicationId)
      await db.insert(applicationEvents).values({ id: randomUUID(), applicationId: plan.applicationId, type, message: `${c.title} — ${c.body}`, createdAt: new Date().toISOString() });
    for (const to of [p.email, p.parentEmail !== p.email ? p.parentEmail : undefined].filter(Boolean) as string[])
      await sendEmail({
        to,
        subject: c.title,
        react: StudentNoticeEmail({ lang, title: c.title, body: c.body, ctaUrl: `${SITE_URL}/plan/${planId}`, ctaLabel: lang === "ar" ? "افتح الخطة" : "Open the plan" }),
      }).catch(() => {});
  } catch (err) {
    console.error("[notify] custom failed:", err);
  }
}
