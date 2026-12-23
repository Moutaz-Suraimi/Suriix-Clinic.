import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "suriix_session";
const LAST_ACTIVE_COOKIE_NAME = "suriix_last_active";
const IDLE_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes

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
 * Redirects unauthenticated or idle-expired (> 5 min) page requests to login.
 * Real session validity, role authorization, and tenant isolation are ALWAYS
 * enforced server-side in route handlers and Server Components via `getCurrentSession()`.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const hasCookie = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value);
  if (!hasCookie) {
    if (isAdminRoute) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") {
      loginUrl.searchParams.set("next", pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  // Enforce 5-minute idle / away timeout on server navigation.
  const lastActiveRaw = request.cookies.get(LAST_ACTIVE_COOKIE_NAME)?.value;
  const now = Date.now();
  if (lastActiveRaw) {
    const lastActive = Number(lastActiveRaw);
    if (Number.isFinite(lastActive) && now - lastActive > IDLE_TIMEOUT_MS) {
      const target = isAdminRoute ? "/admin/login?reason=idle" : "/login?reason=idle";
      const response = NextResponse.redirect(new URL(target, request.url));
      response.cookies.set(SESSION_COOKIE_NAME, "", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        expires: new Date(0),
      });
      response.cookies.set(LAST_ACTIVE_COOKIE_NAME, "", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        expires: new Date(0),
      });
      return response;
    }
  }

  const response = NextResponse.next();
  response.cookies.set(LAST_ACTIVE_COOKIE_NAME, String(now), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
