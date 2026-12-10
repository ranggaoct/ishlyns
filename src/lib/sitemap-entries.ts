import type { AppLocale } from "@/i18n/routing";
import type { Inventory } from "@/lib/db/queries/inventory";

const LOCALES: AppLocale[] = ["id", "en"];

/** One indexable URL, with the paths of its language versions. */
export type SitemapEntry = {
  /** Path with the locale prefix, e.g. /en/guides/my-post */
  path: string;
  lastModified?: Date;
  /** hreflang → path, including x-default when the ID version exists. */
  alternates: Record<string, string>;
};

/**
 * Builds the sitemap from the site inventory: the homepage, the guide and
 * product listings, every category with articles, every live article and
 * product, and every published brand/legal page, per language.
 */
export function buildSitemapEntries(inv: Inventory): SitemapEntry[] {
  const out: SitemapEntry[] = [];
  const add = (
    paths: Partial<Record<AppLocale, string>>,
    lastModified?: Date,
  ) => {
    const alternates: Record<string, string> = {};
    for (const l of LOCALES) {
      const p = paths[l];
      if (p !== undefined) alternates[l] = `/${l}${p}`;
    }
    if (paths.id !== undefined) alternates["x-default"] = `/id${paths.id}`;
    for (const l of LOCALES) {
      const p = paths[l];
      if (p !== undefined)
        out.push({ path: `/${l}${p}`, lastModified, alternates });
    }
  };

  const latest = (dates: Date[]) =>
    dates.length
      ? new Date(Math.max(...dates.map((d) => d.getTime())))
      : undefined;

  add({ id: "", en: "" }, latest(inv.articles.map((a) => a.updatedAt)));
  add(
    { id: "/guides", en: "/guides" },
    latest(inv.articles.map((a) => a.updatedAt)),
  );
  add(
    { id: "/products", en: "/products" },
    latest(inv.products.map((p) => p.updatedAt)),
  );

  for (const c of inv.categories) {
    add({
      ...(c.articles.id ? { id: `/category/${c.slug}` } : {}),
      ...(c.articles.en ? { en: `/category/${c.slug}` } : {}),
    });
  }
  for (const a of inv.articles) {
    add(
      {
        ...(a.slug.id ? { id: `/guides/${a.slug.id}` } : {}),
        ...(a.slug.en ? { en: `/guides/${a.slug.en}` } : {}),
      },
      a.updatedAt,
    );
  }
  for (const p of inv.products) {
    add({ id: `/products/${p.slug}`, en: `/products/${p.slug}` }, p.updatedAt);
  }
  for (const pg of inv.pages) {
    if (!pg.published) continue;
    add(
      {
        ...(pg.text.id !== undefined ? { id: `/${pg.key}` } : {}),
        ...(pg.text.en !== undefined ? { en: `/${pg.key}` } : {}),
      },
      pg.updatedAt,
    );
  }
  return out;
}
