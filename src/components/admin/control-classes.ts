import { cn } from "@/lib/cn";

/** Shared input styling; a plain module so server components can use it. */
export const controlClasses = (invalid?: boolean, className?: string) =>
  cn(
    "w-full rounded-xl border bg-bg px-3.5 py-2.5 text-[15px] text-tx transition-colors placeholder:text-mu/70 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-prt disabled:opacity-60",
    invalid ? "border-er bg-erb/40" : "border-bd hover:border-tx/30",
    className,
  );
