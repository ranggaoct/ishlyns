/** Decorative browser frame showing what an article page looks like. */
export function BrowserPreview({
  label,
  url,
  title,
  category,
  resource,
}: {
  label: string;
  url: string;
  title: string;
  category: string;
  resource: string;
}) {
  const line = (w: string) => (
    <span className="block h-2.5 rounded-full bg-bd" style={{ width: w }} />
  );
  return (
    <figure
      role="img"
      aria-label={label}
      className="mx-auto mt-14 max-w-5xl overflow-hidden rounded-card-lg border border-bd bg-bg text-left shadow-[0_30px_80px_-30px_rgb(9_9_11/0.25)]"
    >
      <div className="flex items-center gap-3 border-b border-bd bg-sf px-4 py-3">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="size-3 rounded-full bg-[#FF5F57]" />
          <span className="size-3 rounded-full bg-[#FEBC2E]" />
          <span className="size-3 rounded-full bg-[#28C840]" />
        </span>
        <span className="mx-auto truncate rounded-full border border-bd bg-bg px-4 py-1 font-mono text-[11px] text-mu">
          {url}
        </span>
      </div>
      <div className="grid gap-8 p-6 sm:p-10 md:grid-cols-[1fr_200px]">
        <div className="space-y-4">
          <span className="mono-label text-[11px] text-prt">{category}</span>
          <p className="max-w-xl text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">
            {title}
          </p>
          <div className="space-y-2.5 pt-2">
            {line("92%")}
            {line("86%")}
            {line("64%")}
          </div>
          <div className="flex items-center gap-4 rounded-2xl border border-bd bg-sf p-3">
            <span className="size-12 shrink-0 rounded-xl bg-soft" />
            <span className="flex-1 space-y-2">
              <span className="inline-block rounded-full bg-lime px-2 py-0.5 mono-label text-[10px] text-ink">
                {resource}
              </span>
              {line("55%")}
            </span>
          </div>
          <div className="space-y-2.5">
            {line("90%")}
            {line("72%")}
          </div>
        </div>
        <div className="hidden space-y-3 md:block">
          {line("60%")}
          {line("85%")}
          {line("70%")}
          {line("78%")}
        </div>
      </div>
    </figure>
  );
}
