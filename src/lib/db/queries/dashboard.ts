import "server-only";
import { desc, gte, sql } from "drizzle-orm";
import { db, schema } from "../client";

/**
 * Dashboard aggregates from our own events table. Days are counted in
 * Jakarta time. A "visitor" is one anonymous visitor hash on one day (the
 * hash's salt rotates daily, so the same person on two days counts twice).
 */

export const RANGES = [7, 30, 90] as const;
export type RangeDays = (typeof RANGES)[number];
export const TZ = "Asia/Jakarta";

const ARTICLE_PATH = "^/(id|en)/guides/[^/]+$";
const PRODUCT_PATH = "^/(id|en)/products/[^/]+$";

export type DayRow = {
  day: string; // YYYY-MM-DD
  pageViews: number;
  visitors: number;
  productClicks: number;
  signups: number;
  engagedMs: number;
  readers: number;
  readersToProduct: number;
  productViewers: number;
  buyers: number;
};

/** Today's date in Jakarta, YYYY-MM-DD. */
export function todayInTz(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now);
}

export function addDays(day: string, n: number) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** First day of the current and previous periods for a range. */
export function periodBounds(range: RangeDays, now = new Date()) {
  const today = todayInTz(now);
  const start = addDays(today, -(range - 1));
  const prevStart = addDays(start, -range);
  return { today, start, prevStart };
}

const n = (v: unknown) => Number(v ?? 0);

/** One row per day from `fromDay` to `toDay` inclusive, zero-filled. */
export async function dailyRows(
  fromDay: string,
  toDay: string,
): Promise<DayRow[]> {
  const res = await db.execute(sql`
    with e as (
      select *, (created_at at time zone ${TZ})::date as day
      from events
      where created_at >= (${fromDay}::date::timestamp at time zone ${TZ})
    ),
    totals as (
      select day,
        count(*) filter (where type = 'page_view') as page_views,
        count(distinct visitor_hash) filter (where type = 'page_view') as visitors,
        count(*) filter (where type = 'product_click') as product_clicks,
        count(*) filter (where type = 'newsletter_signup') as signups,
        coalesce(sum(engaged_ms) filter (where type = 'engagement'), 0) as engaged_ms
      from e group by day
    ),
    v as (
      select day, visitor_hash,
        min(created_at) filter (where type = 'page_view' and path ~ ${ARTICLE_PATH}) as first_article,
        min(created_at) filter (where type = 'page_view' and path ~ ${PRODUCT_PATH}) as first_product,
        max(created_at) filter (where (type = 'page_view' and path ~ ${PRODUCT_PATH}) or type = 'product_click') as last_product,
        max(created_at) filter (where type = 'product_click') as last_click
      from e where visitor_hash is not null group by day, visitor_hash
    ),
    funnel as (
      select day,
        count(*) filter (where first_article is not null) as readers,
        count(*) filter (where first_article is not null and last_product > first_article) as readers_to_product,
        count(*) filter (where first_article is not null and first_product > first_article) as product_viewers,
        count(*) filter (where first_article is not null and first_product > first_article and last_click > first_product) as buyers
      from v group by day
    )
    select to_char(d.day, 'YYYY-MM-DD') as day,
      coalesce(t.page_views, 0) as page_views, coalesce(t.visitors, 0) as visitors,
      coalesce(t.product_clicks, 0) as product_clicks, coalesce(t.signups, 0) as signups,
      coalesce(t.engaged_ms, 0) as engaged_ms,
      coalesce(f.readers, 0) as readers, coalesce(f.readers_to_product, 0) as readers_to_product,
      coalesce(f.product_viewers, 0) as product_viewers, coalesce(f.buyers, 0) as buyers
    from generate_series(${fromDay}::date, ${toDay}::date, interval '1 day') as d(day)
    left join totals t on t.day = d.day
    left join funnel f on f.day = d.day
    order by d.day
  `);
  return res.rows.map((r) => ({
    day: String(r.day),
    pageViews: n(r.page_views),
    visitors: n(r.visitors),
    productClicks: n(r.product_clicks),
    signups: n(r.signups),
    engagedMs: n(r.engaged_ms),
    readers: n(r.readers),
    readersToProduct: n(r.readers_to_product),
    productViewers: n(r.product_viewers),
    buyers: n(r.buyers),
  }));
}

export type Breakdown = Record<string, number>;

/**
 * Traffic sources and devices per visitor-day (from each visitor's first
 * page view that day), and languages per page view.
 */
export async function audienceBreakdown(fromDay: string) {
  const res = await db.execute(sql`
    with e as (
      select *, (created_at at time zone ${TZ})::date as day from events
      where type = 'page_view'
        and created_at >= (${fromDay}::date::timestamp at time zone ${TZ})
    ),
    firsts as (
      select distinct on (day, coalesce(visitor_hash, id::text)) referrer_source, device
      from e order by day, coalesce(visitor_hash, id::text), created_at
    )
    select 'source' as kind, referrer_source::text as key, count(*) as n from firsts group by 2
    union all
    select 'device', device::text, count(*) from firsts group by 2
    union all
    select 'locale', coalesce(locale::text, 'unknown'), count(*) from e group by 2
  `);
  const out = {
    source: {} as Breakdown,
    device: {} as Breakdown,
    locale: {} as Breakdown,
  };
  for (const r of res.rows)
    out[r.kind as keyof typeof out][String(r.key)] = n(r.n);
  return out;
}

export type PathDay = { path: string; day: string; views: number };

/** Article and product page views per path per day since `fromDay`. */
export async function contentViews(fromDay: string): Promise<PathDay[]> {
  const res = await db.execute(sql`
    select path, to_char((created_at at time zone ${TZ})::date, 'YYYY-MM-DD') as day, count(*) as views
    from events
    where type = 'page_view'
      and (path ~ ${ARTICLE_PATH} or path ~ ${PRODUCT_PATH})
      and created_at >= (${fromDay}::date::timestamp at time zone ${TZ})
    group by 1, 2
  `);
  return res.rows.map((r) => ({
    path: String(r.path),
    day: String(r.day),
    views: n(r.views),
  }));
}

/** Buy clicks per product per day since `fromDay`. */
export async function productClicksByDay(fromDay: string) {
  const res = await db.execute(sql`
    select product_id, to_char((created_at at time zone ${TZ})::date, 'YYYY-MM-DD') as day, count(*) as clicks
    from events
    where type = 'product_click' and product_id is not null
      and created_at >= (${fromDay}::date::timestamp at time zone ${TZ})
    group by 1, 2
  `);
  return res.rows.map((r) => ({
    productId: String(r.product_id),
    day: String(r.day),
    clicks: n(r.clicks),
  }));
}

export type Activity = { at: Date; kind: string; text: string; href?: string };

/** Latest content edits, sign-ups and readiness runs, newest first. */
export async function recentActivity(limit = 8): Promise<Activity[]> {
  const { articles, products, pages, subscribers, readinessChecks } = schema;
  const [a, p, pg, s, r] = await Promise.all([
    db
      .select({
        id: articles.id,
        title: articles.titleId,
        status: articles.status,
        at: articles.updatedAt,
      })
      .from(articles)
      .orderBy(desc(articles.updatedAt))
      .limit(limit),
    db
      .select({
        id: products.id,
        name: products.nameId,
        status: products.status,
        at: products.updatedAt,
      })
      .from(products)
      .orderBy(desc(products.updatedAt))
      .limit(limit),
    db
      .select({ key: pages.key, status: pages.status, at: pages.updatedAt })
      .from(pages)
      .orderBy(desc(pages.updatedAt))
      .limit(limit),
    db
      .select({ locale: subscribers.locale, at: subscribers.createdAt })
      .from(subscribers)
      .orderBy(desc(subscribers.createdAt))
      .limit(limit),
    db
      .select({
        at: sql<Date>`max(${readinessChecks.checkedAt})`,
        pass: sql<number>`count(*) filter (where ${readinessChecks.status} = 'pass')`,
        total: sql<number>`count(*)`,
      })
      .from(readinessChecks),
  ]);
  const verb = (status: string) =>
    status === "draft"
      ? "Draft saved"
      : status === "scheduled"
        ? "Scheduled"
        : "Published";
  const items: Activity[] = [
    ...a.map((x) => ({
      at: x.at,
      kind: "Article",
      text: `${verb(x.status)}: ${x.title}`,
      href: `/admin/articles/${x.id}`,
    })),
    ...p.map((x) => ({
      at: x.at,
      kind: "Product",
      text: `${verb(x.status)}: ${x.name}`,
      href: `/admin/products?q=${encodeURIComponent(x.name)}`,
    })),
    ...pg.map((x) => ({
      at: x.at,
      kind: "Page",
      text: `${verb(x.status)}: /${x.key}`,
      href: `/admin/pages/${x.key}`,
    })),
    ...s.map((x) => ({
      at: x.at,
      kind: "Newsletter",
      text: `New subscriber (${x.locale.toUpperCase()})`,
    })),
    ...(r[0]?.at
      ? [
          {
            at: new Date(r[0].at),
            kind: "Readiness",
            text: `Checks ran: ${n(r[0].pass)}/${n(r[0].total)} passing`,
            href: "/admin/readiness",
          },
        ]
      : []),
  ];
  return items.sort((x, y) => y.at.getTime() - x.at.getTime()).slice(0, limit);
}

/** Total events stored, to tell "no data yet" from "a quiet week". */
export async function hasAnyEvents(): Promise<boolean> {
  const [row] = await db
    .select({ one: sql<number>`1` })
    .from(schema.events)
    .where(gte(schema.events.createdAt, new Date(0)))
    .limit(1);
  return Boolean(row);
}
