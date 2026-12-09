import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

const intl = createMiddleware(routing);

export default intl;

export const config = {
  // Everything except API routes, the admin area, Next internals and files
  // with an extension (ads.txt, sitemap.xml, robots.txt, images, …).
  matcher: ["/((?!api|admin|_next|_vercel|.*\\..*).*)"],
};
