import { and, inArray, isNotNull, lte, type SQL } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

/**
 * "Live" means published, or scheduled with a publish time that has passed.
 * Callers run inside a short cacheLife so scheduled items appear on time.
 */
export function isLive(
  status: AnyPgColumn,
  publishedAt: AnyPgColumn,
  now: Date,
): SQL {
  return and(
    inArray(status, ["published", "scheduled"]),
    isNotNull(publishedAt),
    lte(publishedAt, now),
  )!;
}
