import type { MetadataRoute } from "next";

/** robots.txt: everything public is crawlable; admin and APIs are not. */
export function robotsRules(origin: string): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
      // AdSense's crawler must see every page that can show ads.
      { userAgent: "Mediapartners-Google", allow: "/" },
    ],
    sitemap: `${origin}/sitemap.xml`,
  };
}

/**
 * Whether the rules let this crawler fetch the homepage. Matches the most
 * specific user-agent group, as crawlers do.
 */
export function robotsAllowsRoot(
  robots: MetadataRoute.Robots,
  userAgent: string,
): boolean {
  const rules = Array.isArray(robots.rules) ? robots.rules : [robots.rules];
  const list = (v: string | string[] | undefined) =>
    v === undefined ? [] : Array.isArray(v) ? v : [v];
  const own = rules.filter((r) =>
    list(r.userAgent).some((u) => u.toLowerCase() === userAgent.toLowerCase()),
  );
  const group = own.length
    ? own
    : rules.filter((r) => list(r.userAgent).includes("*"));
  const blocked = group.some((r) =>
    list(r.disallow).some((d) => d === "/" || d === "/*"),
  );
  const allowed = group.some((r) => list(r.allow).some((a) => a === "/"));
  return allowed || !blocked;
}
