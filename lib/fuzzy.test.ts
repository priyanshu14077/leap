import { describe, expect, it } from "vitest";
import { fuzzyFilter, fuzzyMatch } from "./fuzzy";

describe("fuzzyMatch", () => {
  it("matches subsequences and reports the matched indices", () => {
    expect(fuzzyMatch("evjd", "Evaluate a JD")?.indices).toEqual([0, 1, 11, 12]);
  });
  it("rejects when the characters are not in order", () => {
    expect(fuzzyMatch("dj", "Evaluate a JD")).toBeNull();
  });
  it("matches everything on an empty query", () => {
    expect(fuzzyMatch("  ", "anything")).toEqual({ score: 0, indices: [] });
  });
});

describe("fuzzyFilter", () => {
  const items = ["Upload a resume", "Upload a spreadsheet", "Evaluate a JD"];
  it("ranks consecutive and word-start matches first", () => {
    expect(fuzzyFilter("upsp", items, (s) => s).map((r) => r.item)).toEqual(["Upload a spreadsheet"]);
    expect(fuzzyFilter("res", items, (s) => s)[0].item).toBe("Upload a resume");
  });
  it("keeps the original order for an empty query", () => {
    expect(fuzzyFilter("", items, (s) => s).map((r) => r.item)).toEqual(items);
  });
});
