import "server-only";
import { and, arrayContains, desc, eq, gt, inArray, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import type { AppLocale } from "@/i18n/routing";
import { db, schema } from "../client";
import type { Product } from "../schema";
import { tags } from "../tags";
import { isLive } from "./live";

const p = schema.products;

export type ProductFilters = {
  type?: Product["type"];
  pricing?: "free" | "paid";
  language?: AppLocale;
};

export async function listProducts(
  filters: ProductFilters = {},
): Promise<Product[]> {
  "use cache";
  cacheTag(tags.products);
  cacheLife("minutes");
  return db
    .select()
    .from(p)
    .where(
      and(
        isLive(p.status, p.publishedAt, new Date()),
        filters.type ? eq(p.type, filters.type) : undefined,
        filters.pricing === "free" ? eq(p.price, 0) : undefined,
        filters.pricing === "paid" ? gt(p.price, 0) : undefined,
        filters.language
          ? arrayContains(p.languages, [filters.language])
          : undefined,
      ),
    )
    .orderBy(desc(p.publishedAt));
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  "use cache";
  cacheTag(tags.products);
  cacheLife("minutes");
  const [row] = await db
    .select()
    .from(p)
    .where(and(eq(p.slug, slug), isLive(p.status, p.publishedAt, new Date())))
    .limit(1);
  if (row) cacheTag(tags.product(row.id));
  return row ?? null;
}

export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  "use cache";
  cacheTag(tags.products);
  cacheLife("minutes");
  if (!ids.length) return [];
  const rows = await db
    .select()
    .from(p)
    .where(
      and(inArray(p.id, ids), isLive(p.status, p.publishedAt, new Date())),
    );
  // Keep the author's order.
  return ids.flatMap((id) => rows.find((r) => r.id === id) ?? []);
}

/** Checkout target for /api/go; not cached so edits apply immediately. */
export async function getCheckoutTarget(id: string) {
  const [row] = await db
    .select({
      id: p.id,
      checkoutUrl: p.checkoutUrl,
      tiers: p.tiers,
      status: p.status,
      publishedAt: p.publishedAt,
    })
    .from(p)
    .where(eq(p.id, id))
    .limit(1);
  return row ?? null;
}

export function productName(
  product: Pick<Product, "nameId" | "nameEn">,
  locale: AppLocale,
) {
  return (locale === "en" ? product.nameEn : null) ?? product.nameId;
}

export async function listProductSlugs(): Promise<string[]> {
  const rows = await listProducts();
  return rows.map((r) => r.slug);
}

export async function searchProducts(
  locale: AppLocale,
  query: string,
  limit = 12,
): Promise<Product[]> {
  "use cache";
  cacheTag(tags.products);
  cacheLife("minutes");
  const like = `%${query.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
  const name =
    locale === "en"
      ? sql`coalesce(${p.nameEn}, ${p.nameId})`
      : sql`${p.nameId}`;
  const desc_ =
    locale === "en"
      ? sql`coalesce(${p.descEn}, ${p.descId})`
      : sql`${p.descId}`;
  return db
    .select()
    .from(p)
    .where(
      and(
        isLive(p.status, p.publishedAt, new Date()),
        sql`(${name} ILIKE ${like} OR ${desc_} ILIKE ${like})`,
      ),
    )
    .orderBy(desc(sql`(${name} ILIKE ${like})`), desc(p.publishedAt))
    .limit(limit);
}
