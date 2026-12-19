"use client";

// The in-chat application form ("عاوز أقدم"). Nino asks one short question
// at a time and the student answers in a small card instead of typing.
// Only for students who already had a call with a Nino consultant.

import { useEffect, useMemo, useState } from "react";
import { BedDouble, Check, Clock, MapPin, PhoneCall } from "lucide-react";
import { track } from "@vercel/analytics";
import { CONSULTANTS } from "@/lib/consultants";
import { COUNTRIES, PRIORITY_COUNTRY_CODES } from "@/lib/countries";
import { localHref } from "@/lib/i18n/href";
import { applySchoolsAction, submitConsultantApplication, type ApplyResult, type ApplySchool } from "@/lib/advisor/apply-flow";
import type { Funding, LicenceGoal } from "@/lib/advisor/profile";

type Lang = "ar" | "en";
type Step = "call" | "nocall" | "consultant" | "identity" | "origin" | "program" | "schools" | "contact" | "ready" | "sending";

const T = {
  ar: {
    call: "قبل أن نبدأ: هل أجريت مكالمة مع أحد مستشاري نينو؟",
    yes: "نعم، أجريت المكالمة",
    no: "لا، ليس بعد",
    nocall: "التقديم من هنا مخصص لمن أجرى مكالمة مع أحد مستشارينا، حتى نتأكد أن البرنامج والمدرسة مناسبان لك قبل إرسال ملفك.\n\nاحجز مكالمة مجانية، وبعدها ارجع واضغط «عاوز أقدم».",
    book: "احجز مكالمة مع مستشار",
    consultant: "ممتاز. من هو المستشار الذي تحدثت معه؟",
    identity: "ما اسمك الكامل كما هو مكتوب في جواز السفر، وكم عمرك؟",
    nameL: "الاسم الكامل (كما في الجواز)",
    ageL: "العمر",
    origin: "ما جنسيتك، وفي أي بلد تقيم حاليًا؟",
    nat: "الجنسية",
    res: "بلد الإقامة",
    choose: "اختر…",
    program: "أي برنامج ستلتحق به؟",
    programs: { PPL: "رخصة الطيار الخاص PPL", CPL: "رخصة الطيار التجاري CPL", CPL_IR: "CPL مع الطيران الآلي IR", ATPL_INTEGRATED: "برنامج ATPL المتكامل" },
    schools: (c: string) => `اختر المدرسة التي رشحها لك مستشارك ${c}. يمكنك اختيار مدرسة واحدة أو مدرستين كحد أقصى.`,
    search: "ابحث عن المدرسة…",
    picked: (n: number) => `تم اختيار ${n} من 2`,
    months: "شهر",
    housing: "سكن",
    contact: "أين نرسل لك خطة الطيار وتحديثات طلبك؟",
    email: "البريد الإلكتروني",
    wa: "رقم الواتساب (مع رمز الدولة)",
    ready: "آخر سؤال: ما ميزانيتك، ومن سيموّل الدراسة، ومتى تريد البدء؟",
    budget: "الميزانية الإجمالية",
    budgets: [["أقل من 30 ألف دولار", 25000], ["30 – 45 ألف دولار", 38000], ["45 – 60 ألف دولار", 52000], ["أكثر من 60 ألف دولار", 65000]] as [string, number][],
    funding: "التمويل",
    fundings: [["ذاتي", "self"], ["الأسرة", "family"], ["جهة راعية", "sponsor"], ["قرض", "loan"]] as [string, Funding][],
    start: "موعد البدء",
    starts: [["خلال 3 أشهر", 2], ["3 – 6 أشهر", 5], ["6 – 12 شهرًا", 9], ["بعد سنة", 15]] as [string, number][],
    next: "التالي",
    submit: "إرسال الطلب",
    sending: "نجهز خطتك…",
    cancel: "إلغاء",
    errors: {
      name: "اكتب الاسم الكامل (الاسم الأول واسم العائلة) كما في الجواز.",
      age: "العمر يجب أن يكون بين 16 و65.",
      country: "اختر الجنسية وبلد الإقامة.",
      email: "البريد الإلكتروني غير صحيح.",
      whatsapp: "رقم الواتساب غير صحيح.",
      schools: "اختر مدرسة واحدة على الأقل.",
      pick: "اختر إجابة لكل سؤال.",
      rate_limited: "محاولات كثيرة اليوم. احجز مكالمة وسيكمل مستشارك معك.",
      failed: "تعذر إرسال الطلب. حاول مرة أخرى.",
    },
  },
  en: {
    call: "Before we start: have you had a call with one of Nino's consultants?",
    yes: "Yes, I've had the call",
    no: "No, not yet",
    nocall: "Applying here is for students who have had a call with one of our consultants, so we can make sure the programme and school are right for you before your file is sent.\n\nBook a free call, then come back and tap “I want to apply”.",
    book: "Book a call with a consultant",
    consultant: "Great. Which consultant did you speak with?",
    identity: "What is your full name exactly as written in your passport, and how old are you?",
    nameL: "Full name (as in passport)",
    ageL: "Age",
    origin: "What is your nationality, and which country do you live in now?",
    nat: "Nationality",
    res: "Country of residence",
    choose: "Choose…",
    program: "Which programme will you join?",
    programs: { PPL: "Private Pilot Licence (PPL)", CPL: "Commercial Pilot Licence (CPL)", CPL_IR: "CPL with Instrument Rating", ATPL_INTEGRATED: "Integrated ATPL" },
    schools: (c: string) => `Choose the school your consultant ${c} recommended. You can pick one school, or two at most.`,
    search: "Search schools…",
    picked: (n: number) => `${n} of 2 selected`,
    months: "months",
    housing: "Housing",
    contact: "Where should we send your Pilot Plan and application updates?",
    email: "Email",
    wa: "WhatsApp number (with country code)",
    ready: "Last question: your budget, who is funding your training, and when you want to start.",
    budget: "Total budget",
    budgets: [["Under $30,000", 25000], ["$30,000 – $45,000", 38000], ["$45,000 – $60,000", 52000], ["Over $60,000", 65000]] as [string, number][],
    funding: "Funding",
    fundings: [["Myself", "self"], ["Family", "family"], ["Sponsor", "sponsor"], ["Loan", "loan"]] as [string, Funding][],
    start: "Start",
    starts: [["Within 3 months", 2], ["3 – 6 months", 5], ["6 – 12 months", 9], ["In a year or more", 15]] as [string, number][],
    next: "Next",
    submit: "Submit application",
    sending: "Preparing your plan…",
    cancel: "Cancel",
    errors: {
      name: "Enter your full name (first and family name) as in your passport.",
      age: "Age must be between 16 and 65.",
      country: "Choose your nationality and country of residence.",
      email: "That email doesn't look right.",
      whatsapp: "That WhatsApp number doesn't look right.",
      schools: "Choose at least one school.",
      pick: "Please answer each question.",
      rate_limited: "Too many attempts today. Book a call and your consultant will continue with you.",
      failed: "The application couldn't be sent. Please try again.",
    },
  },
};

const input = "w-full rounded-xl border border-nino-line bg-nino-cream px-3.5 py-2.5 text-base outline-none focus:border-nino-orange";
const chip = (on: boolean) =>
  `rounded-full border px-3.5 py-2 text-sm transition active:scale-95 ${on ? "border-nino-orange bg-nino-orange text-white" : "border-nino-ink/15 bg-white hover:border-nino-orange"}`;

function Bot({ children }: { children: React.ReactNode }) {
  return <div className="max-w-[88%] whitespace-pre-line rounded-2xl rounded-ss-md bg-white px-4 py-3 shadow-sm">{children}</div>;
}
function Me({ children }: { children: React.ReactNode }) {
  return <div className="ms-auto w-fit max-w-[85%] rounded-2xl rounded-se-md bg-nino-orange px-4 py-2.5 text-white">{children}</div>;
}
function Card({ children }: { children: React.ReactNode }) {
  return <div className="space-y-3 rounded-2xl border border-nino-line bg-white p-4 shadow-sm">{children}</div>;
}

export function ApplyFlow({
  lang,
  sessionId,
  page,
  local,
  onDone,
  onCancel,
  onStep,
}: {
  lang: Lang;
  sessionId: string | null;
  page: string;
  local: boolean;
  onDone: (r: Extract<ApplyResult, { ok: true }>, summary: string) => void;
  onCancel: () => void;
  onStep?: () => void;
}) {
  const t = T[lang];
  const [step, setStep] = useState<Step>("call");
  const [log, setLog] = useState<{ q: string; a: string }[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const [consultant, setConsultant] = useState("");
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [country, setCountry] = useState("");
  const [residence, setResidence] = useState("");
  const [goal, setGoal] = useState<LicenceGoal | "">("");
  const [schools, setSchools] = useState<string[]>([]);
  const [email, setEmail] = useState("");
  const [wa, setWa] = useState("");
  const [budget, setBudget] = useState<number | null>(null);
  const [funding, setFunding] = useState<Funding | "">("");
  const [start, setStart] = useState<number | null>(null);

  const [list, setList] = useState<ApplySchool[] | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    track("apply_flow_step", { step });
    const id = setTimeout(() => onStep?.(), 60);
    return () => clearTimeout(id);
  }, [step, err, list]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (step === "schools" && !list) applySchoolsAction(lang, local).then(setList).catch(() => setList([]));
  }, [step, list, lang, local]);

  const consultantLabel = CONSULTANTS.find((c) => c.id === consultant)?.[lang] ?? "";
  const countries = useMemo(() => {
    const first = PRIORITY_COUNTRY_CODES.map((c) => COUNTRIES.find((x) => x.code === c)).filter(Boolean) as typeof COUNTRIES;
    const rest = COUNTRIES.filter((c) => !PRIORITY_COUNTRY_CODES.includes(c.code));
    return [...first, ...rest];
  }, []);
  const cName = (code: string) => {
    const c = COUNTRIES.find((x) => x.code === code);
    return c ? (lang === "ar" ? c.name : c.nameEn) : code;
  };

  function go(q: string, a: string, next: Step) {
    setErr(null);
    setLog((l) => [...l, { q, a }]);
    setStep(next);
  }

  async function submit() {
    if (budget === null || !funding || start === null) return setErr(t.errors.pick);
    const answer = `${t.budgets.find((b) => b[1] === budget)?.[0]} · ${t.fundings.find((f) => f[1] === funding)?.[0]} · ${t.starts.find((s) => s[1] === start)?.[0]}`;
    setLog((l) => [...l, { q: t.ready, a: answer }]);
    setStep("sending");
    setErr(null);
    const res = await submitConsultantApplication({
      sessionId,
      lang,
      page,
      consultant,
      name,
      age: Number(age),
      country,
      residence,
      licenceGoal: goal as LicenceGoal,
      schools,
      email,
      whatsapp: wa,
      budgetUsd: budget,
      funding,
      startMonths: start,
    }).catch(() => ({ ok: false, error: "failed" }) as ApplyResult);
    if (!res.ok) {
      setLog((l) => l.slice(0, -1));
      setStep(res.error === "schools" ? "schools" : res.error === "email" || res.error === "whatsapp" ? "contact" : res.error === "name" || res.error === "age" ? "identity" : "ready");
      setErr(t.errors[res.error as keyof typeof t.errors] ?? t.errors.failed);
      return;
    }
    track("apply_flow_done", { consultant, schools: schools.length });
    const summary = lang === "ar" ? `عاوز أقدم · مستشاري ${consultantLabel}` : `I want to apply · consultant ${consultantLabel}`;
    onDone(res, summary);
  }

  const shown = (list ?? []).filter((s) => !q.trim() || `${s.name} ${s.city} ${s.airportCode}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div className="space-y-3">
      <Me>{lang === "ar" ? "عاوز أقدم" : "I want to apply"}</Me>
      {log.map((x, i) => (
        <div key={i} className="space-y-3">
          <Bot>{x.q}</Bot>
          <Me>{x.a}</Me>
        </div>
      ))}

      {step === "call" && (
        <>
          <Bot>{t.call}</Bot>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={chip(false)} onClick={() => go(t.call, t.yes, "consultant")}>
              {t.yes}
            </button>
            <button type="button" className={chip(false)} onClick={() => go(t.call, t.no, "nocall")}>
              {t.no}
            </button>
          </div>
        </>
      )}

      {step === "nocall" && (
        <>
          <Bot>{t.nocall}</Bot>
          <div className="flex flex-wrap gap-2">
            <a href={localHref(lang, "/consultation")} className="inline-flex items-center gap-2 rounded-full bg-nino-orange px-4 py-2.5 text-sm font-medium text-white">
              <PhoneCall size={15} /> {t.book}
            </a>
            <button type="button" className={chip(false)} onClick={onCancel}>
              {t.cancel}
            </button>
          </div>
        </>
      )}

      {step === "consultant" && (
        <>
          <Bot>{t.consultant}</Bot>
          <div className="grid grid-cols-2 gap-2">
            {CONSULTANTS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setConsultant(c.id);
                  go(t.consultant, c[lang], "identity");
                }}
                className="flex items-center gap-2 rounded-2xl border border-nino-ink/10 bg-white px-3 py-2.5 text-start text-sm transition hover:border-nino-orange active:scale-95"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-nino-ink text-xs font-semibold text-white">
                  {c[lang].split(" ").map((w) => w[0]).join("").slice(0, 2)}
                </span>
                <span className="font-medium leading-tight">{c[lang]}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {step === "identity" && (
        <>
          <Bot>{t.identity}</Bot>
          <Card>
            <label className="block text-sm font-medium">
              {t.nameL}
              <input className={`mt-1.5 ${input}`} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </label>
            <label className="block text-sm font-medium">
              {t.ageL}
              <input className={`mt-1.5 ${input}`} value={age} onChange={(e) => setAge(e.target.value.replace(/\D/g, "").slice(0, 2))} inputMode="numeric" />
            </label>
            <button
              type="button"
              className="w-full rounded-full bg-nino-orange py-2.5 text-sm font-medium text-white"
              onClick={() => {
                const n = name.replace(/\s+/g, " ").trim();
                if (n.split(" ").length < 2) return setErr(t.errors.name);
                if (!(Number(age) >= 16 && Number(age) <= 65)) return setErr(t.errors.age);
                setName(n);
                go(t.identity, `${n} · ${age}`, "origin");
              }}
            >
              {t.next}
            </button>
          </Card>
        </>
      )}

      {step === "origin" && (
        <>
          <Bot>{t.origin}</Bot>
          <Card>
            {(
              [
                [t.nat, country, setCountry],
                [t.res, residence, setResidence],
              ] as [string, string, (v: string) => void][]
            ).map(([label, value, set]) => (
              <label key={label} className="block text-sm font-medium">
                {label}
                <select className={`mt-1.5 ${input}`} value={value} onChange={(e) => set(e.target.value)}>
                  <option value="">{t.choose}</option>
                  {countries.map((c) => (
                    <option key={c.code} value={c.code}>
                      {lang === "ar" ? c.name : c.nameEn}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <button
              type="button"
              className="w-full rounded-full bg-nino-orange py-2.5 text-sm font-medium text-white"
              onClick={() => {
                if (!country || !residence) return setErr(t.errors.country);
                go(t.origin, country === residence ? cName(country) : `${cName(country)} · ${cName(residence)}`, "program");
              }}
            >
              {t.next}
            </button>
          </Card>
        </>
      )}

      {step === "program" && (
        <>
          <Bot>{t.program}</Bot>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(t.programs) as (keyof typeof t.programs)[]).map((g) => (
              <button
                key={g}
                type="button"
                className={chip(false)}
                onClick={() => {
                  setGoal(g);
                  go(t.program, t.programs[g], "schools");
                }}
              >
                {t.programs[g]}
              </button>
            ))}
          </div>
        </>
      )}

      {step === "schools" && (
        <>
          <Bot>{t.schools(consultantLabel)}</Bot>
          {list && list.length > 4 && <input className={input} placeholder={t.search} value={q} onChange={(e) => setQ(e.target.value)} />}
          {!list && <div className="h-40 animate-pulse rounded-2xl bg-white" />}
          <div className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 [scrollbar-width:none]">
            {shown.map((s) => {
              const on = schools.includes(s.slug);
              return (
                <button
                  key={s.slug}
                  type="button"
                  onClick={() => {
                    setErr(null);
                    setSchools((cur) => (on ? cur.filter((x) => x !== s.slug) : cur.length >= 2 ? [cur[1], s.slug] : [...cur, s.slug]));
                  }}
                  className={`w-[70vw] max-w-[240px] shrink-0 snap-start overflow-hidden rounded-2xl border-2 bg-white text-start shadow-sm transition ${on ? "border-nino-orange" : "border-transparent"}`}
                >
                  <div className="relative h-24 bg-gradient-to-br from-nino-ink to-[#3a2416]">
                    {s.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.image} alt="" className="h-full w-full object-cover opacity-80" loading="lazy" />
                    )}
                    <span dir="ltr" className="absolute bottom-2.5 start-2.5 rounded bg-nino-ink/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                      {s.airportCode}
                    </span>
                    <span className={`absolute end-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full ${on ? "bg-nino-orange text-white" : "bg-white/90 text-transparent"}`}>
                      <Check size={14} />
                    </span>
                  </div>
                  <div className="p-3">
                    <p className="font-display text-[15px] leading-snug">{s.name}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-nino-ink/55">
                      <MapPin size={12} /> {s.city}
                    </p>
                    <p dir="ltr" className="mt-2 text-start text-xs font-semibold">{s.tuition}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                      <span className="inline-flex items-center gap-1 rounded-full bg-nino-ink/5 px-2 py-1">
                        <Clock size={11} /> {s.duration} {t.months}
                      </span>
                      {s.accommodation && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-nino-ink/5 px-2 py-1">
                          <BedDouble size={11} /> {t.housing}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-nino-ink/55">{t.picked(schools.length)}</span>
            <button
              type="button"
              className="rounded-full bg-nino-orange px-6 py-2.5 text-sm font-medium text-white disabled:opacity-40"
              disabled={!schools.length}
              onClick={() => {
                if (!schools.length) return setErr(t.errors.schools);
                go(t.schools(consultantLabel), schools.map((sl) => list?.find((x) => x.slug === sl)?.name ?? sl).join(" · "), "contact");
              }}
            >
              {t.next}
            </button>
          </div>
        </>
      )}

      {step === "contact" && (
        <>
          <Bot>{t.contact}</Bot>
          <Card>
            <label className="block text-sm font-medium">
              {t.email}
              <input className={`mt-1.5 ${input}`} dir="ltr" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value.trim())} />
            </label>
            <label className="block text-sm font-medium">
              {t.wa}
              <input className={`mt-1.5 ${input}`} dir="ltr" type="tel" autoComplete="tel" placeholder="+20 …" value={wa} onChange={(e) => setWa(e.target.value)} />
            </label>
            <button
              type="button"
              className="w-full rounded-full bg-nino-orange py-2.5 text-sm font-medium text-white"
              onClick={() => {
                if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) return setErr(t.errors.email);
                const d = wa.replace(/\D/g, "");
                if (d.length < 7 || d.length > 15) return setErr(t.errors.whatsapp);
                go(t.contact, `${email} · ${wa}`, "ready");
              }}
            >
              {t.next}
            </button>
          </Card>
        </>
      )}

      {step === "ready" && (
        <>
          <Bot>{t.ready}</Bot>
          <Card>
            {(
              [
                [t.budget, t.budgets, budget, setBudget],
                [t.funding, t.fundings, funding, setFunding],
                [t.start, t.starts, start, setStart],
              ] as [string, [string, string | number][], string | number | null, (v: never) => void][]
            ).map(([label, opts, value, set]) => (
              <div key={label}>
                <p className="mb-1.5 text-sm font-medium">{label}</p>
                <div className="flex flex-wrap gap-1.5">
                  {opts.map(([l, v]) => (
                    <button key={String(v)} type="button" className={chip(value === v)} onClick={() => set(v as never)}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <button type="button" className="w-full rounded-full bg-nino-orange py-2.5 text-sm font-medium text-white" onClick={submit}>
              {t.submit}
            </button>
          </Card>
        </>
      )}

      {step === "sending" && (
        <div className="flex items-center gap-2 text-sm text-nino-ink/60">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-nino-orange border-t-transparent" /> {t.sending}
        </div>
      )}

      {err && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}

      {step !== "sending" && step !== "nocall" && (
        <button type="button" onClick={onCancel} className="text-xs text-nino-ink/45 underline">
          {t.cancel}
        </button>
      )}
    </div>
  );
}
