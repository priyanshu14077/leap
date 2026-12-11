import "server-only";
import { AtsError, fetchBoard } from "@/lib/ats/fetch";
import { buildFeed, RECENT_DAYS, type BoardResult, type FollowedBoard, type JobFeed } from "@/lib/jobs";

/** At most this many boards are fetched at once, so a long watchlist doesn't fan out unbounded. */
const CONCURRENCY = 4;

async function loadBoard(board: FollowedBoard): Promise<BoardResult> {
  try {
    return { board, postings: await fetchBoard(board.ats, board.slug, board.name), error: null };
  } catch (e) {
    return { board, postings: [], error: e instanceof AtsError ? e.message : "Couldn't load this board." };
  }
}

/** Fetches every followed board (cached, see lib/ats/fetch.ts) and builds the last-7-days feed. */
export async function loadJobFeed(boards: FollowedBoard[], targetText: string, days = RECENT_DAYS): Promise<JobFeed> {
  const results: BoardResult[] = new Array(boards.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, boards.length) }, async () => {
      while (next < boards.length) {
        const i = next++;
        results[i] = await loadBoard(boards[i]);
      }
    }),
  );
  return buildFeed(results, targetText, Date.now(), days);
}
