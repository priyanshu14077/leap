"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { AtsError, fetchPosting } from "@/lib/ats/fetch";
import { parseBoardUrl } from "@/lib/ats/types";
import { DAILY_LIMITS, claudeStatus, usedToday } from "@/lib/claude";
import { db, schema } from "@/lib/db";
import { isProcessing, processQueue } from "@/lib/eval/run";
import { postingGuard } from "@/lib/security/guard";
import { currentUser } from "@/lib/session";
import { SheetError, parseSheet } from "@/lib/sheet";
import type { ActionResult } from "./result";

const MAX_JD = 40_000;

async function preflight(userId: string, n: number): Promise<string | null> {
  const status = claudeStatus();
  if (!status.ready) return `${status.reason} Evaluations can't run yet.`;
  const d = await db();
  const [p] = await d.select().from(schema.profiles).where(eq(schema.profiles.userId, userId));
  if (!p?.profile) return "Confirm your profile first (Profile → upload your resume).";
  if (!p.targets) return "Set your targets first (Profile → Targets).";
  const used = await usedToday(userId, "evaluate");
  if (used + n > DAILY_LIMITS.evaluate) {
    return `That would pass today's limit of ${DAILY_LIMITS.evaluate} evaluations (${DAILY_LIMITS.evaluate - used} left).`;
  }
  return null;
}

function kick(userId: string) {
  after(() => processQueue(userId));
}

/** Fetch a JD from an ATS posting URL. Only the three ATS hosts are ever contacted. */
async function jdFromLink(link: string): Promise<{ jd: string; company?: string; role?: string; location?: string } | null> {
  const ref = parseBoardUrl(link);
  if (!ref?.jobId) return null;
  const posting = await fetchPosting(ref);
  if (!posting) return null;
  return { jd: posting.jd_html, role: posting.title, location: posting.location };
}

export async function createPasteEvaluation(_prev: unknown, formData: FormData): Promise<ActionResult<{ id: string }>> {
  const user = await currentUser();
  const jdRaw = String(formData.get("jd") ?? "").slice(0, MAX_JD);
  const url = String(formData.get("url") ?? "").trim() || null;
  if (url && !/^https:\/\//i.test(url)) return { ok: false, error: "The link must start with https://" };
  const blocked = await preflight(user.id, 1);
  if (blocked) return { ok: false, error: blocked };

  let source = jdRaw;
  let meta: { role?: string; location?: string } = {};
  if (!source.trim()) {
    if (!url) return { ok: false, error: "Paste the job description, or a Greenhouse, Lever or Ashby posting link." };
    try {
      const fetched = await jdFromLink(url);
      if (!fetched) return { ok: false, error: "Paste the job description: only Greenhouse, Lever and Ashby posting links can be fetched." };
      source = fetched.jd;
      meta = fetched;
    } catch (e) {
      return { ok: false, error: e instanceof AtsError ? e.message : "Couldn't fetch that posting." };
    }
  }
  const guard = postingGuard(source);
  if (guard.clean.length < 80) return { ok: false, error: "That job description is too short to evaluate." };

  const d = await db();
  const [row] = await d
    .insert(schema.evaluations)
    .values({ userId: user.id, source: "paste", status: "queued", url, jdText: guard.clean, guardFlags: guard.flags, role: meta.role ?? null, location: meta.location ?? null })
    .returning({ id: schema.evaluations.id });
  kick(user.id);
  revalidatePath("/evaluations");
  return { ok: true, data: { id: row.id } };
}

export async function uploadSheet(_prev: unknown, formData: FormData): Promise<ActionResult<{ queued: number; needsInput: number }>> {
  const user = await currentUser();
  const file = formData.get("sheet");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose an .xlsx or .csv file." };
  if (file.size > 5 * 1024 * 1024) return { ok: false, error: "That file is over 5 MB." };
  let sheet;
  try {
    sheet = await parseSheet(Buffer.from(await file.arrayBuffer()), file.name);
  } catch (e) {
    return { ok: false, error: e instanceof SheetError ? e.message : "That file couldn't be read." };
  }
  const blocked = await preflight(user.id, 0);
  if (blocked) return { ok: false, error: blocked };

  const d = await db();
  const [batch] = await d
    .insert(schema.batches)
    .values({ userId: user.id, filename: file.name.slice(0, 200), columns: sheet.columns, rowCount: sheet.rows.length })
    .returning({ id: schema.batches.id });

  let queued = 0;
  let needsInput = 0;
  const values = [];
  for (const [i, r] of sheet.rows.entries()) {
    let jd = r.jd.slice(0, MAX_JD);
    let error: string | null = null;
    if (!jd.trim() && r.link) {
      try {
        jd = (await jdFromLink(r.link))?.jd ?? "";
      } catch {
        jd = "";
      }
    }
    const guard = jd.trim() ? postingGuard(jd) : null;
    const ready = !!guard && guard.clean.length >= 80;
    if (!ready) error = "Needs JD text";
    if (ready) queued++;
    else needsInput++;
    values.push({
      userId: user.id,
      batchId: batch.id,
      rowIndex: i,
      source: "sheet" as const,
      status: ready ? ("queued" as const) : ("needs_input" as const),
      company: r.company || null,
      role: r.role || null,
      url: /^https:\/\//i.test(r.link) ? r.link : null,
      jdText: guard?.clean ?? null,
      guardFlags: guard?.flags ?? [],
      sourceRow: r.original,
      error,
    });
  }
  await d.insert(schema.evaluations).values(values);
  if (queued) kick(user.id);
  revalidatePath("/evaluations");
  return { ok: true, data: { queued, needsInput } };
}

export async function provideJd(id: string, jdRaw: string): Promise<ActionResult> {
  const user = await currentUser();
  const guard = postingGuard(jdRaw.slice(0, MAX_JD));
  if (guard.clean.length < 80) return { ok: false, error: "That job description is too short to evaluate." };
  const blocked = await preflight(user.id, 1);
  if (blocked) return { ok: false, error: blocked };
  const d = await db();
  const res = await d
    .update(schema.evaluations)
    .set({ jdText: guard.clean, guardFlags: guard.flags, status: "queued", error: null })
    .where(and(eq(schema.evaluations.id, id), eq(schema.evaluations.userId, user.id)))
    .returning({ id: schema.evaluations.id });
  if (!res.length) return { ok: false, error: "Not found." };
  kick(user.id);
  revalidatePath("/evaluations");
  return { ok: true };
}

export async function retryEvaluations(ids: string[]): Promise<ActionResult> {
  const user = await currentUser();
  if (!ids.length) return { ok: true };
  const blocked = await preflight(user.id, ids.length);
  if (blocked) return { ok: false, error: blocked };
  const d = await db();
  await d
    .update(schema.evaluations)
    .set({ status: "queued", error: null })
    .where(and(eq(schema.evaluations.userId, user.id), inArray(schema.evaluations.id, ids), inArray(schema.evaluations.status, ["failed", "done"])));
  kick(user.id);
  revalidatePath("/evaluations");
  return { ok: true };
}

export async function deleteEvaluations(ids: string[]): Promise<ActionResult> {
  const user = await currentUser();
  if (!ids.length) return { ok: true };
  const d = await db();
  await d.delete(schema.evaluations).where(and(eq(schema.evaluations.userId, user.id), inArray(schema.evaluations.id, ids)));
  revalidatePath("/evaluations");
  return { ok: true };
}

/** Re-kick the queue (e.g. after a server restart left rows queued). */
export async function resumeQueue(): Promise<void> {
  const user = await currentUser();
  if (isProcessing(user.id)) return;
  const d = await db();
  // Rows stuck in "evaluating" after a restart go back to the queue.
  await d
    .update(schema.evaluations)
    .set({ status: "queued" })
    .where(and(eq(schema.evaluations.userId, user.id), eq(schema.evaluations.status, "evaluating")));
  kick(user.id);
}
