import {
  NextResponse,
  type NextFetchEvent,
  type NextMiddleware,
  type NextRequest,
} from "next/server";
import createMiddleware from "next-intl/middleware";
import type { NextAuthRequest } from "next-auth";
import { auth } from "./lib/auth";
import { routing } from "./i18n/routing";

const intl = createMiddleware(routing);

// First line of defence for /admin. Pages and server actions check the
// session again (see lib/auth/guard.ts), so this is not the only gate.
const requireSession = (req: NextAuthRequest, _event: NextFetchEvent) => {
  if (req.auth?.user?.email) return NextResponse.next();
  const login = new URL("/admin/login", req.nextUrl.origin);
  login.searchParams.set(
    "callbackUrl",
    req.nextUrl.pathname + req.nextUrl.search,
  );
  return NextResponse.redirect(login);
};
const adminGuard: NextMiddleware = auth(requireSession);

export default function proxy(req: NextRequest, event: NextFetchEvent) {
  const { pathname } = req.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return adminGuard(req, event);
  }
  return intl(req);
}

export const config = {
  // Everything except API routes, Next internals and files with an
  // extension (ads.txt, sitemap.xml, robots.txt, images, …).
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
