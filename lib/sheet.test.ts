import ExcelJS from "exceljs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { buildExport, parseSheet, SheetError } = await import("./sheet");

async function xlsx(rows: (string | null)[][]) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("s");
  rows.forEach((r) => ws.addRow(r));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

describe("parseSheet", () => {
  it("reads an xlsx with the four columns, keeping extra columns and skipping blank rows", async () => {
    const buf = await xlsx([
      ["Company", "Role", "Link", "JD", "Notes"],
      ["Fernbank", "Backend", "https://boards.greenhouse.io/fernbank/jobs/1", "", "referral"],
      [null, null, null, null, null],
      ["Mossgate", "Full-stack", "", "We need React", ""],
    ]);
    const s = await parseSheet(buf, "jobs.xlsx");
    expect(s.columns).toEqual(["Company", "Role", "Link", "JD", "Notes"]);
    expect(s.rows).toHaveLength(2);
    expect(s.rows[1]).toMatchObject({ company: "Mossgate", jd: "We need React" });
    expect(s.rows[0].original.Notes).toBe("referral");
  });

  it("reads a csv", async () => {
    const s = await parseSheet(Buffer.from('company,role,link,jd\nQuillfield,Data,,"Python, SQL"\n'), "jobs.csv");
    expect(s.rows[0]).toMatchObject({ company: "Quillfield", jd: "Python, SQL" });
  });

  it("rejects missing columns, too many rows and other file types", async () => {
    await expect(parseSheet(await xlsx([["company", "role"], ["a", "b"]]), "a.xlsx")).rejects.toThrow(/Missing columns: link, jd/);
    const many = [["company", "role", "link", "jd"], ...Array.from({ length: 51 }, (_, i) => [`c${i}`, "r", "", "jd"])];
    await expect(parseSheet(await xlsx(many), "a.xlsx")).rejects.toThrow(/limit is 50/);
    await expect(parseSheet(Buffer.from("x"), "a.pdf")).rejects.toBeInstanceOf(SheetError);
  });
});

describe("buildExport", () => {
  it("writes the original columns plus the result columns", async () => {
    const buf = await buildExport([
      {
        original: { company: "Fernbank", role: "Backend", link: "", jd: "x" },
        company: "Fernbank",
        role: "Backend",
        link: "",
        total: 4.6,
        decision: "Strong apply",
        verdict: "Fits.",
        topGap: "Kubernetes",
        evaluatedAt: new Date("2026-12-11T00:00:00Z"),
      },
    ]);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as unknown as ArrayBuffer);
    const ws = wb.worksheets[0];
    expect(ws.getRow(1).values).toEqual([undefined, "company", "role", "link", "jd", "total", "decision", "verdict", "top gap", "evaluated_at"]);
    expect(ws.getRow(2).getCell(5).value).toBe(4.6);
  });
});
