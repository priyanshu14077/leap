import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { FinalEvaluation } from "@/lib/eval/schema";
import type { Profile, Targets } from "@/lib/profile/schema";

/* Every query takes the user id and filters by it. */

/** Make sure the user row exists (auth isn't wired in, so the local user is created on demand). */
export async function ensureUser(user: { id: string; name: string | null; email: string | null }) {
  const d = await db();
  await d.insert(schema.users).values({ id: user.id, name: user.name, email: user.email }).onConflictDoNothing();
}

/** The next free LEAP number for the user; reserve `n` numbers starting at the returned value. */
export async function nextSeq(userId: string): Promise<number> {
  const d = await db();
  const [row] = await d
    .select({ max: sql<number | null>`max(${schema.evaluations.seq})` })
    .from(schema.evaluations)
    .where(eq(schema.evaluations.userId, userId));
  return (row?.max ?? 0) + 1;
}

export type ProfileState = {
  draft: Profile | null;
  profile: Profile | null;
  targets: Targets | null;
  confirmedAt: Date | null;
  resume: { id: string; filename: string; pages: number; sizeBytes: number; createdAt: Date } | null;
};

export async function getProfileState(userId: string): Promise<ProfileState> {
  const d = await db();
  const [p] = await d.select().from(schema.profiles).where(eq(schema.profiles.userId, userId));
  const [r] = await d
    .select({ id: schema.resumes.id, filename: schema.resumes.filename, pages: schema.resumes.pages, sizeBytes: schema.resumes.sizeBytes, createdAt: schema.resumes.createdAt })
    .from(schema.resumes)
    .where(eq(schema.resumes.userId, userId))
    .orderBy(desc(schema.resumes.createdAt))
    .limit(1);
  return {
    draft: (p?.draft as Profile | null) ?? null,
    profile: (p?.profile as Profile | null) ?? null,
    targets: (p?.targets as Targets | null) ?? null,
    confirmedAt: p?.confirmedAt ?? null,
    resume: r ?? null,
  };
}

export type EvaluationRow = {
  id: string;
  number: number;
  status: (typeof schema.evaluationStatus.enumValues)[number];
  source: (typeof schema.evaluationSource.enumValues)[number];
  company: string | null;
  role: string | null;
  location: string | null;
  url: string | null;
  total: number | null;
  decision: (typeof schema.decision.enumValues)[number] | null;
  verdict: string | null;
  error: string | null;
  batchId: string | null;
  createdAt: Date;
  evaluatedAt: Date | null;
};

export async function listEvaluations(userId: string): Promise<EvaluationRow[]> {
  const d = await db();
  const rows = await d
    .select({
      id: schema.evaluations.id,
      number: schema.evaluations.seq,
      status: schema.evaluations.status,
      source: schema.evaluations.source,
      company: schema.evaluations.company,
      role: schema.evaluations.role,
      location: schema.evaluations.location,
      url: schema.evaluations.url,
      total: schema.evaluations.total,
      decision: schema.evaluations.decision,
      verdict: sql<string | null>`${schema.evaluations.result}->>'verdict'`,
      error: schema.evaluations.error,
      batchId: schema.evaluations.batchId,
      createdAt: schema.evaluations.createdAt,
      evaluatedAt: schema.evaluations.evaluatedAt,
    })
    .from(schema.evaluations)
    .where(eq(schema.evaluations.userId, userId))
    .orderBy(desc(schema.evaluations.seq));
  return rows;
}

export type EvaluationDetail = EvaluationRow & {
  jdText: string | null;
  guardFlags: string[];
  result: FinalEvaluation | null;
};

export async function getEvaluation(userId: string, id: string): Promise<EvaluationDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const d = await db();
  const e = schema.evaluations;
  const [row] = await d
    .select({
      id: e.id,
      number: e.seq,
      status: e.status,
      source: e.source,
      company: e.company,
      role: e.role,
      location: e.location,
      url: e.url,
      total: e.total,
      decision: e.decision,
      verdict: sql<string | null>`${e.result}->>'verdict'`,
      error: e.error,
      batchId: e.batchId,
      createdAt: e.createdAt,
      evaluatedAt: e.evaluatedAt,
      jdText: e.jdText,
      guardFlags: e.guardFlags,
      result: e.result,
    })
    .from(e)
    .where(and(eq(e.id, id), eq(e.userId, userId)));
  if (!row) return null;
  return { ...row, result: row.result as FinalEvaluation | null };
}

export async function listWatchlist(userId: string) {
  const d = await db();
  return d.select().from(schema.watchlist).where(eq(schema.watchlist.userId, userId)).orderBy(asc(schema.watchlist.name));
}

export async function listChat(userId: string, evaluationId: string) {
  const d = await db();
  return d
    .select({ id: schema.chatMessages.id, role: schema.chatMessages.role, content: schema.chatMessages.content })
    .from(schema.chatMessages)
    .where(and(eq(schema.chatMessages.userId, userId), eq(schema.chatMessages.evaluationId, evaluationId)))
    .orderBy(asc(schema.chatMessages.createdAt));
}
