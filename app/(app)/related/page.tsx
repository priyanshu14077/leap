import type { Metadata } from "next";
import { AtsError, fetchBoard } from "@/lib/ats/fetch";
import { getProfileState, listEvaluations, listWatchlist } from "@/lib/data";
import { rankPostings } from "@/lib/related";
import { currentUser } from "@/lib/session";
import { RelatedView, type RelatedPosting } from "./view";

export const metadata: Metadata = { title: "Related jobs" };

export default async function RelatedPage() {
  const user = await currentUser();
  const [companies, profile, evals] = await Promise.all([listWatchlist(user.id), getProfileState(user.id), listEvaluations(user.id)]);
  const targetText = (profile.targets?.roles ?? []).map((r) => `${r.name} ${r.description}`).join(" ");
  const evaluated = new Map(evals.filter((e) => e.url).map((e) => [e.url!, e.id]));

  const boards = await Promise.all(
    companies.map(async (c) => {
      try {
        return { company: c, postings: await fetchBoard(c.ats, c.slug, c.name), error: null as string | null };
      } catch (e) {
        return { company: c, postings: [], error: e instanceof AtsError ? e.message : "Couldn't load this board." };
      }
    }),
  );

  const all = boards.flatMap((b) => b.postings.map((p) => ({ ...p, companyId: b.company.id })));
  const ranked: RelatedPosting[] = rankPostings(all, targetText).map((p) => ({
    id: p.id,
    companyId: (p as typeof p & { companyId: string }).companyId,
    company: p.company,
    title: p.title,
    location: p.location,
    url: p.url,
    postedAt: p.posted_at,
    score: p.score,
    matched: p.matched,
    evaluationId: evaluated.get(p.url) ?? null,
  }));

  return (
    <RelatedView
      postings={ranked.slice(0, 200)}
      companies={boards.map((b) => ({ id: b.company.id, name: b.company.name, ats: b.company.ats, slug: b.company.slug, open: b.postings.length, error: b.error }))}
      hasTargets={targetText.trim().length > 0}
    />
  );
}
