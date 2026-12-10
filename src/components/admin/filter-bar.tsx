import Link from "next/link";
import { cn } from "@/lib/cn";
import { SearchIcon } from "@/components/ui/icons";
import { controlClasses } from "./control-classes";

/**
 * Filter pills + search box. Both live in the URL so filtered views can be
 * bookmarked and the back button works. Server-rendered: no JS needed.
 */
export function FilterBar({
  basePath,
  param,
  options,
  current,
  q,
  searchLabel,
}: {
  basePath: string;
  param: string;
  options: { value: string; label: string }[];
  current: string;
  q?: string;
  /** Omit to hide the search box. */
  searchLabel?: string;
}) {
  const href = (value: string) => {
    const sp = new URLSearchParams();
    if (value) sp.set(param, value);
    if (q) sp.set("q", q);
    const s = sp.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <nav aria-label="Filter" className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const active = o.value === current;
          return (
            <Link
              key={o.value || "all"}
              href={href(o.value)}
              aria-current={active ? "true" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-prt",
                active
                  ? "border-transparent bg-tx text-bg"
                  : "border-bd text-mu hover:text-tx",
              )}
            >
              {o.label}
            </Link>
          );
        })}
      </nav>
      {searchLabel && (
        <form
          action={basePath}
          role="search"
          className="relative w-full sm:w-72"
        >
          {current && <input type="hidden" name={param} value={current} />}
          <label htmlFor="admin-search" className="sr-only">
            {searchLabel}
          </label>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-mu" />
          <input
            id="admin-search"
            name="q"
            type="search"
            defaultValue={q}
            placeholder={searchLabel}
            className={controlClasses(false, "min-h-11 rounded-full pl-10")}
          />
        </form>
      )}
    </div>
  );
}
