import { describe, expect, it } from "vitest";
import { rankPostings } from "./related";

const p = (title: string, jd: string) => ({ id: title, company: "c", title, location: "", url: "https://x", posted_at: null, jd_html: jd });
const TARGET = "Backend engineer: APIs in Go and Postgres";

describe("rankPostings", () => {
  it("ranks title matches above body-only matches", () => {
    const out = rankPostings([p("Platform Engineer", "<p>Backend APIs in Go and Postgres</p>"), p("Backend Engineer", "<p>Go, Postgres, APIs</p>")], TARGET);
    expect(out.map((o) => o.title)).toEqual(["Backend Engineer", "Platform Engineer"]);
    expect(out[0].matched).toEqual(expect.arrayContaining(["backend", "go", "postgres"]));
  });

  it("drops postings that share only a word or nothing", () => {
    const out = rankPostings([p("Sales Manager", "<p>quota</p>"), p("Product Designer", "<p>Work with backend engineers</p>")], TARGET);
    expect(out).toEqual([]);
  });
});
