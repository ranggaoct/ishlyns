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

/** All live slugs for a locale (generateStaticParams). */
export async function listArticleSlugs(locale: AppLocale): Promise<string[]> {
  "use cache";
  cacheTag(tags.articles);
  cacheLife("minutes");
  const rows = await db
    .select({ slugId: a.slugId, slugEn: a.slugEn })
    .from(a)
    .where(and(isLive(a.status, a.publishedAt, new Date()), inLocale(locale)));
  return rows.map((r) => (locale === "en" ? r.slugEn! : r.slugId));
}

/**
 * Finds a live article by its slug in either language and returns the slug
 * to use for `locale`, so /id/guides/<english-slug> can redirect correctly.
 */
export async function resolveArticleSlug(
  locale: AppLocale,
  slug: string,
): Promise<string | null> {
  "use cache";
  cacheTag(tags.articles);
  cacheLife("minutes");
  const [row] = await db
    .select()
    .from(a)
    .where(
      and(
        sql`(${a.slugId} = ${slug} OR ${a.slugEn} = ${slug})`,
        isLive(a.status, a.publishedAt, new Date()),
        inLocale(locale),
      ),
    )
    .limit(1);
  return row ? localize(row, locale).slug : null;
}

/** Live article counts per category for a locale. */
export async function countArticlesByCategory(
  locale: AppLocale,
): Promise<Record<string, number>> {
  "use cache";
  cacheTag(tags.articles);
  cacheLife("minutes");
  const rows = await db
    .select({ categoryId: a.categoryId, n: sql<number>`count(*)::int` })
    .from(a)
    .where(and(isLive(a.status, a.publishedAt, new Date()), inLocale(locale)))
    .groupBy(a.categoryId);
  return Object.fromEntries(rows.map((r) => [r.categoryId ?? "none", r.n]));
}

const escapeLike = (q: string) => q.replace(/[\\%_]/g, (m) => `\\${m}`);

export async function searchArticles(
  locale: AppLocale,
  query: string,
  limit = 20,
): Promise<ArticleSummary[]> {
  "use cache";
  cacheTag(tags.articles);
  cacheLife("minutes");
  const like = `%${escapeLike(query)}%`;
  const title = locale === "en" ? a.titleEn : a.titleId;
  const dek = locale === "en" ? a.dekEn : a.dekId;
  const body = locale === "en" ? a.bodyHtmlEn : a.bodyHtmlId;
  const rows = await db
    .select()
    .from(a)
    .where(
      and(
        isLive(a.status, a.publishedAt, new Date()),
        inLocale(locale),
        sql`(${title} ILIKE ${like} OR ${dek} ILIKE ${like} OR ${body} ILIKE ${like} OR ${query} = ANY(${a.tags}))`,
      ),
    )
    .orderBy(desc(sql`(${title} ILIKE ${like})`), desc(a.publishedAt))
    .limit(limit);
  return rows.map((r) => summary(localize(r, locale)));
}

/** Tiptap JSON for one locale: the source of truth for rendering. */
export async function getArticleBody(id: string, locale: AppLocale) {
  "use cache";
  cacheTag(tags.articles, tags.article(id));
  cacheLife("minutes");
  const [row] = await db
    .select({ id: a.bodyJsonId, en: a.bodyJsonEn })
    .from(a)
    .where(eq(a.id, id))
    .limit(1);
  return (locale === "en" ? row?.en : row?.id) ?? null;
}
