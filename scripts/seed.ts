/**
 * Idempotent seed: inserts content only where it is missing, so it is safe
 * to run more than once and never overwrites the owner's edits.
 *   pnpm db:seed    everything, including example articles and products
 *   pnpm db:setup   production essentials only: settings, categories,
 *                   legal page drafts and the default ad slots
 */
import { config } from "dotenv";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { buildDoc, countWords, renderDoc } from "../src/lib/content/doc";
import * as schema from "../src/lib/db/schema";
import {
  seedAdSlots,
  seedArticles,
  seedCategories,
  seedPages,
  seedProducts,
} from "./seed-data";

config({ path: [".env.local", ".env"], quiet: true });

const essentialsOnly = process.argv.includes("--essentials");

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const pool = new Pool({ connectionString: url });
  const db = drizzle(pool, { schema, casing: "snake_case" });
  const s = schema;

  await db.insert(s.siteSettings).values({ id: 1 }).onConflictDoNothing();

  await db
    .insert(s.categories)
    .values([...seedCategories])
    .onConflictDoNothing();
  const cats = await db.select().from(s.categories);
  const catId = (slug: string) => cats.find((c) => c.slug === slug)?.id ?? null;

  // Example content: skipped by db:setup.
  if (!essentialsOnly) {
    await db
      .insert(s.products)
      .values(
        seedProducts.map(({ key: _key, daysAgo: d, ...p }) => ({
          ...p,
          languages: ["id", "en"] as ("id" | "en")[],
          publishedAt: p.status === "published" ? daysAgo(d) : null,
        })),
      )
      .onConflictDoNothing();
    const prods = await db
      .select({ id: s.products.id, slug: s.products.slug })
      .from(s.products)
      .where(
        inArray(
          s.products.slug,
          seedProducts.map((p) => p.slug),
        ),
      );
    const productIdByKey = Object.fromEntries(
      seedProducts.map((p) => [
        p.key,
        prods.find((r) => r.slug === p.slug)?.id,
      ]),
    );

    for (const a of seedArticles) {
      const exists = await db
        .select({ id: s.articles.id })
        .from(s.articles)
        .where(eq(s.articles.slugId, a.slugId));
      if (exists.length) continue;
      const docId = buildDoc(a.id);
      const docEn = buildDoc(a.en);
      await db.insert(s.articles).values({
        slugId: a.slugId,
        slugEn: a.slugEn,
        titleId: a.titleId,
        titleEn: a.titleEn,
        dekId: a.dekId,
        dekEn: a.dekEn,
        bodyJsonId: docId,
        bodyJsonEn: docEn,
        bodyHtmlId: renderDoc(docId).html,
        bodyHtmlEn: renderDoc(docEn).html,
        wordCountId: countWords(docId),
        wordCountEn: countWords(docEn),
        categoryId: catId(a.category),
        tags: a.tags,
        status: "published",
        publishedAt: daysAgo(a.daysAgo),
        relatedProductIds: a.related
          .map((k) => productIdByKey[k])
          .filter((id): id is string => Boolean(id)),
      });
    }
  }

  for (const p of seedPages) {
    const [bodyId, bodyEn] = p.body.map(buildDoc);
    await db
      .insert(s.pages)
      .values({
        key: p.key,
        titleId: p.titleId,
        titleEn: p.titleEn,
        bodyJsonId: bodyId,
        bodyJsonEn: bodyEn,
        bodyHtmlId: renderDoc(bodyId).html,
        bodyHtmlEn: renderDoc(bodyEn).html,
        status: "draft",
      })
      .onConflictDoNothing();
  }

  await db
    .insert(s.adSlots)
    .values(seedAdSlots.map((slot) => ({ ...slot, enabled: true })))
    .onConflictDoNothing();

  const counts = await Promise.all(
    (["categories", "articles", "products", "pages", "adSlots"] as const).map(
      async (t) => [t, await db.$count(s[t])] as const,
    ),
  );
  console.table(Object.fromEntries(counts));
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
