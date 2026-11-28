import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { isSameOriginRequest } from "@/lib/csrf";

function getExternalOrigin(request: NextRequest): string {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto =
    request.headers.get("x-forwarded-proto") ||
    (request.nextUrl.protocol ? request.nextUrl.protocol.replace(":", "") : "http");
  if (host) return `${proto}://${host}`;
  return request.nextUrl.origin;
}

/**
 * Next.js 16 proxy boundary (replaces legacy middleware.ts).
 * - Performs optimistic session redirect for /app/* routes (every page/action re-verifies DB session).
 * - Enforces same-origin CSRF check on non-auth state-changing /api/* routes.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith("/api/") && !pathname.startsWith("/api/auth/")) {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json({ error: "CSRF validation failed" }, { status: 403 });
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/app")) {
    const sessionCookie = getSessionCookie(request);
    if (!sessionCookie) {
      const loginUrl = new URL("/login", getExternalOrigin(request));
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/app/:path*", "/api/:path*"],
};
