import "server-only";
import { asc } from "drizzle-orm";
import { adsenseScriptSrc, isValidPublisherId } from "@/lib/adsense/ads-txt";
import { db, schema } from "@/lib/db/client";
import { loadInventory } from "@/lib/db/queries/inventory";
import { SITE_NAV_PATHS } from "@/lib/nav-links";
import { robotsRules } from "@/lib/robots-rules";
import { buildSitemapEntries } from "@/lib/sitemap-entries";
import {
  runRules,
  type CheckResult,
  type ReadinessInput,
  type SpeedMeasurement,
} from "./rules";

const FETCH_TIMEOUT_MS = 8_000;
const PSI_TIMEOUT_MS = 60_000;

async function fetchText(url: string, timeout = FETCH_TIMEOUT_MS) {
  try {
    const res = await fetch(url, {
      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(timeout),
      headers: { "user-agent": "RangkaiReadiness/1.0" },
    });
    return { status: res.status, body: await res.text() };
  } catch {
    return null;
  }
}

/** Whether a page's HTML carries the AdSense script or account meta tag. */
export function htmlHasAdsenseSnippet(html: string, publisherId: string) {
  const head = /<head[\s\S]*?<\/head>/i.exec(html)?.[0] ?? "";
  const meta = new RegExp(
    `<meta[^>]+name="google-adsense-account"[^>]+content="${publisherId}"`,
    "i",
  );
  // next/script may place the tag after <head>, so look for it anywhere.
  return meta.test(head) || html.includes(adsenseScriptSrc(publisherId));
}

/** Mobile LCP/CLS from the PageSpeed Insights API, when a key is set. */
async function measureWithPsi(url: string): Promise<SpeedMeasurement | null> {
  const key = process.env.PSI_API_KEY;
  if (!key || !url.startsWith("https://")) return null;
  const api = new URL(
    "https://www.googleapis.com/pagespeedonline/v5/runPagespeed",
  );
  api.searchParams.set("url", url);
  api.searchParams.set("strategy", "mobile");
  api.searchParams.set("category", "performance");
  api.searchParams.set("key", key);
  const res = await fetchText(api.toString(), PSI_TIMEOUT_MS);
  if (!res || res.status !== 200) return null;
  try {
    const audits = JSON.parse(res.body).lighthouseResult.audits;
    const lcpMs = Number(audits["largest-contentful-paint"].numericValue);
    const cls = Number(audits["cumulative-layout-shift"].numericValue);
    if (!Number.isFinite(lcpMs) || !Number.isFinite(cls)) return null;
    return {
      lcpMs,
      cls,
      source: "PageSpeed Insights",
      url,
      measuredAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

/** The latest stored speed measurement (from CI or an earlier PSI run). */
async function storedSpeed(): Promise<SpeedMeasurement | null> {
  const rows = await db.select().from(schema.readinessChecks);
  const m = rows.find((r) => r.checkKey === "speed_layout")?.measurement;
  return m && typeof m.lcpMs === "number" && typeof m.cls === "number"
    ? (m as unknown as SpeedMeasurement)
    : null;
}

/**
 * Runs every readiness check against the live site at `origin`, stores the
 * results and returns them. Fetch failures (for example a protected
 * Preview deployment) fall back to what the code guarantees, and say so.
 */
export async function runReadinessChecks(
  origin: string,
): Promise<CheckResult[]> {
  const base = origin.replace(/\/$/, "");
  const [inventory, [settings]] = await Promise.all([
    loadInventory(),
    db.select().from(schema.siteSettings).limit(1),
  ]);
  const publisherId = settings?.publisherId ?? null;
  const sitemap = buildSitemapEntries(inventory);

  // Sample pages for the head-snippet check: both homepages, one article
  // and one product.
  const samples = [
    "/id",
    "/en",
    sitemap.find((e) => e.path.startsWith("/id/guides/"))?.path,
    sitemap.find((e) => e.path.startsWith("/id/products/"))?.path,
  ].filter((p): p is string => Boolean(p));

  const [pages, adsTxt, psi] = await Promise.all([
    isValidPublisherId(publisherId)
      ? Promise.all(
          samples.map(async (path) => ({
            path,
            res: await fetchText(base + path),
          })),
        )
      : Promise.resolve([]),
    fetchText(`${base}/ads.txt`),
    measureWithPsi(`${base}/id`),
  ]);

  const fetched = pages.filter((p) => p.res?.status === 200);
  const head: ReadinessInput["head"] =
    isValidPublisherId(publisherId) && fetched.length
      ? fetched.map((p) => ({
          path: p.path,
          hasSnippet: htmlHasAdsenseSnippet(p.res!.body, publisherId),
        }))
      : null;
  // A 401/403 means the site is behind protection: treat it as not fetched.
  const adsTxtLive =
    adsTxt && adsTxt.status !== 401 && adsTxt.status !== 403 ? adsTxt : null;

  const results = runRules({
    inventory,
    publisherId,
    cmpEnabled: settings?.cmpEnabled ?? false,
    head,
    adsTxt: adsTxtLive,
    robots: robotsRules(base),
    sitemap,
    navLinks: [...SITE_NAV_PATHS],
    speed: psi ?? (await storedSpeed()),
  });

  const now = new Date();
  await db.transaction(async (tx) => {
    for (const r of results) {
      const values = {
        checkKey: r.key,
        kind: r.kind,
        status: r.status,
        detail: r.detail,
        fixUrl: r.fixUrl,
        measurement: r.measurement ?? null,
        checkedAt: now,
      };
      await tx
        .insert(schema.readinessChecks)
        .values(values)
        .onConflictDoUpdate({
          target: schema.readinessChecks.checkKey,
          set: values,
        });
    }
  });
  return results;
}

/** Stores a speed measurement sent by CI; the next run reports it. */
export async function storeSpeedMeasurement(m: SpeedMeasurement) {
  await db
    .insert(schema.readinessChecks)
    .values({
      checkKey: "speed_layout",
      kind: "warning",
      status: m.lcpMs < 2500 && m.cls < 0.1 ? "pass" : "warning",
      detail: `Mobile LCP ${(m.lcpMs / 1000).toFixed(2)}s, CLS ${m.cls.toFixed(3)} (${m.source}). Run the checks again to refresh the score.`,
      fixUrl: "https://pagespeed.web.dev/",
      measurement: m,
      checkedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: schema.readinessChecks.checkKey,
      set: {
        measurement: m,
        status: m.lcpMs < 2500 && m.cls < 0.1 ? "pass" : "warning",
        detail: `Mobile LCP ${(m.lcpMs / 1000).toFixed(2)}s, CLS ${m.cls.toFixed(3)} (${m.source}).`,
        checkedAt: new Date(),
      },
    });
}

/** Stored results in table order, for the admin. */
export async function listReadiness() {
  return db
    .select()
    .from(schema.readinessChecks)
    .orderBy(asc(schema.readinessChecks.checkKey));
}
