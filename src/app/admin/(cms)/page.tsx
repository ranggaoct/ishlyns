import Link from "next/link";
import { connection } from "next/server";
import { Donut, Funnel, SplitBar } from "@/components/admin/charts/breakdowns";
import { Sparkline } from "@/components/admin/charts/sparkline";
import { TrafficChart } from "@/components/admin/charts/traffic-chart";
import { AdminPage, AdminPageHeader } from "@/components/admin/page-header";
import { formatAdminDate } from "@/components/admin/status-badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge, MonoLabel } from "@/components/ui/mono-label";
import { isValidPublisherId } from "@/lib/adsense/ads-txt";
import { signOut } from "@/lib/auth";
import { requireAdmin } from "@/lib/auth/guard";
import { cn } from "@/lib/cn";
import {
  articleCtr,
  avgEngagedSec,
  change,
  formatDuration,
  formatPct,
  JOURNEY,
  journeyStep,
  totals,
} from "@/lib/dashboard/summary";
import { adminGetSettings } from "@/lib/db/queries/admin";
import {
  addDays,
  audienceBreakdown,
  contentViews,
  dailyRows,
  hasAnyEvents,
  periodBounds,
  productClicksByDay,
  RANGES,
  recentActivity,
  type DayRow,
  type RangeDays,
} from "@/lib/db/queries/dashboard";
import { loadInventory } from "@/lib/db/queries/inventory";
import { ga4Totals, searchConsoleQueries } from "@/lib/google/apis";
import { listReadiness } from "@/lib/readiness/run";

export const metadata = { title: "Dashboard" };

// Admin pages always render per request with fresh rows.
export const instant = false;

const SOURCES = [
  { key: "organic", label: "Organic search" },
  { key: "social", label: "Social" },
  { key: "direct", label: "Direct" },
  { key: "newsletter", label: "Newsletter" },
  { key: "referral", label: "Referral" },
];

const fmt = (v: number) => v.toLocaleString("en-GB");

function Delta({ value, show }: { value: number | null; show: boolean }) {
  if (!show) return null;
  if (value === null)
    return <span className="text-xs text-mu">no earlier data</span>;
  if (Math.abs(value) < 0.0005)
    return (
      <span className="text-xs font-medium text-mu">
        0.0%<span className="sr-only"> change on the previous period</span>
      </span>
    );
  const up = value > 0;
  return (
    <span className={cn("text-xs font-medium", up ? "text-ok" : "text-er")}>
      <span aria-hidden="true">{up ? "▲" : "▼"}</span>{" "}
      {Math.abs(value * 100).toFixed(1)}%
      <span className="sr-only">
        {" "}
        {up ? "up" : "down"} on the previous period
      </span>
    </span>
  );
}

function StatCard({
  label,
  value,
  delta,
  compare,
  spark,
  note,
}: {
  label: string;
  value: string;
  delta?: number | null;
  compare: boolean;
  spark?: number[];
  note?: string;
}) {
  return (
    <Card tone="plain" className="flex flex-col gap-2 p-5">
      <MonoLabel>{label}</MonoLabel>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-3xl font-semibold tracking-tight tabular-nums">
          {value}
        </p>
        {delta !== undefined && <Delta value={delta} show={compare} />}
      </div>
      {spark ? (
        <Sparkline values={spark} />
      ) : (
        <div className="h-8" aria-hidden="true" />
      )}
      {note && <p className="text-xs text-mu">{note}</p>}
    </Card>
  );
}

function Section({
  title,
  action,
  children,
  className,
  id,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  const hid = `${id ?? title.replace(/\W+/g, "-").toLowerCase()}-h`;
  return (
    <section
      aria-labelledby={hid}
      className={cn(
        "min-w-0 rounded-card border border-bd bg-bg p-5 sm:p-6",
        className,
      )}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 id={hid} className="text-base font-semibold">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function ConnectEmpty({ what, message }: { what: string; message?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-bd p-5 text-sm text-mu">
      <p>
        {message ??
          `${what} isn't connected. Our own numbers above don't need it.`}
      </p>
      <Link
        href="/admin/settings#integrations"
        className="mt-2 inline-flex min-h-11 items-center font-medium text-prt underline"
      >
        Connect {what}
      </Link>
    </div>
  );
}

export default async function Dashboard({ searchParams }: PageProps<"/admin">) {
  await connection();
  const admin = await requireAdmin();
  const sp = await searchParams;
  const range = (RANGES as readonly number[]).includes(Number(sp.range))
    ? (Number(sp.range) as RangeDays)
    : 30;
  const compare = sp.compare === "1";
  const topTab = sp.top === "products" ? "products" : "articles";
  const { today, start, prevStart } = periodBounds(range);
  const sparkStart = addDays(today, -13);
  const contentFrom = start < sparkStart ? start : sparkStart;

  const [
    rows,
    audience,
    views,
    clicks,
    activity,
    settings,
    checks,
    inventory,
    anyEvents,
  ] = await Promise.all([
    dailyRows(prevStart, today),
    audienceBreakdown(start),
    contentViews(contentFrom),
    productClicksByDay(contentFrom),
    recentActivity(8),
    adminGetSettings(),
    listReadiness(),
    loadInventory(),
    hasAnyEvents(),
  ]);
  const [sc, ga4] = await Promise.all([
    searchConsoleQueries(start, today),
    ga4Totals(
      { start, end: today },
      { start: prevStart, end: addDays(start, -1) },
    ),
  ]);

  const cur: DayRow[] = rows.filter((r) => r.day >= start);
  const prev: DayRow[] = rows.filter((r) => r.day < start);
  const t = totals(cur);
  const p = totals(prev);
  const approved = settings.adsenseStatus === "approved";

  // AdSense journey.
  const blockingFailures = checks.filter(
    (c) => c.kind === "blocking" && c.status !== "pass",
  ).length;
  const publisherOk =
    isValidPublisherId(settings.publisherId) &&
    checks.find((c) => c.checkKey === "publisher_verification")?.status ===
      "pass";
  const step = journeyStep({
    adsenseStatus: settings.adsenseStatus,
    publisherOk,
    blockingFailures,
  });
  const stepIndex = JOURNEY.findIndex((s) => s.key === step);
  const todo = checks
    .filter((c) => c.status !== "pass")
    .sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "blocking" ? -1 : 1));

  // Top content.
  const articleByPath = new Map<string, { id: string; title: string }>();
  for (const a of inventory.articles)
    for (const l of ["id", "en"] as const)
      if (a.slug[l])
        articleByPath.set(`/${l}/guides/${a.slug[l]}`, {
          id: a.id,
          title: a.title.id ?? a.title.en ?? "",
        });
  const productBySlug = new Map(inventory.products.map((x) => [x.slug, x]));
  const sparkDays = Array.from({ length: 14 }, (_, i) =>
    addDays(sparkStart, i),
  );
  type Row = {
    key: string;
    title: string;
    href: string;
    total: number;
    clicks: number;
    byDay: Map<string, number>;
    langs: Set<string>;
  };
  const rowsBy = new Map<string, Row>();
  const getRow = (key: string, title: string, href: string) => {
    let r = rowsBy.get(key);
    if (!r)
      rowsBy.set(
        key,
        (r = {
          key,
          title,
          href,
          total: 0,
          clicks: 0,
          byDay: new Map(),
          langs: new Set(),
        }),
      );
    return r;
  };
  for (const v of views) {
    const [, lang, kind, slug] = v.path.split("/");
    if (topTab === "articles" && kind === "guides") {
      const a = articleByPath.get(v.path);
      const r = getRow(
        a?.id ?? v.path,
        a?.title ?? v.path,
        a ? `/admin/articles/${a.id}` : v.path,
      );
      if (v.day >= start) r.total += v.views;
      r.byDay.set(v.day, (r.byDay.get(v.day) ?? 0) + v.views);
      r.langs.add(lang);
    } else if (topTab === "products" && kind === "products") {
      const prod = productBySlug.get(slug);
      const r = getRow(
        prod?.id ?? v.path,
        prod?.name ?? v.path,
        prod ? `/admin/products?q=${encodeURIComponent(prod.name)}` : v.path,
      );
      if (v.day >= start) r.total += v.views;
      r.byDay.set(v.day, (r.byDay.get(v.day) ?? 0) + v.views);
      r.langs.add(lang);
    }
  }
  if (topTab === "products")
    for (const c of clicks) {
      const prod = inventory.products.find((x) => x.id === c.productId);
      const r = getRow(
        c.productId,
        prod?.name ?? "Removed product",
        prod
          ? `/admin/products?q=${encodeURIComponent(prod.name)}`
          : "/admin/products",
      );
      if (c.day >= start) r.clicks += c.clicks;
    }
  const top = [...rowsBy.values()]
    .sort((a, b) => b.total - a.total || b.clicks - a.clicks)
    .slice(0, 8);

  const href = (patch: Record<string, string | null>) => {
    const q = new URLSearchParams();
    const merged = {
      range: String(range),
      compare: compare ? "1" : null,
      top: topTab === "products" ? "products" : null,
      ...patch,
    };
    for (const [k, v] of Object.entries(merged))
      if (v && !(k === "range" && v === "30")) q.set(k, v);
    const s = q.toString();
    return s ? `/admin?${s}` : "/admin";
  };
  const series = (k: keyof DayRow) => cur.map((r) => Number(r[k]));
  const ratioSeries = (
    num: (r: DayRow) => number,
    den: (r: DayRow) => number,
  ) => cur.map((r) => (den(r) ? num(r) / den(r) : 0));
  const pill =
    "inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-prt";

  return (
    <AdminPage>
      <AdminPageHeader
        eyebrow="Overview"
        title="Dashboard"
        description={`Last ${range} days, from our own first-party events (Jakarta time). No IP addresses or personal data are stored.`}
        actions={
          <>
            <nav
              aria-label="Date range"
              className="inline-flex rounded-full border border-bd bg-sf p-0.5"
            >
              {RANGES.map((r) => (
                <Link
                  key={r}
                  href={href({ range: String(r) })}
                  aria-current={r === range ? "true" : undefined}
                  className={cn(
                    pill,
                    "px-3.5",
                    r === range
                      ? "bg-bg text-tx shadow-sm"
                      : "text-mu hover:text-tx",
                  )}
                >
                  {r}D
                </Link>
              ))}
            </nav>
            <Link
              href={href({ compare: compare ? null : "1" })}
              role="switch"
              aria-checked={compare}
              className={cn(
                pill,
                "gap-2 border border-bd text-mu hover:text-tx",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "relative h-5 w-9 rounded-full transition-colors",
                  compare ? "bg-pr" : "bg-bd",
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 left-0.5 size-4 rounded-full bg-white transition-transform",
                    compare && "translate-x-4",
                  )}
                />
              </span>
              Compare to previous
            </Link>
            <a
              href={`/api/admin/export?range=${range}`}
              className={buttonClasses({ variant: "outline" })}
              download
            >
              Export CSV
            </a>
            <a
              href="/api/admin/subscribers"
              className={buttonClasses({ variant: "outline" })}
              download
            >
              Subscribers CSV
            </a>
          </>
        }
      />

      {!anyEvents && (
        <p className="mt-6 rounded-xl border border-bd bg-sf p-4 text-sm text-mu">
          No visits recorded yet. Numbers appear here once people browse the
          public site.
        </p>
      )}

      {/* AdSense journey */}
      <Link
        href="/admin/readiness"
        className="mt-6 block rounded-card border border-bd bg-sf p-5 transition-colors hover:border-prt focus-visible:outline-2 focus-visible:outline-prt"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-semibold">AdSense journey</p>
          <p className="text-sm text-mu">
            {!checks.length
              ? "Readiness checks haven't run yet"
              : step === "approved"
                ? "Approved: ads show on enabled slots"
                : `${blockingFailures} blocking issue${blockingFailures === 1 ? "" : "s"}`}{" "}
            · <span className="text-prt">Open readiness →</span>
          </p>
        </div>
        <ol className="mt-4 grid grid-cols-4 gap-2" aria-label="AdSense steps">
          {JOURNEY.map((s, i) => {
            const done = i < stepIndex || step === "approved";
            const now = i === stepIndex && step !== "approved";
            return (
              <li key={s.key} aria-current={now ? "step" : undefined}>
                <div
                  className={cn(
                    "h-1.5 rounded-full",
                    done ? "bg-pr" : now ? "bg-lime" : "bg-bd",
                  )}
                />
                <p
                  className={cn(
                    "mt-2 text-sm",
                    now ? "font-semibold" : done ? "text-tx" : "text-mu",
                  )}
                >
                  {done && <span aria-hidden="true">✓ </span>}
                  {s.label}
                  {now && <span className="sr-only"> (current step)</span>}
                  {done && <span className="sr-only"> (done)</span>}
                </p>
              </li>
            );
          })}
        </ol>
      </Link>

      {/* Summary cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Visitors"
          value={fmt(t.visitors)}
          delta={change(t.visitors, p.visitors)}
          compare={compare}
          spark={series("visitors")}
          note="Unique per day"
        />
        <StatCard
          label="Page views"
          value={fmt(t.pageViews)}
          delta={change(t.pageViews, p.pageViews)}
          compare={compare}
          spark={series("pageViews")}
        />
        <StatCard
          label="Avg. engaged time"
          value={formatDuration(avgEngagedSec(t))}
          delta={change(avgEngagedSec(t), avgEngagedSec(p))}
          compare={compare}
          spark={ratioSeries(
            (r) => r.engagedMs,
            (r) => r.pageViews,
          )}
          note="Visible time per page view"
        />
        <StatCard
          label="Product clicks"
          value={fmt(t.productClicks)}
          delta={change(t.productClicks, p.productClicks)}
          compare={compare}
          spark={series("productClicks")}
          note="Buy-button clicks"
        />
        <StatCard
          label="Article → product CTR"
          value={formatPct(articleCtr(t))}
          delta={change(articleCtr(t), articleCtr(p))}
          compare={compare}
          spark={ratioSeries(
            (r) => r.readersToProduct,
            (r) => r.readers,
          )}
          note="Readers who then opened a product or clicked buy"
        />
        <StatCard
          label="Ad revenue"
          value={approved ? "In AdSense" : "Not live"}
          compare={compare}
          note={
            approved
              ? "Revenue is reported in your AdSense account."
              : "Shows once AdSense approves the site."
          }
        />
      </div>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Section title="Traffic">
          <TrafficChart
            compare={compare}
            current={cur.map((r) => ({
              day: r.day,
              pageViews: r.pageViews,
              visitors: r.visitors,
              productClicks: r.productClicks,
            }))}
            previous={prev.map((r) => ({
              day: r.day,
              pageViews: r.pageViews,
              visitors: r.visitors,
              productClicks: r.productClicks,
            }))}
          />
        </Section>
        <Section title="Traffic sources">
          <Donut
            label="Traffic sources"
            slices={SOURCES.map((s) => ({
              ...s,
              value: audience.source[s.key] ?? 0,
            }))}
          />
          <div className="mt-6 space-y-5">
            <SplitBar
              title="Language (page views)"
              slices={[
                { key: "id", label: "ID", value: audience.locale.id ?? 0 },
                { key: "en", label: "EN", value: audience.locale.en ?? 0 },
              ]}
            />
            <SplitBar
              title="Device (visitors)"
              slices={[
                {
                  key: "mobile",
                  label: "Mobile",
                  value: audience.device.mobile ?? 0,
                },
                {
                  key: "desktop",
                  label: "Desktop",
                  value: audience.device.desktop ?? 0,
                },
                {
                  key: "tablet",
                  label: "Tablet",
                  value: audience.device.tablet ?? 0,
                },
              ]}
            />
          </div>
          <p className="mt-4 text-xs text-mu">
            Sources and devices count each visitor&apos;s first page view of the
            day.
          </p>
        </Section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Section title="Funnel">
          <Funnel
            steps={[
              { label: "Visitors", value: t.visitors },
              { label: "Read an article", value: t.readers },
              { label: "Then viewed a product page", value: t.productViewers },
              { label: "Then clicked buy", value: t.buyers },
            ]}
          />
          <p className="mt-4 text-xs text-mu">
            Steps follow the same visitor within one day, in order.
          </p>
        </Section>
        <Section title="Top Search Console queries">
          {sc.state === "ok" ? (
            sc.data.length ? (
              <div className="relative overflow-x-auto">
                <table className="w-full min-w-[420px] text-left text-sm">
                  <caption className="sr-only">
                    Top search queries, last {range} days
                  </caption>
                  <thead className="text-mu">
                    <tr>
                      <th scope="col" className="py-2 pr-3 font-medium">
                        Query
                      </th>
                      <th
                        scope="col"
                        className="py-2 pr-3 text-right font-medium"
                      >
                        Clicks
                      </th>
                      <th
                        scope="col"
                        className="py-2 pr-3 text-right font-medium"
                      >
                        Impressions
                      </th>
                      <th scope="col" className="py-2 text-right font-medium">
                        Position
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-bd">
                    {sc.data.map((q) => (
                      <tr key={q.query}>
                        <td className="py-2 pr-3">{q.query}</td>
                        <td className="py-2 pr-3 text-right tabular-nums">
                          {fmt(q.clicks)}
                        </td>
                        <td className="py-2 pr-3 text-right tabular-nums">
                          {fmt(q.impressions)}
                        </td>
                        <td className="py-2 text-right tabular-nums">
                          {q.position.toFixed(1)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-mu">
                No search queries in this range yet.
              </p>
            )
          ) : (
            <ConnectEmpty
              what="Search Console"
              message={sc.state === "error" ? sc.message : undefined}
            />
          )}
        </Section>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Section
          title="Top content"
          action={
            <nav
              aria-label="Content type"
              className="inline-flex rounded-full border border-bd bg-sf p-0.5"
            >
              {(["articles", "products"] as const).map((k) => (
                <Link
                  key={k}
                  href={href({ top: k === "products" ? "products" : null })}
                  aria-current={k === topTab ? "true" : undefined}
                  className={cn(
                    pill,
                    "px-3.5",
                    k === topTab
                      ? "bg-bg text-tx shadow-sm"
                      : "text-mu hover:text-tx",
                  )}
                >
                  {k === "articles" ? "Articles" : "Products"}
                </Link>
              ))}
            </nav>
          }
        >
          {top.length ? (
            <div className="relative overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <caption className="sr-only">
                  Top {topTab}, last {range} days
                </caption>
                <thead className="text-mu">
                  <tr>
                    <th scope="col" className="py-2 pr-3 font-medium">
                      {topTab === "articles" ? "Article" : "Product"}
                    </th>
                    <th
                      scope="col"
                      className="py-2 pr-3 text-right font-medium"
                    >
                      Views
                    </th>
                    {topTab === "products" && (
                      <th
                        scope="col"
                        className="py-2 pr-3 text-right font-medium"
                      >
                        Buy clicks
                      </th>
                    )}
                    <th scope="col" className="w-32 py-2 font-medium">
                      Last 14 days
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bd">
                  {top.map((r) => (
                    <tr key={r.key}>
                      <td className="py-2.5 pr-3">
                        <Link
                          href={r.href}
                          className="font-medium hover:text-prt hover:underline"
                        >
                          {r.title}
                        </Link>
                        <span className="ml-2 inline-flex gap-1 align-middle">
                          {[...r.langs].sort().map((l) => (
                            <Badge key={l} tone="brand">
                              {l.toUpperCase()}
                            </Badge>
                          ))}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">
                        {fmt(r.total)}
                      </td>
                      {topTab === "products" && (
                        <td className="py-2.5 pr-3 text-right tabular-nums">
                          {fmt(r.clicks)}
                        </td>
                      )}
                      <td className="py-2.5">
                        <Sparkline
                          values={sparkDays.map((d) => r.byDay.get(d) ?? 0)}
                          className="h-7 w-32"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-mu">
              No {topTab === "articles" ? "article" : "product"} views in this
              range yet.
            </p>
          )}
        </Section>

        <div className="flex min-w-0 flex-col gap-6">
          <Section title="AdSense to-do">
            {!checks.length ? (
              <p className="text-sm text-mu">
                Run the{" "}
                <Link href="/admin/readiness" className="text-prt underline">
                  readiness checks
                </Link>{" "}
                to build this list.
              </p>
            ) : todo.length ? (
              <ul className="space-y-2">
                {todo.map((c) => (
                  <li key={c.checkKey}>
                    <Link
                      href={
                        c.fixUrl && !c.fixUrl.startsWith("http")
                          ? c.fixUrl
                          : "/admin/readiness"
                      }
                      className="flex min-h-11 items-start gap-3 rounded-xl p-2 hover:bg-sf focus-visible:outline-2 focus-visible:outline-prt"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-bd"
                      />
                      <span className="text-sm">
                        <span className="font-medium">
                          {c.checkKey
                            .replace(/_/g, " ")
                            .replace(/^\w/, (m) => m.toUpperCase())}
                        </span>
                        <Badge
                          tone={c.kind === "blocking" ? "error" : "warn"}
                          className="ml-2"
                        >
                          {c.kind}
                        </Badge>
                        <span className="mt-0.5 block text-mu">{c.detail}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ok">Everything passes.</p>
            )}
          </Section>
          <Section title="Recent activity">
            {activity.length ? (
              <ul className="space-y-3 text-sm">
                {activity.map((a, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="w-24 shrink-0 font-mono text-xs text-mu uppercase">
                      {a.kind}
                    </span>
                    <span className="min-w-0">
                      {a.href ? (
                        <Link
                          href={a.href}
                          className="hover:text-prt hover:underline"
                        >
                          {a.text}
                        </Link>
                      ) : (
                        a.text
                      )}
                      <span className="block text-xs text-mu">
                        {formatAdminDate(a.at)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-mu">Nothing yet.</p>
            )}
          </Section>
        </div>
      </div>

      <Section title="Google Analytics 4" className="mt-6">
        {ga4.state === "ok" ? (
          <dl className="grid gap-4 sm:grid-cols-3">
            {[
              [
                "Active users",
                fmt(ga4.data.current.activeUsers),
                change(
                  ga4.data.current.activeUsers,
                  ga4.data.previous.activeUsers,
                ),
              ],
              [
                "Page views",
                fmt(ga4.data.current.pageViews),
                change(ga4.data.current.pageViews, ga4.data.previous.pageViews),
              ],
              [
                "Avg. engagement per user",
                formatDuration(ga4.data.current.avgEngagementSec),
                change(
                  ga4.data.current.avgEngagementSec,
                  ga4.data.previous.avgEngagementSec,
                ),
              ],
            ].map(([k, v, d]) => (
              <div key={k as string}>
                <dt className="text-sm text-mu">{k}</dt>
                <dd className="mt-1 flex items-baseline gap-2 text-2xl font-semibold tabular-nums">
                  {v} <Delta value={d as number | null} show={compare} />
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <ConnectEmpty
            what="the GA4 Data API"
            message={
              ga4.state === "error"
                ? ga4.message
                : "GA4 isn't connected. GA4 counts differently from our own events (sessions, consent), so its numbers are shown separately here."
            }
          />
        )}
      </Section>

      <Card
        tone="plain"
        className="mt-6 flex flex-wrap items-center justify-between gap-4 p-5"
      >
        <p className="text-sm">
          <span className="text-mu">Signed in as</span>{" "}
          <span className="font-medium">{admin.email}</span>
        </p>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/admin/login" });
          }}
        >
          <Button type="submit" variant="outline">
            Sign out
          </Button>
        </form>
      </Card>
    </AdminPage>
  );
}
