import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import type { AppLocale } from "@/i18n/routing";
import { db, schema } from "../client";
import type { AdSlot, Category } from "../schema";
import { tags } from "../tags";

export async function listCategories(): Promise<Category[]> {
  "use cache";
  cacheTag(tags.categories);
  cacheLife("max");
  return db
    .select()
    .from(schema.categories)
    .orderBy(asc(schema.categories.slug));
}

export async function getCategoryBySlug(
  slug: string,
): Promise<Category | null> {
  const all = await listCategories();
  return all.find((c) => c.slug === slug) ?? null;
}

export function categoryName(
  c: Pick<Category, "nameId" | "nameEn">,
  locale: AppLocale,
) {
  return (locale === "en" ? c.nameEn : null) ?? c.nameId;
}

/** A published brand/legal page in one locale, or null. */
export async function getPage(key: string, locale: AppLocale) {
  "use cache";
  cacheTag(tags.pages, tags.page(key));
  cacheLife("max");
  const [row] = await db
    .select()
    .from(schema.pages)
    .where(and(eq(schema.pages.key, key), eq(schema.pages.status, "published")))
    .limit(1);
  if (!row) return null;
  const en = locale === "en";
  const body = en ? row.bodyJsonEn : row.bodyJsonId;
  const title = en ? row.titleEn : row.titleId;
  if (!body || !title) return null;
  return { key: row.key, title, body, updatedAt: row.updatedAt };
}

export async function getAdSlots(
  pageType: AdSlot["pageType"],
): Promise<AdSlot[]> {
  "use cache";
  cacheTag(tags.adSlots);
  cacheLife("max");
  return db
    .select()
    .from(schema.adSlots)
    .where(eq(schema.adSlots.pageType, pageType));
}
