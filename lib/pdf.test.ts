import { describe, expect, it } from "vitest";
import { countPdfPages, isPdf } from "./pdf";

const pdf = (body: string) => Buffer.from(`%PDF-1.7\n${body}`, "latin1");

describe("pdf checks", () => {
  it("checks the magic bytes", () => {
    expect(isPdf(pdf(""))).toBe(true);
    expect(isPdf(Buffer.from("<html>"))).toBe(false);
  });
  it("counts page objects, not the page tree", () => {
    expect(countPdfPages(pdf("1 0 obj <</Type /Pages /Count 2>> 2 0 obj <</Type /Page>> 3 0 obj <</Type/Page>>"))).toBe(2);
  });
  it("falls back to /Count when page objects are compressed", () => {
    expect(countPdfPages(pdf("<</Type /Pages /Kids [4 0 R] /Count 7>>"))).toBe(7);
  });
});
