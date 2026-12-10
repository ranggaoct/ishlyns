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

// The owner can pin the default language for first-time visitors on "/".
// Read from the database at most once a minute per instance; any failure
// falls back to browser-language detection.
let pinned: { value: "id" | "en" | null; at: number } | null = null;
async function pinnedLocale(): Promise<"id" | "en" | null> {
  if (pinned && Date.now() - pinned.at < 60_000) return pinned.value;
  let value: "id" | "en" | null = null;
  try {
    const { db, schema } = await import("./lib/db/client");
    const [row] = await db
      .select({ l: schema.siteSettings.defaultLocale })
      .from(schema.siteSettings)
      .limit(1);
    value = row?.l === "id" || row?.l === "en" ? row.l : null;
  } catch {
    value = null;
  }
  pinned = { value, at: Date.now() };
  return value;
}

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

export default async function proxy(req: NextRequest, event: NextFetchEvent) {
  const { pathname } = req.nextUrl;
  if (pathname === "/" && !req.cookies.has("NEXT_LOCALE")) {
    const locale = await pinnedLocale();
    if (locale) {
      const url = req.nextUrl.clone();
      url.pathname = `/${locale}`;
      return NextResponse.redirect(url);
    }
  }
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
