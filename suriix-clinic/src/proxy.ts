import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "suriix_session";

const PUBLIC_PATHS = [
  "/login",
  "/admin/login",
  "/forgot-password",
  "/reset-password",
  "/subscribe",
  "/manifest.webmanifest",
];

function isPublicPath(pathname: string): boolean {
  if (pathname.startsWith("/_next") || pathname.startsWith("/api")) {
    return true;
  }
  if (pathname === "/favicon.ico" || pathname.endsWith(".svg") || pathname.endsWith(".png")) {
    return true;
  }
  // Public patient queue tracking ticket: /queue/<token> (but NOT /queue reception console).
  if (pathname.startsWith("/queue/") && pathname.length > "/queue/".length) {
    return true;
  }
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * Optimistic Next.js 16 Proxy guard.
 * Redirects unauthenticated page requests (no session cookie) to `/login`.
 * Real session validity, role authorization, and tenant isolation are ALWAYS
 * enforced server-side in route handlers and Server Components via `getCurrentSession()`.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  const hasCookie = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value);
  if (!hasCookie) {
    // Keep admin portal login completely separate from clinic login.
    if (pathname === "/admin" || pathname.startsWith("/admin/")) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") {
      loginUrl.searchParams.set("next", pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
