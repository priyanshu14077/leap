"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { describeError } from "@/lib/claude";
import { db, schema } from "@/lib/db";
import { MAX_PDF_BYTES, MAX_PDF_PAGES, countPdfPages, isPdf } from "@/lib/pdf";
import { extractProfile } from "@/lib/profile/extract";
import { ProfileSchema, TargetsSchema } from "@/lib/profile/schema";
import { currentUser } from "@/lib/session";
import { deletePrivate, putPrivate } from "@/lib/storage";
import type { ActionResult } from "./result";

export async function uploadResume(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const user = await currentUser();
  const file = formData.get("resume");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose a PDF to upload." };
  if (file.size > MAX_PDF_BYTES) return { ok: false, error: "That PDF is over 5 MB." };
  const buf = Buffer.from(await file.arrayBuffer());
  if (!isPdf(buf)) return { ok: false, error: "That file isn't a PDF." };
  const pages = countPdfPages(buf);
  if (pages > MAX_PDF_PAGES) return { ok: false, error: `That resume has ${pages} pages; the limit is ${MAX_PDF_PAGES}.` };

  const d = await db();
  const safeName = file.name.replace(/[^\w.-]+/g, "_").slice(-80) || "resume.pdf";
  const pathname = await putPrivate(`resumes/${user.id}/${safeName}`, buf, "application/pdf");
  const [resume] = await d
    .insert(schema.resumes)
    .values({ userId: user.id, blobPathname: pathname, filename: file.name.slice(0, 200), sizeBytes: file.size, pages: Math.max(pages, 1) })
    .returning({ id: schema.resumes.id });

  // Keep only the newest resume: older PDFs are removed from storage, not just hidden.
  const older = await d
    .delete(schema.resumes)
    .where(and(eq(schema.resumes.userId, user.id), ne(schema.resumes.id, resume.id)))
    .returning({ p: schema.resumes.blobPathname });
  if (older.length) await deletePrivate(older.map((o) => o.p)).catch(() => {});

  try {
    const draft = await extractProfile(user.id, buf);
    await d
      .insert(schema.profiles)
      .values({ userId: user.id, draft, sourceResumeId: resume.id })
      .onConflictDoUpdate({ target: schema.profiles.userId, set: { draft, sourceResumeId: resume.id, updatedAt: new Date() } });
  } catch (e) {
    revalidatePath("/profile");
    return { ok: false, error: `Saved the PDF, but extraction failed: ${describeError(e)}` };
  }
  revalidatePath("/profile");
  return { ok: true, message: "Extracted. Review every field, then confirm." };
}

export async function saveProfile(input: unknown): Promise<ActionResult> {
  const user = await currentUser();
  const parsed = ProfileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Some fields are invalid." };
  if (!parsed.data.name.trim()) return { ok: false, error: "Add your name." };
  const d = await db();
  const now = new Date();
  await d
    .insert(schema.profiles)
    .values({ userId: user.id, profile: parsed.data, draft: null, confirmedAt: now })
    .onConflictDoUpdate({ target: schema.profiles.userId, set: { profile: parsed.data, draft: null, confirmedAt: now, updatedAt: now } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Profile confirmed." };
}

export async function discardDraft(): Promise<ActionResult> {
  const user = await currentUser();
  const d = await db();
  await d.update(schema.profiles).set({ draft: null }).where(eq(schema.profiles.userId, user.id));
  revalidatePath("/profile");
  return { ok: true };
}

export async function saveTargets(input: unknown): Promise<ActionResult> {
  const user = await currentUser();
  const parsed = TargetsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Some fields are invalid." };
  const { floor, target } = parsed.data.compensation;
  if (floor != null && target != null && floor > target) return { ok: false, error: "The floor is above the target." };
  const d = await db();
  await d
    .insert(schema.profiles)
    .values({ userId: user.id, targets: parsed.data })
    .onConflictDoUpdate({ target: schema.profiles.userId, set: { targets: parsed.data, updatedAt: new Date() } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Targets saved." };
}
