import "server-only";
import { Readable } from "node:stream";
import ExcelJS from "exceljs";

export const MAX_ROWS = 50;
export const REQUIRED_COLUMNS = ["company", "role", "link", "jd"] as const;

export type SheetRow = { company: string; role: string; link: string; jd: string; original: Record<string, string> };
export type ParsedSheet = { columns: string[]; rows: SheetRow[] };

export class SheetError extends Error {}

function cellText(v: ExcelJS.CellValue): string {
  if (v == null) return "";
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") return String(v);
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object") {
    if ("richText" in v) return v.richText.map((r) => r.text).join("");
    if ("hyperlink" in v) return String(v.hyperlink ?? v.text ?? "");
    if ("text" in v) return String(v.text);
    if ("result" in v) return v.result == null ? "" : String(v.result);
  }
  return "";
}

export async function parseSheet(buf: Buffer, filename: string): Promise<ParsedSheet> {
  const wb = new ExcelJS.Workbook();
  const lower = filename.toLowerCase();
  try {
    if (lower.endsWith(".csv")) await wb.csv.read(Readable.from(buf));
    else if (lower.endsWith(".xlsx")) await wb.xlsx.load(buf as unknown as ArrayBuffer);
    else throw new SheetError("Upload an .xlsx or .csv file.");
  } catch (e) {
    if (e instanceof SheetError) throw e;
    throw new SheetError("That file couldn't be read as a spreadsheet.");
  }
  const ws = wb.worksheets[0];
  if (!ws) throw new SheetError("The spreadsheet is empty.");

  const header: string[] = [];
  ws.getRow(1).eachCell({ includeEmpty: true }, (c, i) => (header[i - 1] = cellText(c.value).trim()));
  const key = header.map((h) => h.toLowerCase());
  const missing = REQUIRED_COLUMNS.filter((c) => !key.includes(c));
  if (missing.length) throw new SheetError(`Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. Expected company, role, link, jd.`);

  const rows: SheetRow[] = [];
  for (let r = 2; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const original: Record<string, string> = {};
    header.forEach((h, i) => {
      if (h) original[h] = cellText(row.getCell(i + 1).value).trim();
    });
    const get = (c: string) => original[header[key.indexOf(c)]] ?? "";
    if (!Object.values(original).some(Boolean)) continue;
    rows.push({ company: get("company"), role: get("role"), link: get("link"), jd: get("jd"), original });
  }
  if (rows.length === 0) throw new SheetError("No data rows found under the header.");
  if (rows.length > MAX_ROWS) throw new SheetError(`That's ${rows.length} rows; the limit is ${MAX_ROWS} per file.`);
  return { columns: header.filter(Boolean), rows };
}

export type ExportRow = {
  original: Record<string, string> | null;
  company: string;
  role: string;
  link: string;
  total: number | null;
  decision: string | null;
  verdict: string | null;
  topGap: string | null;
  evaluatedAt: Date | null;
};

export async function buildExport(rows: ExportRow[]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Leap";
  const ws = wb.addWorksheet("Evaluations");
  const originalCols = [...new Set(rows.flatMap((r) => Object.keys(r.original ?? {})))];
  const base = originalCols.length ? originalCols : ["company", "role", "link"];
  const cols = [...base, "total", "decision", "verdict", "top gap", "evaluated_at"];
  ws.columns = cols.map((c) => ({ header: c, key: c, width: c === "jd" || c === "verdict" ? 60 : c === "total" ? 8 : 24 }));
  ws.getRow(1).font = { bold: true };
  ws.views = [{ state: "frozen", ySplit: 1 }];
  for (const r of rows) {
    const orig = r.original ?? { company: r.company, role: r.role, link: r.link };
    ws.addRow({
      ...Object.fromEntries(base.map((c) => [c, orig[c] ?? ""])),
      total: r.total,
      decision: r.decision ?? "",
      verdict: r.verdict ?? "",
      "top gap": r.topGap ?? "",
      evaluated_at: r.evaluatedAt ? r.evaluatedAt.toISOString() : "",
    });
  }
  return Buffer.from(await wb.xlsx.writeBuffer());
}
