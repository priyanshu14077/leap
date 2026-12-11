import { describe, expect, it } from "vitest";
import { buildFeed, isRecent } from "./jobs";

const NOW = Date.parse("2026-12-11T12:00:00Z");
const daysAgo = (d: number) => new Date(NOW - d * 86_400_000).toISOString();
const post = (id: string, title: string, posted_at: string | null, url = `https://x/${id}`) => ({ id, company: "Acme", title, location: "", url, posted_at, jd_html: "<p>Backend APIs in Go</p>" });
const board = { id: "b1", name: "Acme", ats: "ashby" as const, slug: "acme" };

describe("isRecent", () => {
  it("accepts the last 7 days and rejects older, undated and far-future dates", () => {
    expect(isRecent(daysAgo(0), NOW)).toBe(true);
    expect(isRecent(daysAgo(6.9), NOW)).toBe(true);
    expect(isRecent(daysAgo(7.1), NOW)).toBe(false);
    expect(isRecent(daysAgo(-3), NOW)).toBe(false);
    expect(isRecent(null, NOW)).toBeNull();
    expect(isRecent("not a date", NOW)).toBeNull();
  });
});

describe("buildFeed", () => {
  it("keeps only recent postings, counts what it hid, dedupes by URL and ranks", () => {
    const feed = buildFeed(
      [
        {
          board,
          error: null,
          postings: [
            post("1", "Backend Engineer", daysAgo(2)),
            post("2", "Backend Engineer", daysAgo(40)),
            post("3", "Backend Engineer", null),
            post("4", "Go Backend Engineer", daysAgo(1)),
            post("5", "Backend Engineer", daysAgo(1), "https://x/1"),
          ],
        },
      ],
      "Backend engineer: APIs in Go",
      NOW,
    );
    expect(feed.postings.map((p) => p.id)).toEqual(["4", "1"]);
    expect(feed.postings.every((p) => p.companyId === "b1")).toBe(true);
    expect(feed.olderHidden).toBe(1);
    expect(feed.undatedHidden).toBe(1);
    expect(feed.boards[0]).toMatchObject({ open: 5, recent: 2, error: null });
  });

  it("orders equal scores newest first", () => {
    const feed = buildFeed([{ board, error: null, postings: [post("old", "Backend Engineer", daysAgo(5)), post("new", "Backend Engineer", daysAgo(1))] }], "Backend engineer", NOW);
    expect(feed.postings.map((p) => p.id)).toEqual(["new", "old"]);
  });
});
