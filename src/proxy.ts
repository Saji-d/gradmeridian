import { NextResponse, type NextRequest } from "next/server";
import { accessCookie, refreshCookie, refreshSession, sessionCookies } from "@/features/owner/auth";

export async function proxy(request: NextRequest) {
  const privatePage = /^\/(admin|owner|my-matches|applications|documents|calendar|bookmarks|compare|notifications|planner|profile|settings)(\/|$)/
    .test(request.nextUrl.pathname);
  // Server Components cannot set cookies, so an expired owner session is renewed here. Every page can show
  // the owner's bookmarks and progress, so renewal is not limited to private pages.
  const refresh = !request.cookies.has(accessCookie) ? request.cookies.get(refreshCookie)?.value : undefined;
  const session = refresh ? await refreshSession(refresh) : undefined;
  const renewed = session ? sessionCookies(session) : session === null ? [accessCookie, refreshCookie]
    .map((name) => ({ name, value: "", path: "/", maxAge: 0 })) : [];
  for (const { name, value } of renewed) {
    if (value) request.cookies.set(name, value);
    else request.cookies.delete(name);
  }

  const nonce = btoa(crypto.randomUUID());
  const dev = process.env.NODE_ENV === "development";
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self'",
    "connect-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "media-src 'self' data:",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set(dev ? "Content-Security-Policy-Report-Only" : "Content-Security-Policy", policy);
  for (const cookie of renewed) response.cookies.set(cookie);
  if (privatePage) {
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Robots-Tag", "noindex");
  } else if (request.nextUrl.pathname === "/" && (request.cookies.has(accessCookie) || request.cookies.has(refreshCookie))) {
    response.headers.set("Cache-Control", "private, no-store");
  }
  return response;
}

// Link prefetches skip the proxy, as the framework's CSP guide recommends.
export const config = {
  matcher: [{
    source: "/((?!_next/static|_next/image|favicon.ico|meridian.svg|photos/).*)",
    missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }],
  }],
};
