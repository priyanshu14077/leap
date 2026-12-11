import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { and, asc, eq, isNull, lt, or } from "drizzle-orm";
import { FALLBACK, MODEL, UserFacingError, assertWithinLimit, claude, describeError, logUsage } from "@/lib/claude";
import { db, schema } from "@/lib/db";
import type { Profile, Targets } from "@/lib/profile/schema";
import { EvaluationSchema, type FinalEvaluation } from "./schema";
import { finalize } from "./score";

let rubric: string | undefined;
async function loadRubric() {
  rubric ??= await readFile(path.join(process.cwd(), "lib", "eval", "rubric.md"), "utf8");
  return rubric;
}

const esc = (s: string) => s.replace(/<\/?(job_posting|profile|targets|guard_flags)\b[^>]*>/gi, "");

export async function evaluatePosting(
  userId: string,
  input: { profile: Profile; targets: Targets; jd: string; url: string | null; flags: string[] },
): Promise<FinalEvaluation> {
  await assertWithinLimit(userId, "evaluate");
  const c = claude();
  const system = await loadRubric();
  let usage = null;
  let stop: string | null = null;
  try {
    const stream = c.beta.messages.stream({
      model: MODEL,
      max_tokens: 16000,
      ...FALLBACK,
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      output_config: { effort: "medium", format: betaZodOutputFormat(EvaluationSchema) },
      messages: [
        {
          role: "user",
          content: [
            `<profile>\n${esc(JSON.stringify(input.profile, null, 1))}\n</profile>`,
            `<targets>\n${esc(JSON.stringify(input.targets, null, 1))}\n</targets>`,
            `<guard_flags>\n${input.flags.length ? input.flags.map(esc).join("\n") : "none"}\n</guard_flags>`,
            `Posting URL: ${input.url ?? "not given"}`,
            `<job_posting>\n${esc(input.jd)}\n</job_posting>`,
            "Evaluate this posting for this candidate using the rubric.",
          ].join("\n\n"),
        },
      ],
    });
    const msg = await stream.finalMessage();
    usage = msg.usage;
    stop = msg.stop_reason;
    if (msg.stop_reason === "refusal") throw new UserFacingError("The model declined to evaluate this posting.");
    if (msg.stop_reason === "max_tokens") throw new UserFacingError("The evaluation ran out of room. Try a shorter posting.");
    if (!msg.parsed_output) throw new UserFacingError("The evaluation came back in an unexpected shape. Try again.");
    await logUsage(userId, "evaluate", usage, stop, true);
    const result = finalize(msg.parsed_output);
    // Guard flags always surface, even if the model didn't repeat them.
    result.injection_flags = [...new Set([...input.flags, ...result.injection_flags])];
    return result;
  } catch (e) {
    await logUsage(userId, "evaluate", usage, stop, false);
    throw e;
  }
}

/* ───────────── Queue: one row at a time per user ───────────── */

const running = ((globalThis as unknown as { __leapQueue?: Set<string> }).__leapQueue ??= new Set<string>());

export function isProcessing(userId: string) {
  return running.has(userId);
}

/** An evaluation takes well under a minute; one "evaluating" for longer lost its worker. */
export const STUCK_AFTER_MS = 5 * 60_000;

/**
 * Put rows whose worker died (server restart, function timeout) back in the queue. Rows claimed
 * recently are left alone: another server instance may still be working on them.
 */
export async function requeueStuck(userId: string) {
  const d = await db();
  const e = schema.evaluations;
  await d
    .update(e)
    .set({ status: "queued" })
    .where(and(eq(e.userId, userId), eq(e.status, "evaluating"), or(isNull(e.startedAt), lt(e.startedAt, new Date(Date.now() - STUCK_AFTER_MS)))));
}

/** Process every queued evaluation for the user, oldest first. Safe to call repeatedly. */
export async function processQueue(userId: string): Promise<void> {
  if (running.has(userId)) return;
  running.add(userId);
  try {
    const d = await db();
    for (;;) {
      const [next] = await d
        .select()
        .from(schema.evaluations)
        .where(and(eq(schema.evaluations.userId, userId), eq(schema.evaluations.status, "queued")))
        .orderBy(asc(schema.evaluations.createdAt), asc(schema.evaluations.rowIndex))
        .limit(1);
      if (!next) return;
      const claimed = await d
        .update(schema.evaluations)
        .set({ status: "evaluating", error: null, startedAt: new Date() })
        .where(and(eq(schema.evaluations.id, next.id), eq(schema.evaluations.status, "queued")))
        .returning({ id: schema.evaluations.id });
      if (claimed.length === 0) continue;
      await runOne(userId, next);
    }
  } finally {
    running.delete(userId);
  }
}

async function runOne(userId: string, row: typeof schema.evaluations.$inferSelect) {
  const d = await db();
  const where = and(eq(schema.evaluations.id, row.id), eq(schema.evaluations.userId, userId));
  try {
    const [p] = await d.select().from(schema.profiles).where(eq(schema.profiles.userId, userId));
    if (!p?.profile || !p.targets) throw new UserFacingError("Confirm your profile and targets before evaluating.");
    if (!row.jdText) {
      await d.update(schema.evaluations).set({ status: "needs_input", error: "Needs JD text" }).where(where);
      return;
    }
    const result = await evaluatePosting(userId, {
      profile: p.profile as Profile,
      targets: p.targets as Targets,
      jd: row.jdText,
      url: row.url,
      flags: row.guardFlags,
    });
    await d
      .update(schema.evaluations)
      .set({
        status: "done",
        result,
        total: result.total,
        decision: result.decision,
        company: row.company || result.company,
        role: row.role || result.role,
        location: result.location || row.location,
        evaluatedAt: new Date(),
        error: null,
      })
      .where(where);
  } catch (e) {
    if (!(e instanceof UserFacingError)) console.error("evaluation failed", row.id, e instanceof Error ? e.name : "unknown");
    await d.update(schema.evaluations).set({ status: "failed", error: describeError(e) }).where(where);
  }
}
