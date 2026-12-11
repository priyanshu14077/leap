"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { AtsError, fetchBoard } from "@/lib/ats/fetch";
import { ATS_KINDS, type AtsKind, isValidSlug, parseBoardUrl } from "@/lib/ats/types";
import { DAILY_LIMITS, claudeStatus, usedToday } from "@/lib/claude";
import { db, schema } from "@/lib/db";
import { nextSeq } from "@/lib/data";
import { processQueue } from "@/lib/eval/run";
import { postingGuard } from "@/lib/security/guard";
import { currentUser } from "@/lib/session";
import type { ActionResult } from "./result";

export async function addCompany(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const user = await currentUser();
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const board = String(formData.get("board") ?? "").trim();
  let ats = String(formData.get("ats") ?? "") as AtsKind;
  let slug = board;
  const parsed = parseBoardUrl(board);
  if (parsed) {
    ats = parsed.ats;
    slug = parsed.slug;
  }
  if (!ATS_KINDS.includes(ats)) return { ok: false, error: "Pick Greenhouse, Lever or Ashby, or paste a board URL." };
  if (!isValidSlug(slug)) return { ok: false, error: "Paste a board URL like jobs.ashbyhq.com/kernel, or the board name." };
  let count = 0;
  try {
    count = (await fetchBoard(ats, slug, name || slug)).length;
  } catch (e) {
    return { ok: false, error: e instanceof AtsError ? e.message : "Couldn't reach that board." };
  }
  const d = await db();
  const res = await d
    .insert(schema.watchlist)
    .values({ userId: user.id, name: name || slug, ats, slug })
    .onConflictDoNothing()
    .returning({ id: schema.watchlist.id });
  if (!res.length) return { ok: false, error: "That board is already on your watchlist." };
  revalidatePath("/related");
  return { ok: true, message: `Added ${name || slug}: ${count} open role${count === 1 ? "" : "s"}.` };
}

export async function removeCompany(id: string): Promise<ActionResult> {
  const user = await currentUser();
  const d = await db();
  await d.delete(schema.watchlist).where(and(eq(schema.watchlist.id, id), eq(schema.watchlist.userId, user.id)));
  revalidatePath("/related");
  return { ok: true };
}

/** Evaluate one watchlist posting. The posting is re-read from the board, never taken from the client. */
export async function evaluatePosting(companyId: string, postingId: string): Promise<ActionResult<{ id: string }>> {
  const user = await currentUser();
  const status = claudeStatus();
  if (!status.ready) return { ok: false, error: `${status.reason} Evaluations can't run yet.` };
  if ((await usedToday(user.id, "evaluate")) >= DAILY_LIMITS.evaluate) {
    return { ok: false, error: `You've used today's ${DAILY_LIMITS.evaluate} evaluations. The limit resets at 00:00 UTC.` };
  }
  const d = await db();
  const [company] = await d.select().from(schema.watchlist).where(and(eq(schema.watchlist.id, companyId), eq(schema.watchlist.userId, user.id)));
  if (!company) return { ok: false, error: "Not on your watchlist." };
  const [p] = await d.select().from(schema.profiles).where(eq(schema.profiles.userId, user.id));
  if (!p?.profile || !p.targets) return { ok: false, error: "Confirm your profile and targets first." };
  let posting;
  try {
    posting = (await fetchBoard(company.ats, company.slug, company.name)).find((j) => j.id === postingId);
  } catch (e) {
    return { ok: false, error: e instanceof AtsError ? e.message : "Couldn't reach that board." };
  }
  if (!posting) return { ok: false, error: "That posting is no longer open." };
  const guard = postingGuard(posting.jd_html);
  const [row] = await d
    .insert(schema.evaluations)
    .values({ userId: user.id, seq: await nextSeq(user.id), source: "ats", status: "queued", company: company.name, role: posting.title, location: posting.location, url: posting.url, jdText: guard.clean, guardFlags: guard.flags })
    .returning({ id: schema.evaluations.id });
  after(() => processQueue(user.id));
  revalidatePath("/evaluations");
  return { ok: true, data: { id: row.id } };
}
