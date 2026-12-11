import type { DayRow } from "@/lib/db/queries/dashboard";

export type Totals = {
  visitors: number;
  pageViews: number;
  productClicks: number;
  signups: number;
  engagedMs: number;
  readers: number;
  readersToProduct: number;
  productViewers: number;
  buyers: number;
};

export function totals(rows: DayRow[]): Totals {
  const t: Totals = {
    visitors: 0,
    pageViews: 0,
    productClicks: 0,
    signups: 0,
    engagedMs: 0,
    readers: 0,
    readersToProduct: 0,
    productViewers: 0,
    buyers: 0,
  };
  for (const r of rows)
    for (const k of Object.keys(t) as (keyof Totals)[]) t[k] += r[k];
  return t;
}

/** Average engaged seconds per page view, or null with no views. */
export const avgEngagedSec = (t: Pick<Totals, "engagedMs" | "pageViews">) =>
  t.pageViews ? t.engagedMs / t.pageViews / 1000 : null;

/** Share of article readers who went on to a product, 0–1, or null. */
export const articleCtr = (t: Pick<Totals, "readers" | "readersToProduct">) =>
  t.readers ? t.readersToProduct / t.readers : null;

/** Relative change, or null when there's nothing to compare against. */
export function change(current: number | null, previous: number | null) {
  if (current === null || previous === null || previous === 0) return null;
  return (current - previous) / previous;
}

export function formatDuration(sec: number | null) {
  if (sec === null) return "—";
  const s = Math.round(sec);
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
}

export const formatPct = (v: number | null, digits = 1) =>
  v === null ? "—" : `${(v * 100).toFixed(digits)}%`;

export type JourneyStep = "setup" | "content" | "apply" | "approved";
export const JOURNEY: { key: JourneyStep; label: string }[] = [
  { key: "setup", label: "Set up" },
  { key: "content", label: "Content" },
  { key: "apply", label: "Apply" },
  { key: "approved", label: "Approved" },
];

/**
 * Where the site is on the way to AdSense approval. Set up = a valid
 * publisher ID with the snippet live; Content = every blocking check
 * passes; Apply = review requested (status pending); Approved.
 */
export function journeyStep(input: {
  adsenseStatus: string;
  publisherOk: boolean;
  blockingFailures: number;
}): JourneyStep {
  if (input.adsenseStatus === "approved") return "approved";
  if (!input.publisherOk) return "setup";
  if (input.blockingFailures > 0) return "content";
  return "apply";
}

/** CSV from rows of plain values (RFC 4180 quoting). */
export function toCsv(header: string[], rows: (string | number)[][]) {
  const cell = (v: string | number) => {
    const s = String(v);
    // Neutralise spreadsheet formulas in text cells.
    const safe = /^[=+\-@\t\r]/.test(s) && typeof v === "string" ? `'${s}` : s;
    return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return (
    [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n"
  );
}
