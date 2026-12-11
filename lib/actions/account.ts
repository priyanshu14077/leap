"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { deletePrivate } from "@/lib/storage";

/** Deletes the user's private files, then the user row; every app table cascades from it. */
export async function deleteMyData(_prev: unknown, formData: FormData): Promise<{ error?: string }> {
  const user = await requireUser();
  if (formData.get("confirm") !== "delete") return { error: 'Type "delete" to confirm.' };
  const d = await db();
  const files = await d.select({ p: schema.resumes.blobPathname }).from(schema.resumes).where(eq(schema.resumes.userId, user.id));
  await deletePrivate(files.map((f) => f.p));
  await d.delete(schema.users).where(eq(schema.users.id, user.id));
  redirect("/");
}
