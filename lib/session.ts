import "server-only";
import { ensureUser } from "@/lib/data";
import { requireUser } from "@/lib/dal";

/** requireUser() plus making sure the user row exists. Use this before any write. */
export async function currentUser() {
  const user = await requireUser();
  await ensureUser(user);
  return user;
}
