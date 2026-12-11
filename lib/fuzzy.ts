export type FuzzyMatch = { score: number; indices: number[] };

/**
 * Subsequence fuzzy match. Every query character must appear in order.
 * Scores reward consecutive runs and matches at word starts; lower gaps score higher.
 * Returns null when the query is not a subsequence of the text.
 */
export function fuzzyMatch(query: string, text: string): FuzzyMatch | null {
  const q = query.trim().toLowerCase();
  if (!q) return { score: 0, indices: [] };
  const t = text.toLowerCase();
  const indices: number[] = [];
  let score = 0;
  let ti = 0;
  let prev = -2;
  for (const ch of q) {
    if (ch === " ") continue;
    const found = t.indexOf(ch, ti);
    if (found === -1) return null;
    indices.push(found);
    const wordStart = found === 0 || /[\s\-_/.]/.test(t[found - 1]);
    score += 1 + (found === prev + 1 ? 3 : 0) + (wordStart ? 2 : 0) - Math.min(found - ti, 5) * 0.1;
    prev = found;
    ti = found + 1;
  }
  return { score, indices };
}

/** Filters and sorts items by fuzzy score, best first. Stable for equal scores. */
export function fuzzyFilter<T>(query: string, items: T[], text: (item: T) => string): Array<{ item: T; match: FuzzyMatch }> {
  return items
    .map((item, i) => ({ item, i, match: fuzzyMatch(query, text(item)) }))
    .filter((x): x is { item: T; i: number; match: FuzzyMatch } => x.match !== null)
    .sort((a, b) => b.match.score - a.match.score || a.i - b.i)
    .map(({ item, match }) => ({ item, match }));
}
