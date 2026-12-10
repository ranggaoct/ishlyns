import type { MetadataRoute } from "next";
import { getInventory } from "@/lib/db/queries/inventory";
import { buildSitemapEntries } from "@/lib/sitemap-entries";
import { siteUrl } from "@/lib/site";

/** One sitemap for both languages, with hreflang alternates on every URL. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = buildSitemapEntries(await getInventory());
  return entries.map((e) => ({
    url: `${siteUrl}${e.path}`,
    lastModified: e.lastModified,
    alternates: {
      languages: Object.fromEntries(
        Object.entries(e.alternates).map(([l, p]) => [l, `${siteUrl}${p}`]),
      ),
    },
  }));
}
