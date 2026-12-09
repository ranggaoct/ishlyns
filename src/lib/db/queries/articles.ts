import "server-only";
import { and, arrayOverlaps, desc, eq, isNotNull, ne, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import type { AppLocale } from "@/i18n/routing";
import { db, schema } from "../client";
import { tags } from "../tags";
import { isLive } from "./live";

const a = schema.articles;

/** Article fields resolved to one locale. */
export type LocalizedArticle = {
  id: string;
  slug: string;
  /** Slug in the other language, for the "Also in …" link and hreflang. */
  altSlug: string | null;
  title: string;
  dek: string | null;
  bodyHtml: string;
  wordCount: number;
  categoryId: string | null;
  tags: string[];
  author: string;
  coverUrl: string | null;
  coverAlt: string | null;
  publishedAt: Date;
  updatedAt: Date;
  seoTitle: string | null;
  seoDesc: string | null;
  relatedProductIds: string[];
  adsEnabled: boolean;
};

export type ArticleSummary = Pick<
  LocalizedArticle,
  | "id"
  | "slug"
  | "title"
  | "dek"
  | "categoryId"
  | "coverUrl"
  | "coverAlt"
  | "publishedAt"
  | "wordCount"
>;

/** An article is available in a locale when its title, slug and body exist. */
function inLocale(locale: AppLocale) {
  return locale === "id"
    ? and(isNotNull(a.bodyHtmlId))
    : and(isNotNull(a.slugEn), isNotNull(a.titleEn), isNotNull(a.bodyHtmlEn));
}

function localize(
  row: typeof a.$inferSelect,
  locale: AppLocale,
): LocalizedArticle {
  const en = locale === "en";
  return {
    id: row.id,
    slug: (en ? row.slugEn : row.slugId) ?? row.slugId,
    altSlug: en
      ? row.slugId
      : row.bodyHtmlEn && row.titleEn
        ? row.slugEn
        : null,
    title: (en ? row.titleEn : row.titleId) ?? row.titleId,
    dek: en ? row.dekEn : row.dekId,
    bodyHtml: (en ? row.bodyHtmlEn : row.bodyHtmlId) ?? "",
    wordCount: en ? row.wordCountEn : row.wordCountId,
    categoryId: row.categoryId,
    tags: row.tags,
    author: row.author,
    coverUrl: row.coverBlobUrl,
    coverAlt: en ? row.coverAltEn : row.coverAltId,
    publishedAt: row.publishedAt!,
    updatedAt: row.updatedAt,
    seoTitle: en ? row.seoTitleEn : row.seoTitleId,
    seoDesc: en ? row.seoDescEn : row.seoDescId,
    relatedProductIds: row.relatedProductIds,
    adsEnabled: row.adsEnabled,
  };
}

const summary = ({
  id,
  slug,
  title,
  dek,
  categoryId,
  coverUrl,
  coverAlt,
  publishedAt,
  wordCount,
}: LocalizedArticle): ArticleSummary => ({
  id,
  slug,
  title,
  dek,
  categoryId,
  coverUrl,
  coverAlt,
  publishedAt,
  wordCount,
});

export async function listArticles(
  locale: AppLocale,
  opts: { categoryId?: string; page?: number; pageSize?: number } = {},
): Promise<{ items: ArticleSummary[]; total: number }> {
  "use cache";
  cacheTag(tags.articles);
  cacheLife("minutes");
  const { categoryId, page = 1, pageSize = 12 } = opts;
  const where = and(
    isLive(a.status, a.publishedAt, new Date()),
    inLocale(locale),
    categoryId ? eq(a.categoryId, categoryId) : undefined,
  );
  const [rows, total] = await Promise.all([
    db
      .select()
      .from(a)
      .where(where)
      .orderBy(desc(a.publishedAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.$count(a, where),
  ]);
  return { items: rows.map((r) => summary(localize(r, locale))), total };
}

export async function getArticleBySlug(
  locale: AppLocale,
  slug: string,
): Promise<LocalizedArticle | null> {
  "use cache";
  cacheTag(tags.articles);
  cacheLife("minutes");
  const slugCol = locale === "en" ? a.slugEn : a.slugId;
  const [row] = await db
    .select()
    .from(a)
    .where(
      and(
        eq(slugCol, slug),
        isLive(a.status, a.publishedAt, new Date()),
        inLocale(locale),
      ),
    )
    .limit(1);
  if (!row) return null;
  cacheTag(tags.article(row.id));
  return localize(row, locale);
}

/** Up to `limit` live articles sharing at least one tag, most overlap first. */
export async function getRelatedArticles(
  locale: AppLocale,
  article: Pick<LocalizedArticle, "id" | "tags">,
  limit = 3,
): Promise<ArticleSummary[]> {
  "use cache";
  cacheTag(tags.articles);
  cacheLife("minutes");
  if (!article.tags.length) return [];
  const rows = await db
    .select()
    .from(a)
    .where(
      and(
        ne(a.id, article.id),
        arrayOverlaps(a.tags, article.tags),
        isLive(a.status, a.publishedAt, new Date()),
        inLocale(locale),
      ),
    )
    .orderBy(
      desc(
        sql`cardinality(array(select unnest(${a.tags}) intersect select unnest(${sql.param(article.tags)}::text[])))`,
      ),
      desc(a.publishedAt),
    )
    .limit(limit);
  return rows.map((r) => summary(localize(r, locale)));
}
