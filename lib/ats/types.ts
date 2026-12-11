export const ATS_KINDS = ["greenhouse", "lever", "ashby"] as const;
export type AtsKind = (typeof ATS_KINDS)[number];

export type Posting = {
  id: string;
  company: string;
  title: string;
  location: string;
  url: string;
  posted_at: string | null;
  jd_html: string;
};

export type BoardRef = { ats: AtsKind; slug: string; jobId: string | null };

const SLUG = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;

/** Parse a board or posting URL from one of the three supported ATS hosts. Anything else → null. */
export function parseBoardUrl(input: string): BoardRef | null {
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(input.trim()) ? input.trim() : `https://${input.trim()}`);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase();
  const parts = u.pathname.split("/").filter(Boolean);
  const slug = parts[0];
  if (!slug || !SLUG.test(slug)) return null;
  if (host === "boards.greenhouse.io" || host === "job-boards.greenhouse.io") {
    const jobId = parts[1] === "jobs" && /^\d+$/.test(parts[2] ?? "") ? parts[2] : (u.searchParams.get("gh_jid") ?? null);
    return { ats: "greenhouse", slug, jobId };
  }
  if (host === "jobs.lever.co") {
    const jobId = parts[1] && /^[0-9a-f-]{36}$/i.test(parts[1]) ? parts[1] : null;
    return { ats: "lever", slug, jobId };
  }
  if (host === "jobs.ashbyhq.com") {
    const jobId = parts[1] && /^[0-9a-f-]{36}$/i.test(parts[1]) ? parts[1] : null;
    return { ats: "ashby", slug, jobId };
  }
  return null;
}

export function isValidSlug(slug: string) {
  return SLUG.test(slug);
}
