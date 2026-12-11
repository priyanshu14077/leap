import "server-only";
import { and, eq } from "drizzle-orm";
import { after } from "next/server";
import { db, schema } from "@/lib/db";
import { isProcessing, processQueue } from "@/lib/eval/run";

/**
 * Called when a page renders with pending rows: if no worker is running (e.g. the server restarted
 * mid-run), put stuck "evaluating" rows back in the queue and start one after the response.
 */
export async function ensureQueueRunning(userId: string, rows: { status: string }[]) {
  if (isProcessing(userId)) return;
  if (!rows.some((r) => r.status === "queued" || r.status === "evaluating")) return;
  const d = await db();
  await d.update(schema.evaluations).set({ status: "queued" }).where(and(eq(schema.evaluations.userId, userId), eq(schema.evaluations.status, "evaluating")));
  after(() => processQueue(userId));
}
