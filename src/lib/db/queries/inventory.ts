import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { AppLocale } from "@/i18n/routing";
import { htmlToText } from "@/lib/text";
import { db, schema } from "../client";
import type { I18nText } from "../schema";
import { tags } from "../tags";

/**
 * Everything public on the site, with the text of each page, in one pass.
 * The sitemap, the navigation check and the content checks all read this,
 * so they always agree on what "published" means.
 */
export type Inventory = {
  articles: {
    id: string;
    slug: Partial<Record<AppLocale, string>>;
    title: Partial<Record<AppLocale, string>>;
    words: Partial<Record<AppLocale, number>>;
    text: Partial<Record<AppLocale, string>>;
    categoryId: string | null;
    updatedAt: Date;
  }[];
  products: {
    id: string;
    slug: string;
    name: string;
    text: Record<AppLocale, string>;
    updatedAt: Date;
  }[];
  pages: {
    key: string;
    published: boolean;
    title: Partial<Record<AppLocale, string>>;
    text: Partial<Record<AppLocale, string>>;
    updatedAt: Date;
  }[];
  categories: {
    id: string;
    slug: string;
    name: string;
    articles: Record<AppLocale, number>;
  }[];
};

const live = (status: string, publishedAt: Date | null, now: Date) =>
  (status === "published" || status === "scheduled") &&
  publishedAt !== null &&
  publishedAt <= now;

const pick = (t: I18nText | null | undefined, l: AppLocale) =>
  (l === "en" ? t?.en || t?.id : t?.id) ?? "";

export async function loadInventory(now = new Date()): Promise<Inventory> {
  const [articleRows, productRows, pageRows, categoryRows] = await Promise.all([
    db.select().from(schema.articles),
    db.select().from(schema.products),
    db.select().from(schema.pages),
    db.select().from(schema.categories),
  ]);

  const articles: Inventory["articles"] = articleRows
    .filter((r) => live(r.status, r.publishedAt, now) && r.bodyHtmlId)
    .map((r) => {
      const hasEn = Boolean(r.slugEn && r.titleEn && r.bodyHtmlEn);
      return {
        id: r.id,
        slug: { id: r.slugId, ...(hasEn ? { en: r.slugEn! } : {}) },
        title: { id: r.titleId, ...(hasEn ? { en: r.titleEn! } : {}) },
        words: { id: r.wordCountId, ...(hasEn ? { en: r.wordCountEn } : {}) },
        text: {
          id: `${r.titleId} ${r.dekId ?? ""} ${htmlToText(r.bodyHtmlId)}`,
          ...(hasEn
            ? {
                en: `${r.titleEn} ${r.dekEn ?? ""} ${htmlToText(r.bodyHtmlEn)}`,
              }
            : {}),
        },
        categoryId: r.categoryId,
        updatedAt: r.updatedAt,
      };
    });

  const products: Inventory["products"] = productRows
    .filter((r) => live(r.status, r.publishedAt, now))
    .map((r) => {
      const text = (l: AppLocale) =>
        [
          l === "en" ? (r.nameEn ?? r.nameId) : r.nameId,
          l === "en" ? (r.descEn ?? r.descId) : r.descId,
          ...(r.includedItems ?? []).map((i) => pick(i, l)),
          ...r.features.flatMap((f) => [pick(f.title, l), pick(f.body, l)]),
          ...r.faq.flatMap((f) => [pick(f.q, l), pick(f.a, l)]),
          ...(r.testimonials ?? []).map((t) => pick(t.quote, l)),
          ...(r.tiers ?? []).flatMap((t) => [
            pick(t.name, l),
            ...t.features.map((f) => pick(f, l)),
          ]),
        ]
          .filter(Boolean)
          .join(" ");
      return {
        id: r.id,
        slug: r.slug,
        name: r.nameId,
        text: { id: text("id"), en: text("en") },
        updatedAt: r.updatedAt,
      };
    });

  const pages: Inventory["pages"] = pageRows.map((r) => {
    const hasId = Boolean(r.titleId && r.bodyHtmlId);
    const hasEn = Boolean(r.titleEn && r.bodyHtmlEn);
    return {
      key: r.key,
      published: r.status === "published",
      title: {
        ...(hasId ? { id: r.titleId } : {}),
        ...(hasEn ? { en: r.titleEn! } : {}),
      },
      text: {
        ...(hasId ? { id: htmlToText(r.bodyHtmlId) } : {}),
        ...(hasEn ? { en: htmlToText(r.bodyHtmlEn) } : {}),
      },
      updatedAt: r.updatedAt,
    };
  });

  const categories: Inventory["categories"] = categoryRows.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.nameId,
    articles: {
      id: articles.filter((a) => a.categoryId === c.id && a.slug.id).length,
      en: articles.filter((a) => a.categoryId === c.id && a.slug.en).length,
    },
  }));

  return { articles, products, pages, categories };
}

/** Cached copy for the sitemap. Any content write refreshes it. */
export async function getInventory(): Promise<Inventory> {
  "use cache";
  cacheTag(tags.articles, tags.products, tags.pages, tags.categories);
  cacheLife("minutes");
  return loadInventory();
}
