import { describe, expect, it } from "vitest";
import ashby from "./__fixtures__/ashby.json";
import greenhouse from "./__fixtures__/greenhouse.json";
import lever from "./__fixtures__/lever.json";
import { normalizeAshby, normalizeGreenhouse, normalizeLever } from "./normalize";
import { parseBoardUrl } from "./types";

describe("ATS contracts", () => {
  it("normalizes Greenhouse and decodes its escaped HTML once", () => {
    const [p] = normalizeGreenhouse("Fernbank", greenhouse);
    expect(p).toEqual({
      id: "4012345",
      company: "Fernbank",
      title: "Backend Engineer, Platform",
      location: "Remote - US",
      url: "https://boards.greenhouse.io/fernbank/jobs/4012345",
      posted_at: "2026-10-28T09:00:00-04:00",
      jd_html: "<p>We build &amp; ship.</p><ul><li>3+ years TypeScript</li></ul>",
    });
  });

  it("normalizes Lever, folding lists and additional text into the JD", () => {
    const [p] = normalizeLever("Mossgate", lever);
    expect(p.title).toBe("Full-stack Engineer");
    expect(p.location).toBe("London");
    expect(p.posted_at).toBe(new Date(1730000000000).toISOString());
    expect(p.jd_html).toContain("<li>Postgres</li>");
    expect(p.jd_html).toContain("Visa sponsorship");
  });

  it("normalizes Ashby, drops unlisted jobs and appends compensation", () => {
    const out = normalizeAshby("Brackenridge", ashby);
    expect(out).toHaveLength(1);
    expect(out[0].jd_html).toContain("€70K – €85K");
  });
});

describe("parseBoardUrl", () => {
  it.each([
    ["https://boards.greenhouse.io/fernbank", { ats: "greenhouse", slug: "fernbank", jobId: null }],
    ["boards.greenhouse.io/fernbank/jobs/4012345", { ats: "greenhouse", slug: "fernbank", jobId: "4012345" }],
    ["https://job-boards.greenhouse.io/fernbank/jobs/77", { ats: "greenhouse", slug: "fernbank", jobId: "77" }],
    ["jobs.lever.co/mossgate", { ats: "lever", slug: "mossgate", jobId: null }],
    ["https://jobs.lever.co/mossgate/5f1c2a8e-1b2c-4d3e-9f00-1234567890ab", { ats: "lever", slug: "mossgate", jobId: "5f1c2a8e-1b2c-4d3e-9f00-1234567890ab" }],
    ["https://jobs.ashbyhq.com/kernel", { ats: "ashby", slug: "kernel", jobId: null }],
  ])("%s", (url, ref) => expect(parseBoardUrl(url)).toEqual(ref));

  it("rejects other hosts", () => {
    expect(parseBoardUrl("https://example.com/jobs/1")).toBeNull();
    expect(parseBoardUrl("https://linkedin.com/jobs/view/1")).toBeNull();
    expect(parseBoardUrl("not a url")).toBeNull();
  });
});
