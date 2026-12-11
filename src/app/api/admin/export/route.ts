import { assertAdmin } from "@/lib/auth/guard";
import { toCsv } from "@/lib/dashboard/summary";
import {
  dailyRows,
  periodBounds,
  RANGES,
  type RangeDays,
} from "@/lib/db/queries/dashboard";

/** Daily dashboard numbers for the chosen range as CSV (admin only). */
export async function GET(request: Request) {
  try {
    await assertAdmin();
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }
  const r = Number(new URL(request.url).searchParams.get("range"));
  const range = (
    (RANGES as readonly number[]).includes(r) ? r : 30
  ) as RangeDays;
  const { today, start } = periodBounds(range);
  const rows = await dailyRows(start, today);
  const csv = toCsv(
    [
      "date",
      "visitors",
      "page_views",
      "avg_engaged_seconds",
      "product_clicks",
      "newsletter_signups",
      "article_readers",
      "readers_to_product",
    ],
    rows.map((d) => [
      d.day,
      d.visitors,
      d.pageViews,
      d.pageViews ? Math.round(d.engagedMs / d.pageViews / 1000) : 0,
      d.productClicks,
      d.signups,
      d.readers,
      d.readersToProduct,
    ]),
  );
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="rangkai-${start}-to-${today}.csv"`,
      "cache-control": "no-store",
    },
  });
}
