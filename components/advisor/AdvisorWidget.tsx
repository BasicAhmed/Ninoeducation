"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { track } from "@vercel/analytics";
import { ArrowUp, FileText, Sparkles, X } from "lucide-react";
import type { Lang } from "@/lib/i18n/dictionaries";
import { WHATSAPP_NUMBER } from "@/lib/constants";

type Msg = { role: "user" | "assistant"; text: string; plan?: { url: string; id: string }; ref?: string | null };

const COPY = {
  ar: {
    launcher: "اسأل نينو",
    title: "نينو — مستشارك الذكي",
    subtitle: "يرد فورًا · مجاني",
    hello:
      "أهلًا! أنا نينو، مستشارك لدراسة الطيران في جنوب أفريقيا ✈️\n\nأقدر أقول لك كم تكلفك الرخصة، أي مدرسة تناسب ميزانيتك، وأجهز لك **خطة طيار مخصصة** مجانًا. من وين تحب نبدأ؟",
    chips: ["كم تكلفة دراسة الطيران؟", "أي مدرسة تناسبني؟", "هل تنطبق علي الشروط؟", "كم راتب الطيار؟"],
    placeholder: "اكتب سؤالك…",
    planReady: "خطة الطيار جاهزة",
    openPlan: "افتح الخطة",
    pdf: "PDF",
    registered: "تم تسجيلك! رقم رحلتك",
    errors: {
      model: "حصل خطأ مؤقت. جرّب مرة ثانية أو راسلنا على واتساب.",
      rate_limited: "وصلت للحد اليومي للمحادثات. كلّمنا على واتساب وبنكمل معك.",
      session_full: "المحادثة طالت! كمل معنا على واتساب.",
      not_configured: "المستشار غير متاح الآن. راسلنا على واتساب.",
    },
    wa: "تكلم مع إنسان على واتساب",
    privacy: "المحادثة محفوظة لتحسين خدمتك. لا تشارك بيانات حساسة هنا.",
  },
  en: {
    launcher: "Ask Nino",
    title: "Nino — your AI advisor",
    subtitle: "Instant replies · Free",
    hello:
      "Hi! I'm Nino, your advisor for pilot training in South Africa ✈️\n\nI can tell you what a licence really costs, which school fits your budget, and build you a free **personal Pilot Plan**. Where would you like to start?",
    chips: ["How much does pilot training cost?", "Which school fits me?", "Do I meet the requirements?", "How much do pilots earn?"],
    placeholder: "Type your question…",
    planReady: "Your Pilot Plan is ready",
    openPlan: "Open plan",
    pdf: "PDF",
    registered: "You're registered! Flight number",
    errors: {
      model: "Something went wrong. Try again or message us on WhatsApp.",
      rate_limited: "You've reached today's chat limit. Message us on WhatsApp and we'll continue.",
      session_full: "This chat got long! Let's continue on WhatsApp.",
      not_configured: "The advisor isn't available right now. Message us on WhatsApp.",
    },
    wa: "Talk to a human on WhatsApp",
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

export function AdvisorWidget({ lang }: { lang: Lang }) {
  const t = COPY[lang];
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Lazy init from localStorage. The server renders the closed launcher
  // only, which doesn't depend on these, so hydration still matches.
  const [sessionId, setSessionId] = useState<string | null>(() => (typeof window === "undefined" ? null : load().sessionId));
  const [messages, setMessages] = useState<Msg[]>(() => (typeof window === "undefined" ? [] : load().messages));
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Opened from a plan page (maybe on another device): continue that
    // plan's conversation so the advisor keeps its context.
    const onOpen = (e: Event) => {
      const sid = (e as CustomEvent<{ sessionId?: string }>).detail?.sessionId;
      if (sid && load().sessionId !== sid) {
        setSessionId(sid);
        setMessages([]);
      }
      setOpen(true);
    };
    window.addEventListener("nino:open-advisor", onOpen);
    return () => window.removeEventListener("nino:open-advisor", onOpen);
  }, []);

  useEffect(() => {
    save({ sessionId, messages });
  }, [sessionId, messages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy, open]);

  // Lock page scroll behind the full-screen panel on phones.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    if (window.innerWidth < 768) document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const send = useCallback(
    async (text: string) => {
      const msg = text.trim();
      if (!msg || busy) return;
      setError(null);
      setInput("");
      setBusy(true);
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
            } else if (ev.t === "registered") {
              patchLast((m) => ({ ...m, ref: ev.ref }));
              track("advisor_registered");
            } else if (ev.t === "error") setError(ev.code);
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

  if (pathname?.startsWith("/admin") || pathname?.startsWith("/r/")) return null;

  const errText = error ? t.errors[error as keyof typeof t.errors] ?? t.errors.model : null;

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            track("advisor_open", { page: pathname ?? "" });
          }}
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
        <div
          role="dialog"
          aria-label={t.title}
          className="fixed inset-0 z-[60] flex flex-col bg-nino-cream md:inset-auto md:bottom-6 md:start-6 md:h-[640px] md:max-h-[85vh] md:w-[400px] md:overflow-hidden md:rounded-3xl md:shadow-2xl md:shadow-black/30 md:ring-1 md:ring-black/10"
        >
          <div className="flex items-center gap-3 bg-nino-ink px-4 py-3 text-white" style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-nino-orange">
              <Sparkles size={18} />
            </span>
            <div className="flex-1">
              <p className="text-sm font-semibold">{t.title}</p>
              <p className="text-xs text-white/60">{t.subtitle}</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="rounded-full p-2 hover:bg-white/10">
              <X size={20} />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-[15px] leading-relaxed [overflow-wrap:anywhere]">
            <div className="max-w-[88%] space-y-1 rounded-2xl rounded-ss-md bg-white px-4 py-3 shadow-sm">
              <Rich text={t.hello} />
            </div>

            {messages.length === 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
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

            {messages.map((m, i) =>
              m.role === "user" ? (
                <div key={i} className="ms-auto w-fit max-w-[85%] rounded-2xl rounded-se-md bg-nino-orange px-4 py-2.5 text-white">
                  {m.text}
                </div>
              ) : (
                <div key={i} className="max-w-[88%] space-y-2">
                  {(m.text || (busy && i === messages.length - 1)) && (
                    <div className="space-y-1 rounded-2xl rounded-ss-md bg-white px-4 py-3 shadow-sm">
                      {m.text ? (
                        <Rich text={m.text} />
                      ) : (
                        <span className="inline-flex gap-1 py-1">
                          {[0, 1, 2].map((d) => (
                            <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-nino-ink/30" style={{ animationDelay: `${d * 120}ms` }} />
                          ))}
                        </span>
                      )}
                    </div>
                  )}
                  {m.plan && (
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
                </div>
              ),
            )}

            {errText && (
              <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {errText}{" "}
                <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" className="font-medium underline">
                  WhatsApp
                </a>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="border-t border-nino-line bg-white px-3 pt-3"
            style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
          >
            <div className="flex items-end gap-2">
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
            <div className="flex items-center justify-between gap-2 py-2 text-[11px] text-nino-ink/45">
              <span>{t.privacy}</span>
              <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" className="shrink-0 text-[#1aa851] underline">
                {t.wa}
              </a>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
