/** Circular score, e.g. 7/11, with the arc in the brand colour. */
export function ScoreRing({ score, total }: { score: number; total: number }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const frac = total ? score / total : 0;
  return (
    <div
      className="relative size-28 shrink-0"
      role="img"
      aria-label={`${score} of ${total} checks passing`}
    >
      <svg
        viewBox="0 0 100 100"
        className="size-full -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          strokeWidth="9"
          className="stroke-bd"
        />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${c * frac} ${c}`}
          className={frac === 1 ? "stroke-ok" : "stroke-pr"}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-2xl font-semibold tracking-tight">
        {score}/{total}
      </span>
    </div>
  );
}
