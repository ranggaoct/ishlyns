import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema } from "../client";
import { tags } from "../tags";
import type { SiteSettings } from "../schema";

export async function getSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag(tags.settings);
  cacheLife("max");
  const [row] = await db.select().from(schema.siteSettings).limit(1);
  if (row) return row;
  // First run before seeding: create the singleton with defaults.
  const [created] = await db
    .insert(schema.siteSettings)
    .values({ id: 1 })
    .onConflictDoNothing()
    .returning();
  return created ?? (await db.select().from(schema.siteSettings).limit(1))[0];
}
