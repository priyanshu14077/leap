import "server-only";
import { normalizeAshby, normalizeGreenhouse, normalizeLever } from "./normalize";
import { type AtsKind, type BoardRef, type Posting, isValidSlug } from "./types";

/** The only outbound hosts the app talks to. URLs are built here; no user-supplied URL is fetched. */
const ENDPOINT: Record<AtsKind, (slug: string) => string> = {
  greenhouse: (s) => `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(s)}/jobs?content=true`,
  lever: (s) => `https://api.lever.co/v0/postings/${encodeURIComponent(s)}?mode=json`,
  ashby: (s) => `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(s)}?includeCompensation=true`,
};

export class AtsError extends Error {}

/**
 * 6-hour cache of normalized boards, in process memory. Next's fetch cache can't be used: large
 * boards are 5–10 MB, over its 2 MB per-entry limit, so they would silently never be cached.
 * Per-instance on serverless, which is fine for a cache.
 */
const TTL_MS = 6 * 60 * 60 * 1000;
type Entry = { at: number; jobs: Promise<Posting[]> };
const g = globalThis as unknown as { __leapAts?: Map<string, Entry> };
const cache: Map<string, Entry> = (g.__leapAts ??= new Map());

export async function fetchBoard(ats: AtsKind, slug: string, company: string): Promise<Posting[]> {
  if (!isValidSlug(slug)) throw new AtsError("That board name isn't valid.");
  const key = `${ats}:${slug.toLowerCase()}`;
  const hit = cache.get(key);
  if (!hit || Date.now() - hit.at > TTL_MS) {
    const jobs = loadBoard(ats, slug);
    cache.set(key, { at: Date.now(), jobs });
    jobs.catch(() => cache.delete(key));
  }
  const jobs = await cache.get(key)!.jobs;
  return jobs.map((j) => ({ ...j, company }));
}

async function loadBoard(ats: AtsKind, slug: string): Promise<Posting[]> {
  let res: Response;
  try {
    res = await fetch(ENDPOINT[ats](slug), {
      headers: { accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new AtsError(`Couldn't reach ${ats}.`);
  }
  if (res.status === 404) throw new AtsError(`No ${ats} board called “${slug}”.`);
  if (!res.ok) throw new AtsError(`${ats} returned ${res.status}.`);
  const data = await res.json();
  if (ats === "greenhouse") return normalizeGreenhouse(slug, data);
  if (ats === "lever") return normalizeLever(slug, data);
  return normalizeAshby(slug, data);
}

/** Find one posting on its board (all three APIs serve the full board; it's cached for 6 hours). */
export async function fetchPosting(ref: BoardRef): Promise<Posting | null> {
  if (!ref.jobId) return null;
  const jobs = await fetchBoard(ref.ats, ref.slug, ref.slug);
  return jobs.find((j) => j.id === ref.jobId) ?? null;
}
