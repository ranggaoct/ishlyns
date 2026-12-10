import "server-only";
import { and, asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "../client";
import type { AdSlot } from "../schema";

/**
 * Admin reads. Never cached: the admin always sees the current rows.
 * Callers must have checked the session (requireAdmin) first.
 */

const { articles, products, pages, categories, events } = schema;

function like(q: string) {
  return `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

export async function adminListArticles(opts: {
  q?: string;
  status?: "draft" | "published" | "scheduled";
}) {
  const where: SQL[] = [];
  if (opts.status) where.push(eq(articles.status, opts.status));
  if (opts.q) {
    const p = like(opts.q);
    where.push(
      or(
        ilike(articles.titleId, p),
        ilike(articles.titleEn, p),
        ilike(articles.slugId, p),
      )!,
    );
  }
  return db
    .select({
      id: articles.id,
      titleId: articles.titleId,
      titleEn: articles.titleEn,
      slugId: articles.slugId,
      slugEn: articles.slugEn,
      status: articles.status,
      publishedAt: articles.publishedAt,
      updatedAt: articles.updatedAt,
      wordCountId: articles.wordCountId,
      wordCountEn: articles.wordCountEn,
      hasEn: sql<boolean>`${articles.bodyHtmlEn} is not null and ${articles.titleEn} is not null`,
      categoryName: categories.nameEn,
      categoryNameId: categories.nameId,
    })
    .from(articles)
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(articles.updatedAt));
}

export async function adminGetArticle(id: string) {
  const [row] = await db.select().from(articles).where(eq(articles.id, id));
  return row ?? null;
}

export async function adminListCategories() {
  return db.select().from(categories).orderBy(asc(categories.slug));
}

/** Minimal product list for pickers. */
export async function adminProductOptions() {
  return db
    .select({
      id: products.id,
      nameId: products.nameId,
      type: products.type,
      status: products.status,
    })
    .from(products)
    .orderBy(asc(products.nameId));
}

export type AdminProductRow = Awaited<
  ReturnType<typeof adminListProducts>
>[number];

export async function adminListProducts(opts: {
  q?: string;
  type?: (typeof schema.productType.enumValues)[number];
}) {
  const where: SQL[] = [];
  if (opts.type) where.push(eq(products.type, opts.type));
  if (opts.q) {
    const p = like(opts.q);
    where.push(
      or(
        ilike(products.nameId, p),
        ilike(products.nameEn, p),
        ilike(products.slug, p),
      )!,
    );
  }
  const clicks = db
    .select({
      productId: events.productId,
      n: sql<number>`count(*)::int`.as("n"),
    })
    .from(events)
    .where(eq(events.type, "product_click"))
    .groupBy(events.productId)
    .as("clicks");

  return db
    .select({
      product: products,
      clicks: sql<number>`coalesce(${clicks.n}, 0)`,
    })
    .from(products)
    .leftJoin(clicks, eq(clicks.productId, products.id))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(products.updatedAt));
}

export async function adminListPages() {
  return db.select().from(pages).orderBy(asc(pages.key));
}

export async function adminGetPage(key: string) {
  const [row] = await db.select().from(pages).where(eq(pages.key, key));
  return row ?? null;
}

export async function adminGetSettings() {
  const [row] = await db.select().from(schema.siteSettings).limit(1);
  return row ?? null;
}

export async function adminListAdSlots(pageType: AdSlot["pageType"]) {
  return db
    .select()
    .from(schema.adSlots)
    .where(eq(schema.adSlots.pageType, pageType))
    .orderBy(asc(schema.adSlots.label));
}
