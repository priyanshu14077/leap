import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { FinalEvaluation } from "@/lib/eval/schema";
import { requireUser } from "@/lib/dal";
import { buildExport } from "@/lib/sheet";

export async function GET(req: Request) {
  const user = await requireUser();
  const batch = new URL(req.url).searchParams.get("batch");
  const d = await db();
  const where = batch && /^[0-9a-f-]{36}$/i.test(batch)
    ? and(eq(schema.evaluations.userId, user.id), eq(schema.evaluations.batchId, batch))
    : eq(schema.evaluations.userId, user.id);
  const rows = await d.select().from(schema.evaluations).where(where).orderBy(asc(schema.evaluations.createdAt), asc(schema.evaluations.rowIndex));
  const buf = await buildExport(
    rows.map((r) => {
      const res = r.result as FinalEvaluation | null;
      const top = res?.gaps.find((g) => g.severity === "high") ?? res?.gaps[0];
      return {
        original: r.sourceRow ?? null,
        company: r.company ?? "",
        role: r.role ?? "",
        link: r.url ?? "",
        total: r.total,
        decision: r.decision,
        verdict: res?.verdict ?? r.error ?? null,
        topGap: top?.gap ?? null,
        evaluatedAt: r.evaluatedAt,
      };
    }),
  );
  return new Response(new Uint8Array(buf), {
    headers: {
      "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "content-disposition": `attachment; filename="leap-evaluations-${new Date().toISOString().slice(0, 10)}.xlsx"`,
      "cache-control": "no-store",
    },
  });
}
