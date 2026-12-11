import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { and, count, eq, gte } from "drizzle-orm";
import { db, schema } from "@/lib/db";

export const MODEL = process.env.CLAUDE_MODEL ?? "claude-sonnet-5-5";
export const DAILY_LIMITS = { evaluate: 20, chat: 100, extract: 10 } as const;
export type UsageKind = keyof typeof DAILY_LIMITS;

/** Refusal fallbacks on every request (server-side, Anthropic picks the fallback model). */
export const FALLBACK = { betas: ["server-side-fallback-2026-07-01"] as Anthropic.Beta.AnthropicBeta[], fallbacks: "default" as const };

/** A failure the UI can show as-is. */
export class UserFacingError extends Error {}

let client: Anthropic | undefined;
export function claude(): Anthropic {
  if (process.env.CLAUDE_DISABLED === "true") throw new UserFacingError("AI features are switched off on this deployment.");
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new UserFacingError("ANTHROPIC_API_KEY is not set. Add it to .env.local and restart the server.");
  }
  client ??= new Anthropic();
  return client;
}

export function claudeStatus(): { ready: boolean; reason: string | null; model: string } {
  if (process.env.CLAUDE_DISABLED === "true") return { ready: false, reason: "AI features are switched off.", model: MODEL };
  if (!process.env.ANTHROPIC_API_KEY) return { ready: false, reason: "ANTHROPIC_API_KEY is not set.", model: MODEL };
  return { ready: true, reason: null, model: MODEL };
}

const startOfDay = () => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
};

export async function usedToday(userId: string, kind: UsageKind): Promise<number> {
  const d = await db();
  const [row] = await d
    .select({ n: count() })
    .from(schema.usageLog)
    .where(and(eq(schema.usageLog.userId, userId), eq(schema.usageLog.kind, kind), gte(schema.usageLog.createdAt, startOfDay())));
  return row?.n ?? 0;
}

export async function assertWithinLimit(userId: string, kind: UsageKind) {
  const used = await usedToday(userId, kind);
  if (used >= DAILY_LIMITS[kind]) {
    const what = kind === "chat" ? "chat messages" : kind === "evaluate" ? "evaluations" : "resume extractions";
    throw new UserFacingError(`Daily limit reached: ${DAILY_LIMITS[kind]} ${what} per day. It resets at 00:00 UTC.`);
  }
}

type UsageLike = {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
};

export async function logUsage(userId: string, kind: UsageKind, usage: UsageLike | null, stopReason: string | null, ok: boolean) {
  const d = await db();
  await d.insert(schema.usageLog).values({
    userId,
    kind,
    model: MODEL,
    inputTokens: usage?.input_tokens ?? 0,
    outputTokens: usage?.output_tokens ?? 0,
    cacheReadTokens: usage?.cache_read_input_tokens ?? 0,
    cacheWriteTokens: usage?.cache_creation_input_tokens ?? 0,
    stopReason,
    ok,
  });
}

/** Map SDK errors to a message the user can act on. Typed classes only, never message matching. */
export function describeError(e: unknown): string {
  if (e instanceof UserFacingError) return e.message;
  if (e instanceof Anthropic.AuthenticationError) return "The Anthropic API key was rejected. Check ANTHROPIC_API_KEY.";
  if (e instanceof Anthropic.PermissionDeniedError) return "This API key can't use the configured model.";
  if (e instanceof Anthropic.RateLimitError) return "Anthropic's rate limit was hit. Try again in a minute.";
  if (e instanceof Anthropic.BadRequestError) return "The request was rejected by the API.";
  if (e instanceof Anthropic.APIConnectionError) return "Couldn't reach the Anthropic API.";
  if (e instanceof Anthropic.APIError) return `The Anthropic API returned an error (${e.status ?? "unknown"}).`;
  return "Something went wrong.";
}
