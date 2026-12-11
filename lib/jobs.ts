import type { AtsKind, Posting } from "@/lib/ats/types";
import { rankPostings, type RankedPosting } from "@/lib/related";

/** Related jobs only shows roles first published within this many days. */
export const RECENT_DAYS = 7;
const DAY_MS = 86_400_000;

export type FollowedBoard = { id: string; name: string; ats: AtsKind; slug: string };
export type BoardResult = { board: FollowedBoard; postings: Posting[]; error: string | null };
export type FeedPosting = RankedPosting<Posting & { companyId: string }>;
export type BoardSummary = FollowedBoard & { open: number; recent: number; error: string | null };
export type JobFeed = { postings: FeedPosting[]; boards: BoardSummary[]; olderHidden: number; undatedHidden: number };

/**
 * True when the posting was first published within `days` of `now`.
 * Postings with no date (or a date in the future beyond a day of clock skew) are not "recent":
 * we can't vouch for their freshness, so they're counted and hidden rather than guessed at.
 */
export function isRecent(postedAt: string | null, now: number, days = RECENT_DAYS): boolean | null {
  if (!postedAt) return null;
  const t = Date.parse(postedAt);
  if (Number.isNaN(t)) return null;
  const age = now - t;
  return age >= -DAY_MS && age <= days * DAY_MS;
}

/**
 * Pure: takes fetched boards, keeps postings from the last `days`, drops duplicates
 * (same URL listed twice), ranks them against the target roles, and orders by
 * relevance, then newest first.
 */
export function buildFeed(results: BoardResult[], targetText: string, now: number, days = RECENT_DAYS): JobFeed {
  let olderHidden = 0;
  let undatedHidden = 0;
  const seen = new Set<string>();
  const recent: (Posting & { companyId: string })[] = [];
  const boards: BoardSummary[] = [];

  for (const r of results) {
    let count = 0;
    for (const p of r.postings) {
      const fresh = isRecent(p.posted_at, now, days);
      if (fresh === null) undatedHidden++;
      else if (!fresh) olderHidden++;
      else if (!seen.has(p.url)) {
        seen.add(p.url);
        recent.push({ ...p, companyId: r.board.id });
        count++;
      }
    }
    boards.push({ ...r.board, open: r.postings.length, recent: count, error: r.error });
  }

  return { postings: rankPostings(recent, targetText), boards, olderHidden, undatedHidden };
}
