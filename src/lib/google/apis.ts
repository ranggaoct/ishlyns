import "server-only";
import { cacheLife } from "next/cache";
import { googleAccessToken, hasServiceAccount } from "./auth";

/** Result of an optional integration: not set up, failed, or data. */
export type Integration<T> =
  | { state: "not_configured" }
  | { state: "error"; message: string }
  | { state: "ok"; data: T };

export type ScQuery = {
  query: string;
  clicks: number;
  impressions: number;
  position: number;
};

/** Top Search Console queries for a date range (YYYY-MM-DD, inclusive). */
export async function searchConsoleQueries(
  startDate: string,
  endDate: string,
): Promise<Integration<ScQuery[]>> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  const site = process.env.SEARCH_CONSOLE_SITE;
  if (!site || !hasServiceAccount()) return { state: "not_configured" };
  const token = await googleAccessToken(
    "https://www.googleapis.com/auth/webmasters.readonly",
  );
  if (!token)
    return {
      state: "error",
      message: "Google refused the service account credentials.",
    };
  try {
    const res = await fetch(
      `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`,
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          startDate,
          endDate,
          dimensions: ["query"],
          rowLimit: 10,
        }),
        signal: AbortSignal.timeout(15_000),
      },
    );
    if (!res.ok)
      return {
        state: "error",
        message: `Search Console answered HTTP ${res.status}. Is the service account added as a user on ${site}?`,
      };
    const json = (await res.json()) as {
      rows?: {
        keys: string[];
        clicks: number;
        impressions: number;
        position: number;
      }[];
    };
    return {
      state: "ok",
      data: (json.rows ?? []).map((r) => ({
        query: r.keys[0],
        clicks: r.clicks,
        impressions: r.impressions,
        position: r.position,
      })),
    };
  } catch {
    return { state: "error", message: "Couldn't reach Search Console." };
  }
}

export type Ga4Totals = {
  activeUsers: number;
  pageViews: number;
  avgEngagementSec: number;
};

/** GA4 totals for the current and previous ranges (YYYY-MM-DD, inclusive). */
export async function ga4Totals(
  current: { start: string; end: string },
  previous: { start: string; end: string },
): Promise<Integration<{ current: Ga4Totals; previous: Ga4Totals }>> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  const property = process.env.GA4_PROPERTY_ID;
  if (!property || !hasServiceAccount()) return { state: "not_configured" };
  const token = await googleAccessToken(
    "https://www.googleapis.com/auth/analytics.readonly",
  );
  if (!token)
    return {
      state: "error",
      message: "Google refused the service account credentials.",
    };
  try {
    const res = await fetch(
      `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(property)}:runReport`,
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          dateRanges: [
            { startDate: current.start, endDate: current.end, name: "current" },
            {
              startDate: previous.start,
              endDate: previous.end,
              name: "previous",
            },
          ],
          metrics: [
            { name: "activeUsers" },
            { name: "screenPageViews" },
            { name: "userEngagementDuration" },
          ],
        }),
        signal: AbortSignal.timeout(15_000),
      },
    );
    if (!res.ok)
      return {
        state: "error",
        message: `GA4 answered HTTP ${res.status}. Is the service account a Viewer on property ${property}?`,
      };
    const json = (await res.json()) as {
      rows?: {
        dimensionValues?: { value: string }[];
        metricValues: { value: string }[];
      }[];
    };
    const pick = (name: string): Ga4Totals => {
      const row = json.rows?.find((r) =>
        r.dimensionValues?.some((d) => d.value === name),
      );
      const [u, pv, dur] = (row?.metricValues ?? []).map(
        (m) => Number(m.value) || 0,
      );
      return {
        activeUsers: u ?? 0,
        pageViews: pv ?? 0,
        avgEngagementSec: u ? (dur ?? 0) / u : 0,
      };
    };
    return {
      state: "ok",
      data: { current: pick("current"), previous: pick("previous") },
    };
  } catch {
    return { state: "error", message: "Couldn't reach the GA4 Data API." };
  }
}
