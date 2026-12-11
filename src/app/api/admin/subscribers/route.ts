import { desc } from "drizzle-orm";
import { assertAdmin } from "@/lib/auth/guard";
import { toCsv } from "@/lib/dashboard/summary";
import { db, schema } from "@/lib/db/client";

/** Every newsletter subscriber as CSV, newest first (admin only). */
export async function GET() {
  try {
    await assertAdmin();
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }
  const rows = await db
    .select()
    .from(schema.subscribers)
    .orderBy(desc(schema.subscribers.createdAt));
  const csv = toCsv(
    ["email", "language", "consent", "subscribed_at"],
    rows.map((s) => [
      s.email,
      s.locale,
      s.consent ? "yes" : "no",
      s.createdAt.toISOString(),
    ]),
  );
  const day = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="rangkai-subscribers-${day}.csv"`,
      "cache-control": "no-store",
    },
  });
}
