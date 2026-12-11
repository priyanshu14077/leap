import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { getPrivate } from "@/lib/storage";

/** Serves a resume PDF only to the user who uploaded it. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  const d = await db();
  const [r] = await d.select().from(schema.resumes).where(and(eq(schema.resumes.id, id), eq(schema.resumes.userId, user.id)));
  if (!r) return new Response("Not found", { status: 404 });
  const file = await getPrivate(r.blobPathname);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file), {
    headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="resume.pdf"`, "cache-control": "private, no-store", "x-content-type-options": "nosniff" },
  });
}
