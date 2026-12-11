"use client";

import { useMemo, useRef, useState } from "react";
import { SegmentedControl } from "@/components/ui/segmented-control";

export type TrafficPoint = {
  day: string;
  pageViews: number;
  visitors: number;
  productClicks: number;
};

type Metric = "pageViews" | "visitors" | "productClicks";
const METRICS: { value: Metric; label: string }[] = [
  { value: "pageViews", label: "Page views" },
  { value: "visitors", label: "Visitors" },
  { value: "productClicks", label: "Product clicks" },
];

const fmtDay = (d: string, long = false) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    ...(long ? { weekday: "short" } : {}),
    timeZone: "UTC",
  }).format(new Date(`${d}T00:00:00Z`));

/** Round the axis maximum up to 1, 2 or 5 × a power of ten. */
function niceMax(v: number) {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  const m = [1, 2, 2.5, 5, 10].find((k) => k * p >= v) ?? 10;
  return m * p;
}

/**
 * Line + area of one metric over the range, with the previous period as a
 * dashed line when comparing. Hover or arrow keys show a crosshair tooltip;
 * the same numbers are available as a table.
 */
export function TrafficChart({
  current,
  previous,
  compare,
}: {
  current: TrafficPoint[];
  previous: TrafficPoint[];
  compare: boolean;
}) {
  const [metric, setMetric] = useState<Metric>("pageViews");
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const W = 720;
  const H = 240;
  const pad = { l: 40, r: 12, t: 12, b: 28 };
  const cur = current.map((p) => p[metric]);
  const prev = previous.map((p) => p[metric]);
  const max = niceMax(Math.max(1, ...cur, ...(compare ? prev : [])));
  const nPts = cur.length;
  const x = (i: number) =>
    pad.l + (nPts > 1 ? (i / (nPts - 1)) * (W - pad.l - pad.r) : 0);
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const path = (vals: number[]) =>
    vals
      .map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
      .join("");
  const ticks = [0, max / 4, max / 2, (3 * max) / 4, max];
  const labelIdx = useMemo(
    () =>
      [...new Set([0, Math.floor((nPts - 1) / 2), nPts - 1])].filter(
        (i) => i >= 0,
      ),
    [nPts],
  );
  const total = cur.reduce((a, b) => a + b, 0);
  const label = METRICS.find((m) => m.value === metric)!.label;

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = svgRef.current!.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    const i = Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (nPts - 1));
    setHover(Math.max(0, Math.min(nPts - 1, i)));
  };
  const h = hover;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          label="Metric"
          value={metric}
          options={METRICS}
          onChange={setMetric}
          size="sm"
        />
        <p className="flex flex-wrap items-center gap-4 text-sm text-mu">
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-0.5 w-4 rounded bg-pr"
            />{" "}
            This period
          </span>
          {compare && (
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block w-4 border-t-2 border-dashed border-mu"
              />{" "}
              Previous period
            </span>
          )}
        </p>
      </div>

      <div className="relative mt-4">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full touch-none select-none"
          role="img"
          aria-label={`${label}: ${total.toLocaleString("en-GB")} in this period. Use the table below for daily values.`}
          tabIndex={0}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight")
              setHover((v) => Math.min(nPts - 1, (v ?? -1) + 1));
            else if (e.key === "ArrowLeft")
              setHover((v) => Math.max(0, (v ?? nPts) - 1));
            else if (e.key === "Escape") setHover(null);
          }}
          onBlur={() => setHover(null)}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={pad.l}
                x2={W - pad.r}
                y1={y(t)}
                y2={y(t)}
                className="stroke-bd"
                strokeWidth="1"
              />
              <text
                x={pad.l - 8}
                y={y(t)}
                dy="0.32em"
                textAnchor="end"
                className="fill-mu text-[11px]"
              >
                {Number.isInteger(t) ? t.toLocaleString("en-GB") : t.toFixed(1)}
              </text>
            </g>
          ))}
          {labelIdx.map((i) => (
            <text
              key={i}
              x={x(i)}
              y={H - 8}
              textAnchor={i === 0 ? "start" : i === nPts - 1 ? "end" : "middle"}
              className="fill-mu text-[11px]"
            >
              {current[i] ? fmtDay(current[i].day) : ""}
            </text>
          ))}
          {nPts > 0 && (
            <>
              <path
                d={`${path(cur)}L${x(nPts - 1)},${y(0)}L${x(0)},${y(0)}Z`}
                className="fill-pr/10"
              />
              {compare && prev.length === nPts && (
                <path
                  d={path(prev)}
                  fill="none"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                  className="stroke-mu"
                  vectorEffect="non-scaling-stroke"
                />
              )}
              <path
                d={path(cur)}
                fill="none"
                strokeWidth="2"
                strokeLinejoin="round"
                className="stroke-pr"
                vectorEffect="non-scaling-stroke"
              />
            </>
          )}
          {h !== null && (
            <g pointerEvents="none">
              <line
                x1={x(h)}
                x2={x(h)}
                y1={pad.t}
                y2={H - pad.b}
                className="stroke-mu"
                strokeWidth="1"
              />
              <circle
                cx={x(h)}
                cy={y(cur[h])}
                r="5"
                strokeWidth="2"
                className="fill-pr stroke-bg"
              />
            </g>
          )}
        </svg>
        {h !== null && current[h] && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 min-w-36 -translate-x-1/2 rounded-xl border border-bd bg-bg px-3 py-2 text-sm shadow-lg"
            style={{ left: `${Math.min(88, Math.max(12, (x(h) / W) * 100))}%` }}
          >
            <p className="text-xs text-mu">{fmtDay(current[h].day, true)}</p>
            <p className="font-semibold">
              {cur[h].toLocaleString("en-GB")}{" "}
              <span className="font-normal text-mu">{label.toLowerCase()}</span>
            </p>
            {compare && previous[h] && (
              <p className="text-xs text-mu">
                Previous ({fmtDay(previous[h].day)}):{" "}
                {prev[h].toLocaleString("en-GB")}
              </p>
            )}
          </div>
        )}
      </div>

      <details className="mt-3 text-sm">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-prt">
          Show as table
        </summary>
        <div className="relative mt-2 max-h-72 overflow-auto rounded-xl border border-bd">
          <table className="w-full text-left">
            <caption className="sr-only">Daily {label.toLowerCase()}</caption>
            <thead className="sticky top-0 bg-sf text-mu">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">
                  Day
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  {label}
                </th>
                {compare && (
                  <th scope="col" className="px-3 py-2 text-right font-medium">
                    Previous period
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-bd">
              {current.map((p, i) => (
                <tr key={p.day}>
                  <td className="px-3 py-1.5">{fmtDay(p.day, true)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">
                    {cur[i].toLocaleString("en-GB")}
                  </td>
                  {compare && (
                    <td className="px-3 py-1.5 text-right text-mu tabular-nums">
                      {(prev[i] ?? 0).toLocaleString("en-GB")}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
