import "server-only";
import { after } from "next/server";
import { isProcessing, processQueue, requeueStuck } from "@/lib/eval/run";

/**
 * Called when a page renders with pending rows: if no worker is running here (e.g. the server
 * restarted mid-run), re-queue rows that are genuinely stuck and start a worker after the response.
 */
export async function ensureQueueRunning(userId: string, rows: { status: string }[]) {
  if (isProcessing(userId)) return;
  if (!rows.some((r) => r.status === "queued" || r.status === "evaluating")) return;
  await requeueStuck(userId);
  after(() => processQueue(userId));
}
