import Anthropic from "@anthropic-ai/sdk";
import { createHash, randomUUID } from "crypto";
import { and, eq, gte, sql } from "drizzle-orm";
import { after } from "next/server";
import { db } from "@/db/client";
import { advisorSessions } from "@/db/schema";
import { systemPrompt } from "@/lib/advisor/prompt";
import { readiness, type StudentProfile } from "@/lib/advisor/profile";
import { cheapestFit } from "@/lib/advisor/matching";
import { TOOLS, runTool, type SessionState } from "@/lib/advisor/tools";
import { sanitize } from "@/lib/advisor/history";

// Streams the AI advisor's reply as newline-delimited JSON events:
//   {"t":"session","id"}  {"t":"text","d"}  {"t":"plan","url"}
//   {"t":"registered","ref"}  {"t":"error","code"}  {"t":"done"}

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = process.env.ADVISOR_MODEL || "claude-sonnet-5-5";
const MAX_MESSAGES_PER_SESSION = 40;
const MAX_SESSIONS_PER_IP_PER_DAY = 12;
const MAX_TOOL_ROUNDS = 6;

type Msg = Anthropic.MessageParam;

/** Keep the conversation bounded without splitting a tool call from its result. */
function trimHistory(messages: Msg[], keep = 36): Msg[] {
  if (messages.length <= keep) return messages;
  let start = messages.length - keep;
  while (start < messages.length) {
    const m = messages[start];
    if (m.role === "user" && typeof m.content === "string") break;
    start++;
  }
  return messages.slice(start);
}

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return Response.json({ error: "not_configured" }, { status: 503 });

  let body: { sessionId?: string; message?: string; lang?: string; page?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  const text = String(body.message ?? "").trim().slice(0, 1500);
  if (!text) return Response.json({ error: "empty" }, { status: 400 });
  const lang: "ar" | "en" = body.lang === "en" ? "en" : "ar";

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const ipHash = createHash("sha256").update(`${ip}:${process.env.SESSION_SECRET ?? "nino"}`).digest("hex").slice(0, 32);
  const now = new Date().toISOString();

  // Load or start the session.
  let row = body.sessionId
    ? (await db.select().from(advisorSessions).where(eq(advisorSessions.id, body.sessionId)).limit(1))[0]
    : undefined;

  if (!row) {
    const since = new Date(Date.now() - 86_400_000).toISOString();
    const [{ n }] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(advisorSessions)
      .where(and(eq(advisorSessions.ipHash, ipHash), gte(advisorSessions.createdAt, since)));
    if (n >= MAX_SESSIONS_PER_IP_PER_DAY) return Response.json({ error: "rate_limited" }, { status: 429 });
    const id = randomUUID();
    await db.insert(advisorSessions).values({
      id,
      lang,
      ipHash,
      sourcePage: String(body.page ?? "").slice(0, 200),
      createdAt: now,
      updatedAt: now,
    });
    row = (await db.select().from(advisorSessions).where(eq(advisorSessions.id, id)).limit(1))[0];
  }
  if (row.messageCount >= MAX_MESSAGES_PER_SESSION) return Response.json({ error: "session_full" }, { status: 429 });

  const state: SessionState = {
    id: row.id,
    lang,
    profile: (row.profile as StudentProfile) ?? {},
    applicationId: row.applicationId,
    planId: row.planId,
    score: row.score,
    tier: row.tier,
    inviteCode: req.headers.get("cookie")?.match(/(?:^|;\s*)nino_invite=([A-Z0-9]{6,12})/)?.[1] ?? null,
  };
  let messages: Msg[] = [...((row.messages as Msg[]) ?? []), { role: "user", content: text }];
  // Everything from here on is produced in this request.
  const baseLen = messages.length;

  // Slow side effects (PDF rendering, emails) run after the reply has
  // finished streaming, so the chat never waits on them or times out.
  const deferred: (() => Promise<unknown>)[] = [];
  state.defer = (fn) => deferred.push(fn);
  let finishStream: () => void = () => {};
  const streamDone = new Promise<void>((res) => (finishStream = res));
  after(async () => {
    await streamDone;
    for (const fn of deferred) await fn().catch((err) => console.error("[advisor] deferred task failed:", err));
  });

  const client = new Anthropic();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      // The student may close the chat mid-reply; keep going (save the
      // conversation, send the welcome email) even if nobody is listening.
      let open = true;
      const send = (obj: unknown) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));
        } catch {
          open = false;
        }
      };
      send({ t: "session", id: state.id });

      // Separate text from different tool rounds with one blank line.
      let wroteText = false;
      let needBreak = false;
      try {
        for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
          const r = readiness(state.profile);
          const call = () => {
            const s = client.messages.stream({
              model: MODEL,
              max_tokens: 1024,
              // This model's way of switching off up-front thinking: it only
              // thinks between tool calls ("disabled" is rejected).
              thinking: { type: "between_tools" } as unknown as Anthropic.ThinkingConfigParam,
              system: systemPrompt(lang, state.profile, r.missing),
              tools: TOOLS,
              // Last round: answer in words, no more tool calls, so the
              // student never ends up with silence.
              ...(round === MAX_TOOL_ROUNDS - 1 ? { tool_choice: { type: "none" as const } } : {}),
              messages: sanitize(trimHistory(messages).slice(), Math.max(0, trimHistory(messages).length - (messages.length - baseLen))),
            });
            let streamed = false;
            s.on("text", (delta) => {
              streamed = true;
              if (needBreak && wroteText) send({ t: "text", d: "\n\n" });
              needBreak = false;
              wroteText = true;
              send({ t: "text", d: delta });
            });
            return s.finalMessage().catch((err) => {
              throw Object.assign(err, { streamed });
            });
          };
          let final: Anthropic.Message;
          try {
            final = await call();
          } catch (err) {
            // Overloaded / rate limited / network blip: retry once, unless
            // half an answer was already shown.
            const status = (err as { status?: number }).status;
            if ((err as { streamed?: boolean }).streamed || (status && status < 429 && status !== 408)) throw err;
            await new Promise((res) => setTimeout(res, 1200));
            final = await call();
          }
          messages.push({
            role: "assistant",
            // Keep this request's thinking blocks for the tool loop; they're
            // stripped before saving.
            content: final.content.filter((b) => !(b.type === "text" && !b.text.trim())),
          });

          if (final.stop_reason !== "tool_use") break;

          const results: Anthropic.ToolResultBlockParam[] = [];
          for (const block of final.content) {
            if (block.type !== "tool_use") continue;
            try {
              const { result, effect } = await runTool(block.name, (block.input ?? {}) as Record<string, unknown>, state);
              if (effect?.type === "plan") send({ t: "plan", url: effect.url, id: effect.planId });
              if (effect?.type === "registered") send({ t: "registered", ref: effect.referenceCode });
              if (effect?.type === "schools") send({ t: "schools", schools: effect.schools });
              results.push({ type: "tool_result", tool_use_id: block.id, content: JSON.stringify(result) });
            } catch (err) {
              console.error(`[advisor] tool ${block.name} failed:`, err);
              results.push({ type: "tool_result", tool_use_id: block.id, content: "Tool failed. Continue without it.", is_error: true });
            }
          }
          messages.push({ role: "user", content: results });
          needBreak = true;
        }
      } catch (err) {
        const status = (err as { status?: number }).status;
        console.error(`[advisor] model call failed (session ${state.id}, status ${status ?? "?"}):`, err);
        // The API's own one-line reason (e.g. "credit balance is too low"),
        // shown small under the error so problems can be diagnosed from a
        // phone screenshot. It never contains keys or other users' data.
        const apiMsg = (err as { error?: { error?: { message?: string } } }).error?.error?.message ?? (err as Error).message ?? "";
        send({ t: "error", code: "model", status: status ?? 0, detail: String(apiMsg).slice(0, 160) });
      }

      // Final score with real school prices, then persist.
      try {
        const r = readiness(state.profile, await cheapestFit(state.profile));
        messages = sanitize(trimHistory(messages, 60));
        await db
          .update(advisorSessions)
          .set({
            messages,
            profile: state.profile,
            score: r.score,
            tier: r.tier,
            applicationId: state.applicationId,
            planId: state.planId,
            messageCount: row.messageCount + 1,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(advisorSessions.id, state.id));
      } catch (err) {
        console.error("[advisor] save failed:", err);
      }
      send({ t: "done" });
      try {
        controller.close();
      } catch {}
      finishStream();
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
