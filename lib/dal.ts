import "server-only";

export type SessionUser = { id: string; name: string | null; email: string | null; image: string | null };

/**
 * Auth is not wired in yet: every request acts as one fixed local user.
 * All data access already goes through requireUser() and filters by its id, so adding real
 * sign-in later means replacing only this function (and adding the auth tables).
 */
const LOCAL_USER: SessionUser = { id: "local-user", name: "Local user", email: null, image: null };

export async function requireUser(): Promise<SessionUser> {
  return LOCAL_USER;
}
