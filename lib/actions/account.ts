"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth, authEnabled } from "@/lib/auth/server";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { deletePrivate } from "@/lib/storage";

/**
 * Deletes everything: the Neon Auth account (when sign-in is on), the user's private files, then
 * the user row, which every app table cascades from. The sign-in account goes first, so a wrong
 * password or a refusal from Neon Auth leaves everything as it was.
 */
export async function deleteMyData(_prev: unknown, formData: FormData): Promise<{ error?: string }> {
  const user = await requireUser();
  if (formData.get("confirm") !== "delete") return { error: 'Type "delete" to confirm.' };

  if (authEnabled()) {
    const password = String(formData.get("password") ?? "");
    if (!password) return { error: "Enter your password to delete your account." };
    const { error } = await auth().deleteUser({ password });
    if (error) {
      if (error.status === 400 || error.status === 401) return { error: "That password isn't right. Nothing was deleted." };
      return { error: `Neon Auth couldn't delete the account (${error.message || error.status}). Nothing was deleted.` };
    }
  }

  const d = await db();
  const files = await d.select({ p: schema.resumes.blobPathname }).from(schema.resumes).where(eq(schema.resumes.userId, user.id));
  await deletePrivate(files.map((f) => f.p));
  await d.delete(schema.users).where(eq(schema.users.id, user.id));
  redirect("/");
}
