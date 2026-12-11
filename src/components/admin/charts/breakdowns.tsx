import { cn } from "@/lib/cn";

export type Slice = { key: string; label: string; value: number };

const VIZ = [
  "var(--viz-1)",
  "var(--viz-2)",
  "var(--viz-3)",
  "var(--viz-4)",
  "var(--viz-5)",
];
const pct = (v: number, total: number) =>
  total ? Math.round((v / total) * 100) : 0;

/**
 * Donut with a 2px surface gap between segments and a legend that names
 * every slice with its count and share, so colour never carries meaning
 * alone. Slices keep their colour slot by key order, not by size.
 */
export function Donut({ slices, label }: { slices: Slice[]; label: string }) {
  const total = slices.reduce((a, s) => a + s.value, 0);
  const r = 40;
  const c = 2 * Math.PI * r;
  const gap = total && slices.filter((s) => s.value).length > 1 ? 2 : 0;
  let offset = 0;
  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg
        viewBox="0 0 100 100"
        className="size-36 shrink-0 -rotate-90"
        role="img"
        aria-label={`${label}: ${slices.map((s) => `${s.label} ${pct(s.value, total)}%`).join(", ")}`}
      >
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          strokeWidth="14"
          className="stroke-sf"
        />
        {total > 0 &&
          slices.map((s, i) => {
            const len = (s.value / total) * c;
            const seg = (
              <circle
                key={s.key}
                cx="50"
                cy="50"
                r={r}
                fill="none"
                strokeWidth="14"
                stroke={VIZ[i % VIZ.length]}
                strokeDasharray={`${Math.max(0, len - gap)} ${c}`}
                strokeDashoffset={-offset}
              >
                <title>{`${s.label}: ${s.value.toLocaleString("en-GB")} (${pct(s.value, total)}%)`}</title>
              </circle>
            );
            offset += len;
            return s.value ? seg : null;
          })}
      </svg>
      <ul className="min-w-40 flex-1 space-y-1.5 text-sm">
        {slices.map((s, i) => (
          <li key={s.key} className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-sm"
                style={{ background: VIZ[i % VIZ.length] }}
              />
              {s.label}
            </span>
            <span className="text-mu tabular-nums">
              <span className="font-medium text-tx">
                {pct(s.value, total)}%
              </span>{" "}
              · {s.value.toLocaleString("en-GB")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One horizontal stacked bar (e.g. ID vs EN), each part labelled. */
export function SplitBar({
  title,
  slices,
}: {
  title: string;
  slices: Slice[];
}) {
  const total = slices.reduce((a, s) => a + s.value, 0);
  return (
    <div>
      <p className="text-sm font-medium">{title}</p>
      <div
        className="mt-2 flex h-3 gap-0.5 overflow-hidden rounded-full bg-sf"
        aria-hidden="true"
      >
        {total > 0 &&
          slices.map((s, i) =>
            s.value ? (
              <span
                key={s.key}
                className="h-full first:rounded-l-full last:rounded-r-full"
                style={{
                  width: `${(s.value / total) * 100}%`,
                  background: VIZ[i % VIZ.length],
                }}
              />
            ) : null,
          )}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-mu">
        {slices.map((s, i) => (
          <li key={s.key} className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-sm"
              style={{ background: VIZ[i % VIZ.length] }}
            />
            {s.label}{" "}
            <span className="font-medium text-tx tabular-nums">
              {pct(s.value, total)}%
            </span>
            <span className="tabular-nums">
              ({s.value.toLocaleString("en-GB")})
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Funnel steps as bars relative to the first step, with step conversion. */
export function Funnel({
  steps,
}: {
  steps: { label: string; value: number }[];
}) {
  const first = steps[0]?.value ?? 0;
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => {
        const prev = i ? steps[i - 1].value : null;
        const rate = prev ? Math.round((s.value / prev) * 1000) / 10 : null;
        return (
          <li key={s.label}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium">
                <span className="mr-1.5 font-mono text-xs text-mu">
                  {i + 1}
                </span>
                {s.label}
              </span>
              <span className="tabular-nums">
                <span className="font-semibold">
                  {s.value.toLocaleString("en-GB")}
                </span>
                {i > 0 && (
                  <span className="ml-2 text-mu">
                    {rate === null ? "—" : `${rate}% of step ${i}`}
                  </span>
                )}
              </span>
            </div>
            <div className="mt-1.5 h-3 rounded-full bg-sf" aria-hidden="true">
              <div
                className={cn(
                  "h-full rounded-full bg-pr",
                  !s.value && "bg-transparent",
                )}
                style={{
                  width: `${first ? Math.max(1.5, (s.value / first) * 100) : 0}%`,
                }}
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
