import type { Metadata } from "next";
import { getProfileState, listEvaluations, listWatchlist } from "@/lib/data";
import { RECENT_DAYS } from "@/lib/jobs";
import { loadJobFeed } from "@/lib/jobs.loader";
import { currentUser } from "@/lib/session";
import { RelatedView, type RelatedPosting } from "./view";

export const metadata: Metadata = { title: "Related jobs" };

export default async function RelatedPage() {
  const user = await currentUser();
  const [companies, profile, evals] = await Promise.all([listWatchlist(user.id), getProfileState(user.id), listEvaluations(user.id)]);
  const targetText = (profile.targets?.roles ?? []).map((r) => `${r.name} ${r.description}`).join(" ");
  const evaluated = new Map(evals.filter((e) => e.url).map((e) => [e.url!, e.id]));

  const feed = await loadJobFeed(
    companies.map((c) => ({ id: c.id, name: c.name, ats: c.ats, slug: c.slug })),
    targetText,
  );

  const postings: RelatedPosting[] = feed.postings.slice(0, 200).map((p) => ({
    id: p.id,
    companyId: p.companyId,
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
      postings={postings}
      companies={feed.boards}
      hasTargets={targetText.trim().length > 0}
      days={RECENT_DAYS}
      olderHidden={feed.olderHidden}
      undatedHidden={feed.undatedHidden}
    />
  );
}
