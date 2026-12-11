import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_AUTH_SKIP_ROUTES, processAuthMiddleware } from "@neon/auth/server";
import { buildCsp, createNonce } from "@/lib/security/csp";

const CONSOLE = ["/evaluations", "/profile", "/related", "/settings"];
const isConsole = (p: string) => CONSOLE.some((r) => p === r || p.startsWith(r + "/"));

/**
 * 1. Console routes: Neon Auth refreshes the session cookie or redirects to sign-in.
 *    (A convenience only: every page and action checks the session itself via lib/dal.ts.)
 * 2. Every page: a per-request nonce CSP.
 */
export async function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  const setCookies: string[] = [];

  if (process.env.NEON_AUTH_BASE_URL && isConsole(request.nextUrl.pathname)) {
    const result = await processAuthMiddleware({
      request,
      pathname: request.nextUrl.pathname,
      skipRoutes: DEFAULT_AUTH_SKIP_ROUTES,
      loginUrl: "/auth/sign-in",
      baseUrl: process.env.NEON_AUTH_BASE_URL,
      cookieSecret: process.env.NEON_AUTH_COOKIE_SECRET ?? "",
      sameSite: "lax",
    });
    if (result.action !== "allow") {
      const to = new URL(result.redirectUrl);
      // Come back to the page that was asked for after signing in (lib/actions/auth.ts checks it's local).
      if (result.action === "redirect_login" && !to.searchParams.has("next")) to.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
      const res = NextResponse.redirect(to);
      for (const c of result.cookies ?? []) res.headers.append("Set-Cookie", c);
      return res;
    }
    for (const [k, v] of Object.entries(result.headers ?? {})) requestHeaders.set(k, v);
    setCookies.push(...(result.cookies ?? []));
  }

  const nonce = createNonce();
  const csp = buildCsp(nonce, process.env.NODE_ENV === "development");
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  for (const c of setCookies) response.headers.append("Set-Cookie", c);
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|favicon.ico|icon.svg).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
