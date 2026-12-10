import "server-only";
import { lt, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db/client";
import { anonymousHash, clientIp } from "@/lib/hash";

/**
 * Fixed-window limiter backed by Postgres. The key is a daily-salted hash of
 * the client IP; rows older than an hour are pruned opportunistically.
 */
export async function rateLimit(
  bucket: string,
  headers: Headers,
  { limit, windowSeconds }: { limit: number; windowSeconds: number },
): Promise<{ ok: boolean; remaining: number }> {
  const keyHash = anonymousHash("rl", bucket, clientIp(headers));
  const windowMs = windowSeconds * 1000;
  const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs);
  const t = schema.rateLimits;

  const [row] = await db
    .insert(t)
    .values({ bucket, keyHash, windowStart, count: 1 })
    .onConflictDoUpdate({
      target: [t.bucket, t.keyHash, t.windowStart],
      set: { count: sql`${t.count} + 1` },
    })
    .returning({ count: t.count });

  if (Math.random() < 0.05) {
    await db
      .delete(t)
      .where(lt(t.windowStart, new Date(Date.now() - 3_600_000)));
  }
  return { ok: row.count <= limit, remaining: Math.max(0, limit - row.count) };
}
