"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { track } from "@vercel/analytics";
import { ArrowUp, BedDouble, CalendarDays, Clock, FileText, MapPin, Sparkles, X } from "lucide-react";
import type { Lang } from "@/lib/i18n/dictionaries";
import { localHref } from "@/lib/i18n/href";

import type { SchoolCard } from "@/lib/advisor/tools";
import { ApplyFlow } from "./ApplyFlow";

// Tapping (or typing) this starts the in-chat application form instead of a chat reply.
const APPLY = { ar: "عاوز أقدم", en: "I want to apply" };
const isApply = (s: string) => /^(عاوز|عايز|أبغى|ابغى|أريد|اريد|ودي)\s*(أقدم|اقدم|التقديم)[.!؟?]*$|^i\s*want\s*to\s*apply[.!?]*$/i.test(s.trim());

type Msg = { role: "user" | "assistant"; text: string; plan?: { url: string; id: string }; ref?: string | null; schools?: SchoolCard[] };

const COPY = {
  ar: {
    launcher: "اسأل نينو",
    title: "نينو — مستشارك الذكي",
    subtitle: "يرد فورًا · مجاني",
    hello:
      "أنا نينو، مستشارك لدراسة الطيران في جنوب أفريقيا ✈️\n\nاسألني أي شيء: كم تكلف الرخصة فعلًا، أي مدرسة تناسب ميزانيتك، أو من وين تبدأ. وإذا حبيت، أجهز لك **خطة طيار** مجانية خلال دقيقتين.",
    typing: "نينو يكتب…",
    seen: "شوهد",
    online: "متصل الآن",
    chips: ["كم تكلفة دراسة الطيران؟", "أي مدرسة تناسبني؟", "هل تنطبق علي الشروط؟", "كم راتب الطيار؟"],
    placeholder: "اكتب سؤالك…",
    planReady: "خطة الطيار جاهزة",
    openPlan: "افتح الخطة",
    pdf: "PDF",
    registered: "تم تسجيلك! رقم رحلتك",
    card: { tuition: "رسوم التدريب", total: "الميزانية الكاملة", months: "شهر", housing: "سكن متوفر", intake: "الدفعة القادمة", fits: "ضمن ميزانيتك", above: "أعلى من ميزانيتك", view: "تفاصيل", apply: "قدّم", ask: "لماذا هذه؟", why: (n: string) => `لماذا تناسبني ${n}؟`, best: "الأنسب لك", offer: "🎁 الشهر الأول سكن مجاني" },
    errors: {
      model: "حصل خطأ مؤقت. جرّب مرة ثانية.",
      rate_limited: "وصلت للحد اليومي للمحادثات. احجز مكالمة مجانية ونكمل معك.",
      session_full: "المحادثة طالت! احجز مكالمة مجانية ونكمل معك.",
      not_configured: "المستشار غير متاح الآن. احجز مكالمة مجانية.",
    },
    wa: "احجز مكالمة مع مستشار",
    privacy: "المحادثة محفوظة لتحسين خدمتك. لا تشارك بيانات حساسة هنا.",
  },
  en: {
    launcher: "Ask Nino",
    title: "Nino — your AI advisor",
    subtitle: "Instant replies · Free",
    hello:
      "I'm Nino, your pilot training advisor for South Africa ✈️\n\nAsk me anything: what a licence really costs, which school fits your budget, or where to even start. If you like, I'll put together a free **Pilot Plan** for you in two minutes.",
    typing: "Nino is typing…",
    seen: "Seen",
    online: "Online now",
    chips: ["How much does pilot training cost?", "Which school fits me?", "Do I meet the requirements?", "How much do pilots earn?"],
    placeholder: "Type your question…",
    planReady: "Your Pilot Plan is ready",
    openPlan: "Open plan",
    pdf: "PDF",
    registered: "You're registered! Flight number",
    card: { tuition: "Training fees", total: "Full budget", months: "months", housing: "Housing available", intake: "Next intake", fits: "Within your budget", above: "Above your budget", view: "Details", apply: "Apply", ask: "Why this one?", why: (n: string) => `Why does ${n} fit me?`, best: "Best match", offer: "🎁 First month's housing free" },
    errors: {
      model: "Something went wrong. Please try again.",
      rate_limited: "You've reached today's chat limit. Book a free call and we'll continue.",
      session_full: "This chat got long! Book a free call and we'll continue.",
      not_configured: "The advisor isn't available right now. Book a free call.",
    },
    wa: "Book a call with an advisor",
    privacy: "Chats are saved to help us serve you. Don't share sensitive data here.",
  },
};

const STORE = "nino-advisor-v1";

function load(): { sessionId: string | null; messages: Msg[] } {
  try {
    const raw = localStorage.getItem(STORE);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { sessionId: null, messages: [] };
}
function save(v: { sessionId: string | null; messages: Msg[] }) {
  try {
    localStorage.setItem(STORE, JSON.stringify({ ...v, messages: v.messages.slice(-40) }));
  } catch {}
}

/** Minimal, safe formatting: **bold**, [links](https://…), bullets, line breaks. */
function Rich({ text }: { text: string }) {
  const lines = text.replace(/\n{3,}/g, "\n\n").trim().split("\n");
  return (
    <>
      {lines.map((line, i) => {
        const bullet = /^\s*[-•*]\s+/.test(line);
        const content = line.replace(/^\s*[-•*]\s+/, "");
        const parts = content.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|https?:\/\/[^\s)]+)/g).filter(Boolean);
        const inner = parts.map((p, j) => {
          const b = p.match(/^\*\*([^*]+)\*\*$/);
          if (b) return <strong key={j}>{b[1]}</strong>;
          const l = p.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
          if (l)
            return (
              <a key={j} href={l[2]} target="_blank" rel="noopener noreferrer" className="font-medium text-nino-orange underline">
                {l[1]}
              </a>
            );
          if (/^https?:\/\//.test(p))
            return (
              <a key={j} href={p} target="_blank" rel="noopener noreferrer" dir="ltr" className="text-nino-orange underline">
                {p.replace(/^https?:\/\/(www\.)?/, "").slice(0, 40)}…
              </a>
            );
          return <span key={j}>{p}</span>;
        });
        if (!content.trim()) return <div key={i} className="h-2" />;
        return bullet ? (
          <div key={i} className="flex gap-2">
            <span className="text-nino-orange">•</span>
            <span>{inner}</span>
          </div>
        ) : (
          <p key={i}>{inner}</p>
        );
      })}
    </>
  );
}

/**
 * Nino writes like a person: several short bubbles (separated by a line
 * with ~~) and, sometimes, quick replies on a last line [[chips: a | b]].
 * Works on partial text while it is still being typed.
 */
function splitReply(text: string) {
  let body = text;
  let chips: string[] = [];
  const m = body.match(/\[\[chips:([^\]]*)\]\]/);
  if (m) {
    chips = m[1].split("|").map((c) => c.trim()).filter(Boolean).slice(0, 4);
    body = body.replace(m[0], "");
  }
  // Hide a quick-reply tag that's still arriving.
  const open = body.lastIndexOf("[[");
  if (open >= 0 && !body.includes("]]", open)) body = body.slice(0, open);
  const bubbles = body
    .split(/\n?\s*~~\s*\n?/)
    .map((b) => b.trim())
    .filter(Boolean);
  return { bubbles, chips };
}

function Typing({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="inline-flex gap-1 rounded-2xl rounded-ss-md bg-white px-4 py-3.5 shadow-sm">
        {[0, 1, 2].map((d) => (
          <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-nino-ink/30" style={{ animationDelay: `${d * 120}ms` }} />
        ))}
      </span>
      <span className="text-xs text-nino-ink/45">{label}</span>
    </div>
  );
}

function greeting(lang: Lang) {
  const h = new Date().getHours();
  if (lang === "ar") return h < 12 ? "صباح الخير! ☀️" : h < 18 ? "أهلًا وسهلًا!" : "مساء الخير! 🌙";
  return h < 12 ? "Good morning! ☀️" : h < 18 ? "Hey there!" : "Good evening! 🌙";
}

export function AdvisorWidget({ lang }: { lang: Lang }) {
  const t = COPY[lang];
  const pathname = usePathname();
  // closed → opening (mounted, clipped to a dot) → open (revealed) → closing
  const [phase, setPhase] = useState<"closed" | "opening" | "open" | "closing">("closed");
  const [origin, setOrigin] = useState({ x: 0, y: 0 });
  const open = phase !== "closed";
  const launcherRef = useRef<HTMLButtonElement>(null);
  const sendRef = useRef<(text: string) => void>(() => {});
  // Lazy init from localStorage. The server renders the closed launcher
  // only, which doesn't depend on these, so hydration still matches.
  const [sessionId, setSessionId] = useState<string | null>(() => (typeof window === "undefined" ? null : load().sessionId));
  const [messages, setMessages] = useState<Msg[]>(() => (typeof window === "undefined" ? [] : load().messages));
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  // Natural typing: the reply is revealed at a human pace, with a short
  // "reading" pause first and a beat between bubbles.
  const [shown, setShown] = useState<number | null>(null);
  const startRef = useRef(0);
  const pauseRef = useRef(0);
  const liveRef = useRef<{ text: string; busy: boolean }>({ text: "", busy: false });
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errDetail, setErrDetail] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // The panel grows out of whatever was tapped (the launcher by default)
  // as an expanding circle, then the conversation fades up into place.
  function openPanel(at?: { x: number; y: number }, prompt?: string) {
    const r = launcherRef.current?.getBoundingClientRect();
    setOrigin(at ?? (r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: window.innerWidth / 2, y: window.innerHeight - 60 }));
    setPhase("opening");
    requestAnimationFrame(() => requestAnimationFrame(() => setPhase("open")));
    track("advisor_open", { page: window.location.pathname });
    if (prompt) setTimeout(() => sendRef.current(prompt), 520);
  }
  function closePanel() {
    setPhase("closing");
    setTimeout(() => setPhase("closed"), 520);
  }

  useEffect(() => {
    // Opened from a plan page (maybe on another device): continue that
    // plan's conversation so the advisor keeps its context.
    const onOpen = (e: Event) => {
      const d = (e as CustomEvent<{ sessionId?: string; prompt?: string; x?: number; y?: number }>).detail ?? {};
      if (d.sessionId && load().sessionId !== d.sessionId) {
        setSessionId(d.sessionId);
        setMessages([]);
      }
      openPanel(d.x !== undefined && d.y !== undefined ? { x: d.x, y: d.y } : undefined, d.prompt);
    };
    window.addEventListener("nino:open-advisor", onOpen);
    // Lets "Ask Nino" buttons know the advisor is available on this page.
    (window as unknown as { __ninoAdvisor?: boolean }).__ninoAdvisor = true;
    return () => {
      window.removeEventListener("nino:open-advisor", onOpen);
      (window as unknown as { __ninoAdvisor?: boolean }).__ninoAdvisor = false;
    };
  }, []);

  useEffect(() => {
    save({ sessionId, messages });
  }, [sessionId, messages]);

  // Keep the latest message in view by scrolling only the chat list.
  // (scrollIntoView would also scroll the page behind on iPhone.)
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: shown === null ? "smooth" : "auto" });
  }, [messages, busy, open, shown]);

  // Freeze the page behind the panel. iOS ignores overflow:hidden on the
  // body, so pin the body in place and restore the scroll position after.
  useEffect(() => {
    if (!open) return;
    const y = window.scrollY;
    const b = document.body.style;
    const prev = { position: b.position, top: b.top, width: b.width, overflow: b.overflow };
    Object.assign(b, { position: "fixed", top: `-${y}px`, width: "100%", overflow: "hidden" });
    return () => {
      Object.assign(b, prev);
      window.scrollTo(0, y);
    };
  }, [open]);

  // Size the panel to the *visible* viewport so the input sits right on
  // top of the phone keyboard instead of the page peeking through.
  const [vp, setVp] = useState<{ top: number; height: number } | null>(null);
  useEffect(() => {
    if (!open || !window.visualViewport) return;
    const v = window.visualViewport;
    const update = () => setVp({ top: v.offsetTop, height: v.height });
    const raf = requestAnimationFrame(update);
    v.addEventListener("resize", update);
    v.addEventListener("scroll", update);
    return () => {
      cancelAnimationFrame(raf);
      v.removeEventListener("resize", update);
      v.removeEventListener("scroll", update);
    };
  }, [open]);

  const send = useCallback(
    async (text: string) => {
      const msg = text.trim();
      if (!msg || busy) return;
      if (isApply(msg)) {
        setInput("");
        setError(null);
        setApplying(true);
        track("apply_flow_start", { page: pathname ?? "" });
        return;
      }
      setError(null);
      setErrDetail(null);
      setInput("");
      setBusy(true);
      startRef.current = Date.now();
      pauseRef.current = 0;
      setShown(0);
      setMessages((m) => [...m, { role: "user", text: msg }, { role: "assistant", text: "" }]);
      track("advisor_message", { page: pathname ?? "" });

      const patchLast = (fn: (m: Msg) => Msg) =>
        setMessages((all) => {
          const copy = [...all];
          copy[copy.length - 1] = fn(copy[copy.length - 1]);
          return copy;
        });

      try {
        const res = await fetch("/api/advisor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId, message: msg, lang, page: pathname }),
        });
        if (!res.ok || !res.body) {
          const j = await res.json().catch(() => ({}));
          throw new Error(j.error || "model");
        }
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let nl;
          while ((nl = buf.indexOf("\n")) >= 0) {
            const line = buf.slice(0, nl);
            buf = buf.slice(nl + 1);
            if (!line) continue;
            const ev = JSON.parse(line);
            if (ev.t === "session") setSessionId(ev.id);
            else if (ev.t === "text") patchLast((m) => ({ ...m, text: m.text + ev.d }));
            else if (ev.t === "plan") {
              patchLast((m) => ({ ...m, plan: { url: ev.url, id: ev.id } }));
              track("advisor_plan_created");
            } else if (ev.t === "schools") {
              patchLast((m) => ({ ...m, schools: ev.schools }));
              track("advisor_school_cards", { count: ev.schools?.length ?? 0 });
            } else if (ev.t === "registered") {
              patchLast((m) => ({ ...m, ref: ev.ref }));
              track("advisor_registered");
            } else if (ev.t === "error") {
              setError(ev.status ? `${ev.code}:${ev.status}` : ev.code);
              setErrDetail(ev.detail || null);
            }
          }
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "model");
        setMessages((all) => (all[all.length - 1]?.text ? all : all.slice(0, -1)));
      } finally {
        setBusy(false);
      }
    },
    [busy, lang, pathname, sessionId],
  );
  useEffect(() => {
    sendRef.current = send;
  }, [send]);

  useEffect(() => {
    const last = messages[messages.length - 1];
    liveRef.current = { text: last?.role === "assistant" ? last.text : "", busy };
  }, [messages, busy]);

  useEffect(() => {
    if (shown === null) return;
    let raf = 0;
    const tick = () => {
      const { text, busy: streaming } = liveRef.current;
      const now = Date.now();
      setShown((prev) => {
        if (prev === null) return null;
        if (now - startRef.current < 650 || now < pauseRef.current) return prev;
        if (prev >= text.length) return streaming ? prev : null;
        let next = prev + Math.max(1, Math.min(7, Math.ceil((text.length - prev) / 14)));
        const sep = text.indexOf("~~", prev);
        if (sep >= 0 && sep < next) {
          next = sep + 2;
          pauseRef.current = now + 700; // a beat before the next bubble
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [shown === null]); // eslint-disable-line react-hooks/exhaustive-deps

  if (pathname?.startsWith("/admin") || pathname?.startsWith("/r/") || pathname?.startsWith("/s/")) return null;

  // Big enough to cover the screen from wherever the circle starts.
  const radius =
    typeof window === "undefined"
      ? 0
      : Math.hypot(Math.max(origin.x, window.innerWidth - origin.x), Math.max(origin.y, window.innerHeight - origin.y)) + 8;

  const [errKey, errStatus] = (error ?? "").split(":");
  const errText = error ? (t.errors[errKey as keyof typeof t.errors] ?? t.errors.model) + (errStatus ? ` (E${errStatus})` : "") : null;

  return (
    <>
      {!open && (
        <button
          ref={launcherRef}
          type="button"
          onClick={() => openPanel()}
          className="fixed bottom-24 start-4 z-40 flex items-center gap-2 rounded-full bg-nino-ink py-3 pe-5 ps-4 text-sm font-medium text-white shadow-xl shadow-black/25 ring-1 ring-white/10 transition hover:scale-105 md:bottom-6"
        >
          <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-nino-orange">
            <Sparkles size={14} />
            <span className="absolute -end-0.5 -top-0.5 h-2.5 w-2.5 animate-pulse rounded-full bg-[#25D366] ring-2 ring-nino-ink" />
          </span>
          {t.launcher}
        </button>
      )}

      {open && (
        // The reveal: a circle that grows from the tapped button. Animating
        // transform (not clip-path) keeps it on the GPU, so it stays smooth
        // on phones.
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[59] rounded-full bg-nino-cream"
          style={{
            left: origin.x - radius,
            top: origin.y - radius,
            width: radius * 2,
            height: radius * 2,
            transform: `scale(${phase === "open" ? 1 : 0})`,
            transition: `transform ${phase === "closing" ? 380 : 480}ms cubic-bezier(0.65, 0, 0.25, 1) ${phase === "closing" ? "120ms" : "0ms"}`,
            willChange: "transform",
          }}
        />
      )}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.title}
          onKeyDown={(e) => e.key === "Escape" && closePanel()}
          className="fixed inset-x-0 z-[60] flex flex-col bg-nino-cream"
          style={{
            top: vp ? vp.top : 0,
            height: vp ? vp.height : "100dvh",
            opacity: phase === "open" ? 1 : 0,
            transition: `opacity ${phase === "open" ? 260 : 140}ms ease ${phase === "open" ? "260ms" : "0ms"}`,
          }}
        >
          <div className="bg-nino-ink text-white" style={{ paddingTop: "env(safe-area-inset-top)" }}>
          <div
            className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3 transition-all duration-500"
            style={{ opacity: phase === "open" ? 1 : 0, transform: phase === "open" ? "none" : "translateY(-8px)", transitionDelay: phase === "open" ? "180ms" : "0ms" }}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-nino-orange">
              <Sparkles size={18} />
            </span>
            <div className="flex-1">
              <p className="text-sm font-semibold">{t.title}</p>
              <p className="flex items-center gap-1.5 text-xs text-white/60">
                <span className="h-1.5 w-1.5 rounded-full bg-green-400" /> {busy ? t.typing : t.online}
              </p>
            </div>
            <button type="button" onClick={closePanel} aria-label="Close" className="rounded-full p-2 hover:bg-white/10">
              <X size={20} />
            </button>
          </div>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain">
          <div
            className="mx-auto max-w-2xl space-y-3 px-4 py-4 text-[15px] leading-relaxed transition-all duration-500 [overflow-wrap:anywhere]"
            style={{ opacity: phase === "open" ? 1 : 0, transform: phase === "open" ? "none" : "translateY(16px)", transitionDelay: phase === "open" ? "260ms" : "0ms" }}
          >
            <div className="max-w-[88%] space-y-1 rounded-2xl rounded-ss-md bg-white px-4 py-3 shadow-sm">
              <Rich text={`${greeting(lang)} ${t.hello}`} />
            </div>

            {messages.length === 0 && !applying && (
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => send(APPLY[lang])}
                  className="rounded-full bg-nino-orange px-3.5 py-1.5 text-sm font-medium text-white hover:bg-nino-ink"
                >
                  {APPLY[lang]}
                </button>
                {t.chips.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => send(c)}
                    className="rounded-full border border-nino-orange/40 bg-white px-3 py-1.5 text-sm text-nino-ink hover:border-nino-orange"
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}

            {messages.map((m, i) => {
              const isLast = i === messages.length - 1;
              if (m.role === "user")
                return (
                  <div key={i} className="ms-auto w-fit max-w-[85%]">
                    <div className="rounded-2xl rounded-se-md bg-nino-orange px-4 py-2.5 text-white">{m.text}</div>
                    {i === messages.length - 2 && (
                      <p className="mt-0.5 text-end text-[11px] text-nino-ink/40">✓✓ {t.seen}</p>
                    )}
                  </div>
                );
              const animating = isLast && shown !== null;
              const visible = animating ? m.text.slice(0, shown) : m.text;
              const { bubbles, chips } = splitReply(visible);
              const caughtUp = animating && (shown ?? 0) >= m.text.length;
              const showTyping = animating && (bubbles.length === 0 || Date.now() < pauseRef.current || (caughtUp && busy));
              const done = !animating && !(busy && isLast);
              return (
                <div key={i} className="max-w-[88%] space-y-2">
                  {bubbles.map((b, k) => (
                    <div key={k} className="space-y-1 rounded-2xl rounded-ss-md bg-white px-4 py-3 shadow-sm">
                      <Rich text={b} />
                    </div>
                  ))}
                  {(showTyping || (busy && isLast && !animating && !m.text)) && <Typing label={t.typing} />}
                  {!animating && m.schools && m.schools.length > 0 && (
                    <div className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 [scrollbar-width:none]">
                      {m.schools.map((sc, k) => (
                        <div key={sc.slug} className="w-[78vw] max-w-[270px] shrink-0 snap-start overflow-hidden rounded-2xl border border-nino-line bg-white shadow-sm">
                          <div className="relative h-24 bg-gradient-to-br from-nino-ink to-[#3a2416]">
                            {sc.image && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={sc.image} alt="" className="h-full w-full object-cover opacity-80" loading="lazy" />
                            )}
                            {k === 0 && (
                              <span className="absolute start-3 top-3 rounded-full bg-nino-orange px-2.5 py-1 text-[11px] font-semibold text-white">{t.card.best}</span>
                            )}
                            {sc.offer && (
                              <span className="absolute bottom-2 start-3 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-nino-ink shadow">{t.card.offer}</span>
                            )}
                          </div>
                          <div className="p-3.5">
                            <p className="font-display text-[15px] leading-snug">{sc.name}</p>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-nino-ink/55">
                              <MapPin size={12} /> {sc.city}
                            </p>
                            <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                              <div className="rounded-lg bg-nino-cream px-2.5 py-2">
                                <dt className="text-nino-ink/50">{t.card.tuition}</dt>
                                <dd dir="ltr" className="mt-0.5 text-start font-semibold">{sc.tuition}</dd>
                              </div>
                              <div className="rounded-lg bg-nino-cream px-2.5 py-2">
                                <dt className="text-nino-ink/50">{t.card.total}</dt>
                                <dd dir="ltr" className="mt-0.5 text-start font-semibold">{sc.total}</dd>
                              </div>
                            </dl>
                            <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
                              <span className="inline-flex items-center gap-1 rounded-full bg-nino-ink/5 px-2 py-1">
                                <Clock size={11} /> {sc.duration} {t.card.months}
                              </span>
                              {sc.accommodation && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-nino-ink/5 px-2 py-1">
                                  <BedDouble size={11} /> {t.card.housing}
                                </span>
                              )}
                              {sc.nextIntake && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-nino-ink/5 px-2 py-1">
                                  <CalendarDays size={11} /> {t.card.intake}: <span dir="ltr">{sc.nextIntake}</span>
                                </span>
                              )}
                              {sc.withinBudget !== null && (
                                <span className={`rounded-full px-2 py-1 ${sc.withinBudget ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>
                                  {sc.withinBudget ? t.card.fits : t.card.above}
                                </span>
                              )}
                            </div>
                            <div className="mt-3 flex gap-1.5">
                              <a
                                href={sc.applyHref}
                                onClick={() => track("advisor_card_apply", { school: sc.slug })}
                                className="flex-1 rounded-full bg-nino-orange py-2 text-center text-xs font-semibold text-white"
                              >
                                {t.card.apply}
                              </a>
                              <a
                                href={sc.href}
                                onClick={() => track("advisor_card_view", { school: sc.slug })}
                                className="rounded-full border border-nino-ink/15 px-3 py-2 text-xs font-medium"
                              >
                                {t.card.view}
                              </a>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => sendRef.current(t.card.why(sc.name))}
                                className="rounded-full border border-nino-ink/15 px-3 py-2 text-xs font-medium disabled:opacity-40"
                              >
                                {t.card.ask}
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {!animating && m.plan && (
                    <div className="rounded-2xl bg-nino-ink p-4 text-white">
                      <p className="flex items-center gap-2 text-sm font-semibold">
                        <FileText size={16} className="text-nino-orange" /> {t.planReady}
                      </p>
                      <div className="mt-3 flex gap-2">
                        <a href={m.plan.url} className="flex-1 rounded-full bg-nino-orange py-2 text-center text-sm font-medium">
                          {t.openPlan}
                        </a>
                        <a href={`${m.plan.url}/pdf`} className="rounded-full border border-white/25 px-4 py-2 text-sm">
                          {t.pdf}
                        </a>
                      </div>
                    </div>
                  )}
                  {m.ref && (
                    <div className="rounded-2xl border border-nino-orange/40 bg-white px-4 py-3 text-sm">
                      {t.registered}: <strong dir="ltr" className="font-mono text-nino-orange">{m.ref}</strong>
                    </div>
                  )}
                  {done && isLast && chips.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {chips.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            track("advisor_chip", { chip: c.slice(0, 40) });
                            send(c);
                          }}
                          className="rounded-full border border-nino-orange/50 bg-white px-3.5 py-1.5 text-sm text-nino-ink transition hover:border-nino-orange hover:bg-nino-orange/5 active:scale-95"
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {applying && (
              <ApplyFlow
                lang={lang}
                sessionId={sessionId}
                page={pathname ?? ""}
                local={typeof document !== "undefined" && /(?:^|;\s*)nino_cc=ZA/.test(document.cookie)}
                onStep={() => {
                  const el = scrollRef.current;
                  if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
                }}
                onCancel={() => setApplying(false)}
                onDone={(r, summary) => {
                  setSessionId(r.sessionId);
                  setMessages((m) => [...m, { role: "user", text: summary }, { role: "assistant", text: r.reply, plan: { url: r.url, id: r.planId }, ref: r.referenceCode }]);
                  setApplying(false);
                }}
              />
            )}

            {errText && (
              <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {errText}{" "}
                {errDetail && <span dir="ltr" className="mt-1 block text-[11px] text-red-700/60">{errDetail}</span>}
                <a href={localHref(lang, "/consultation")} className="font-medium underline">
                  {t.wa}
                </a>
              </div>
            )}
            <div ref={endRef} />
          </div>
          </div>

          <form
            hidden={applying}
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="border-t border-nino-line bg-white px-3 pt-3 transition-all duration-500"
            style={{
              paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
              opacity: phase === "open" ? 1 : 0,
              transform: phase === "open" ? "none" : "translateY(24px)",
              transitionDelay: phase === "open" ? "320ms" : "0ms",
            }}
          >
            <div className="mx-auto flex max-w-2xl items-end gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                  }
                }}
                rows={1}
                maxLength={1500}
                placeholder={t.placeholder}
                className="max-h-32 min-h-[44px] flex-1 resize-none rounded-2xl border border-nino-line bg-nino-cream px-4 py-2.5 text-base outline-none focus:border-nino-orange"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                aria-label="Send"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-nino-orange text-white disabled:opacity-40"
              >
                <ArrowUp size={20} />
              </button>
            </div>
            <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 py-2 text-[11px] text-nino-ink/45">
              <span>{t.privacy}</span>
              <a href={localHref(lang, "/consultation")} className="shrink-0 text-nino-orange underline">
                {t.wa}
              </a>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
