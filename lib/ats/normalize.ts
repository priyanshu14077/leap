import type { Posting } from "./types";

/* Pure normalizers, kept separate from fetch so contract tests can run against saved fixtures. */

const decodeOnce = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");

type GreenhouseJob = {
  id: number;
  title: string;
  absolute_url: string;
  location?: { name?: string } | null;
  updated_at?: string | null;
  first_published?: string | null;
  content?: string | null;
};
export function normalizeGreenhouse(company: string, data: { jobs?: GreenhouseJob[] }): Posting[] {
  return (data.jobs ?? []).map((j) => ({
    id: String(j.id),
    company,
    title: j.title.trim(),
    location: j.location?.name ?? "",
    url: j.absolute_url,
    posted_at: j.first_published ?? j.updated_at ?? null,
    // Greenhouse returns the HTML entity-escaped.
    jd_html: decodeOnce(j.content ?? ""),
  }));
}

type LeverJob = {
  id: string;
  text: string;
  hostedUrl: string;
  createdAt?: number | null;
  categories?: { location?: string | null; allLocations?: string[] | null } | null;
  description?: string | null;
  lists?: { text: string; content: string }[] | null;
  additional?: string | null;
};
export function normalizeLever(company: string, data: LeverJob[]): Posting[] {
  return (Array.isArray(data) ? data : []).map((j) => ({
    id: j.id,
    company,
    title: j.text.trim(),
    location: j.categories?.location ?? j.categories?.allLocations?.join(", ") ?? "",
    url: j.hostedUrl,
    posted_at: j.createdAt ? new Date(j.createdAt).toISOString() : null,
    jd_html: [j.description ?? "", ...(j.lists ?? []).map((l) => `<h3>${l.text}</h3><ul>${l.content}</ul>`), j.additional ?? ""].join("\n"),
  }));
}

type AshbyJob = {
  id: string;
  title: string;
  location?: string | null;
  jobUrl: string;
  publishedAt?: string | null;
  descriptionHtml?: string | null;
  isListed?: boolean;
  compensation?: { compensationTierSummary?: string | null } | null;
};
export function normalizeAshby(company: string, data: { jobs?: AshbyJob[] }): Posting[] {
  return (data.jobs ?? [])
    .filter((j) => j.isListed !== false)
    .map((j) => ({
      id: j.id,
      company,
      title: j.title.trim(),
      location: j.location ?? "",
      url: j.jobUrl,
      posted_at: j.publishedAt ?? null,
      jd_html:
        (j.descriptionHtml ?? "") +
        (j.compensation?.compensationTierSummary ? `<p>Compensation: ${j.compensation.compensationTierSummary}</p>` : ""),
    }));
}
