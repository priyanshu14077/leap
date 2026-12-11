import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";

/**
 * Neon Auth (managed Better Auth). Enabled when NEON_AUTH_BASE_URL is set; otherwise the app
 * runs as one local user (see lib/dal.ts). Created lazily so `next build` needs no secrets.
 */
export function authEnabled() {
  return !!process.env.NEON_AUTH_BASE_URL;
}

type Auth = ReturnType<typeof createNeonAuth>;
const g = globalThis as unknown as { __leapAuth?: Auth };

export function auth(): Auth {
  g.__leapAuth ??= createNeonAuth({
    baseUrl: process.env.NEON_AUTH_BASE_URL!,
    cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET!, sameSite: "lax" },
  });
  return g.__leapAuth;
}
