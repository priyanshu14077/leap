import type { Posting } from "@/lib/ats/types";
import { htmlToText } from "@/lib/security/guard";

const STOP = new Set("a an and the of for to in on with at by or senior junior lead staff principal i ii iii iv engineer engineering role team".split(" "));

export function keywords(text: string): string[] {
  return [...new Set(text.toLowerCase().split(/[^a-z0-9+#.]+/).filter((w) => w.length > 1 && !STOP.has(w)))];
}

export type RankedPosting<T extends Posting = Posting> = T & { score: number; matched: string[] };

/**
 * Cheap local ranking, no LLM: overlap between the user's target-role keywords and the posting.
 * Title hits weigh 3×, JD hits 1×; score is 0–100.
 */
export function rankPostings<T extends Posting>(postings: T[], targetText: string): RankedPosting<T>[] {
  const kws = keywords(targetText);
  if (kws.length === 0) return postings.map((p) => ({ ...p, score: 0, matched: [] }));
  const max = kws.length * 4;
  return postings
    .map((p) => {
      const title = new Set(keywords(p.title));
      const body = new Set(keywords(htmlToText(p.jd_html).text.slice(0, 6000)));
      let s = 0;
      const matched: string[] = [];
      for (const k of kws) {
        const t = title.has(k);
        const b = body.has(k);
        if (t || b) matched.push(k);
        s += (t ? 3 : 0) + (b ? 1 : 0);
      }
      return { ...p, score: Math.round((s / max) * 100), matched };
    })
    // At least a fifth of the possible overlap, so a single shared word doesn't count as related.
    .filter((p) => p.score >= 20)
    .sort((a, b) => b.score - a.score || Date.parse(b.posted_at ?? "") - Date.parse(a.posted_at ?? "") || 0);
}
