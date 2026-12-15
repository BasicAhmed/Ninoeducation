import type Anthropic from "@anthropic-ai/sdk";

type Msg = Anthropic.MessageParam;

/**
 * Make a stored conversation safe to send back to the API: no empty text
 * blocks, roles strictly alternating (consecutive same-role turns are
 * merged), and every tool_use answered by a tool_result. One bad turn
 * (a timeout mid-tool, a dropped connection) must never break the chat
 * for good.
 */
export function sanitize(messages: Msg[], keepThinkingFrom = Infinity): Msg[] {
  const blocks = (m: Msg, keepThinking: boolean) =>
    (typeof m.content === "string" ? [{ type: "text", text: m.content } as Anthropic.TextBlockParam] : (m.content as Anthropic.ContentBlockParam[])).filter(
      (b) =>
        !(b.type === "text" && !(b as Anthropic.TextBlockParam).text.trim()) &&
        // Thinking blocks are signed for the request that produced them:
        // they must be passed back within that request's tool loop, but are
        // rejected if replayed in a later request.
        (keepThinking || ((b.type as string) !== "thinking" && (b.type as string) !== "redacted_thinking")),
    );
  const out: { role: "user" | "assistant"; content: Anthropic.ContentBlockParam[] }[] = [];
  for (const [idx, m] of messages.entries()) {
    if (m.role !== "user" && m.role !== "assistant") continue;
    const c = blocks(m, idx >= keepThinkingFrom);
    if (!c.length) continue;
    const last = out[out.length - 1];
    if (last && last.role === m.role) last.content.push(...c);
    else out.push({ role: m.role, content: c });
  }
  // Answer any tool_use that has no matching tool_result in the next turn.
  for (let i = 0; i < out.length; i++) {
    if (out[i].role !== "assistant") continue;
    const ids = out[i].content.filter((b) => b.type === "tool_use").map((b) => (b as Anthropic.ToolUseBlockParam).id);
    if (!ids.length) continue;
    let next = out[i + 1];
    if (!next || next.role !== "user") {
      next = { role: "user", content: [] };
      out.splice(i + 1, 0, next);
    }
    const answered = new Set(next.content.filter((b) => b.type === "tool_result").map((b) => (b as Anthropic.ToolResultBlockParam).tool_use_id));
    const missing = ids.filter((id) => !answered.has(id)).map(
      (id) => ({ type: "tool_result", tool_use_id: id, content: "Not completed.", is_error: true }) as Anthropic.ToolResultBlockParam,
    );
    // tool_results must come first in the user turn.
    next.content = [...next.content.filter((b) => b.type === "tool_result"), ...missing, ...next.content.filter((b) => b.type !== "tool_result")];
  }
  // A conversation must start with the user.
  while (out.length && out[0].role !== "user") out.shift();
  return out as Msg[];
}

