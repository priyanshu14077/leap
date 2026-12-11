import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { auth, authEnabled } from "@/lib/auth/server";

export type SessionUser = { id: string; name: string | null; email: string | null; image: string | null };

/** Used only when NEON_AUTH_BASE_URL is unset (local development without auth). */
const LOCAL_USER: SessionUser = { id: "local-user", name: "Local user", email: null, image: null };

/** The signed-in user, or null. One session lookup per request. */
export const getUser = cache(async (): Promise<SessionUser | null> => {
  if (!authEnabled()) return LOCAL_USER;
  // Mark the route dynamic first: Neon's getSession catches Next's dynamic-usage signal.
  await connection();
  const { data } = await auth().getSession();
  const u = data?.user;
  if (!u) return null;
  return { id: u.id, name: u.name || null, email: u.email || null, image: u.image ?? null };
});

/**
 * Every page, route handler and server action calls this; all data access filters by the
 * returned id. The proxy also redirects signed-out visitors, but this is the real check.
 */
export async function requireUser(): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in");
  return user;
}
