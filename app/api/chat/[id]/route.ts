import type Anthropic from "@anthropic-ai/sdk";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { and, asc, eq } from "drizzle-orm";
import { CHAT_RULES, MAX_CHAT_CHARS } from "@/lib/chat";
import { FALLBACK, MODEL, UserFacingError, assertWithinLimit, claude, describeError, logUsage } from "@/lib/claude";
import { db, schema } from "@/lib/db";
import { ensureUser } from "@/lib/data";
import { getUser } from "@/lib/dal";

const sse = (obj: unknown) => `data: ${JSON.stringify(obj)}\n\n`;
const strip = (s: string) => s.replace(/<\/?(job_posting|profile|targets|evaluation)\b[^>]*>/gi, "");

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  // A fetch, not a navigation: answer 401 instead of redirecting to the sign-in page.
  const user = await getUser();
  if (!user) return Response.json({ error: "Your session ended. Sign in again to keep chatting." }, { status: 401 });
  await ensureUser(user);
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: "Not found" }, { status: 404 });
  const body = (await req.json().catch(() => null)) as { message?: unknown } | null;
  const message = typeof body?.message === "string" ? body.message.trim().slice(0, MAX_CHAT_CHARS) : "";
  if (!message) return Response.json({ error: "Empty message" }, { status: 400 });

  const d = await db();
  const [ev] = await d.select().from(schema.evaluations).where(and(eq(schema.evaluations.id, id), eq(schema.evaluations.userId, user.id)));
  if (!ev) return Response.json({ error: "Not found" }, { status: 404 });
  if (ev.status !== "done" || !ev.result) return Response.json({ error: "Chat opens once the evaluation is done." }, { status: 409 });
  const [p] = await d.select().from(schema.profiles).where(eq(schema.profiles.userId, user.id));

  let client: Anthropic;
  try {
    await assertWithinLimit(user.id, "chat");
    client = claude();
  } catch (e) {
    const limited = e instanceof UserFacingError && e.message.startsWith("Daily limit");
    return Response.json({ error: describeError(e) }, { status: limited ? 429 : 503 });
  }

  const history = await d
    .select({ role: schema.chatMessages.role, content: schema.chatMessages.content })
    .from(schema.chatMessages)
    .where(and(eq(schema.chatMessages.evaluationId, id), eq(schema.chatMessages.userId, user.id)))
    .orderBy(asc(schema.chatMessages.createdAt));
  await d.insert(schema.chatMessages).values({ userId: user.id, evaluationId: id, role: "user", content: message });

  const rubric = await readFile(path.join(process.cwd(), "lib", "eval", "rubric.md"), "utf8");
  const context = [
    `<profile>\n${strip(JSON.stringify(p?.profile ?? {}, null, 1))}\n</profile>`,
    `<targets>\n${strip(JSON.stringify(p?.targets ?? {}, null, 1))}\n</targets>`,
    `<evaluation>\n${strip(JSON.stringify(ev.result, null, 1))}\n</evaluation>`,
    `<job_posting>\n${strip(ev.jdText ?? "")}\n</job_posting>`,
  ].join("\n\n");

  const turns = [...history.slice(-20), { role: "user" as const, content: message }];
  // The API needs the conversation to start with a user turn; keep strict alternation.
  while (turns.length && turns[0].role !== "user") turns.shift();
  const messages: Anthropic.Beta.BetaMessageParam[] = turns.map((t, i) =>
    i === 0
      ? { role: "user", content: [{ type: "text", text: context, cache_control: { type: "ephemeral" } }, { type: "text", text: t.content }] }
      : { role: t.role, content: t.content },
  );

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let text = "";
      let usage = null;
      let stop: string | null = null;
      try {
        const s = client.beta.messages.stream({
          model: MODEL,
          max_tokens: 4000,
          ...FALLBACK,
          system: [{ type: "text", text: `${CHAT_RULES}\n\n---\n\n${rubric}`, cache_control: { type: "ephemeral" } }],
          output_config: { effort: "low" },
          messages,
        });
        for await (const event of s) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            text += event.delta.text;
            controller.enqueue(encoder.encode(sse({ t: event.delta.text })));
          }
        }
        const final = await s.finalMessage();
        usage = final.usage;
        stop = final.stop_reason;
        if (final.stop_reason === "refusal") throw new UserFacingError("The model declined to answer that.");
        await d.insert(schema.chatMessages).values({ userId: user.id, evaluationId: id, role: "assistant", content: text || "…" });
        await logUsage(user.id, "chat", usage, stop, true);
        controller.enqueue(encoder.encode(sse({ done: true, stop })));
      } catch (e) {
        await logUsage(user.id, "chat", usage, stop, false).catch(() => {});
        controller.enqueue(encoder.encode(sse({ error: describeError(e) })));
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
}
