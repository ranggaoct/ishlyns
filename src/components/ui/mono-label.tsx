import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function MonoLabel({
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn("mono-label text-mu", className)} {...props} />;
}

type BadgeTone = "neutral" | "brand" | "lime" | "ok" | "warn" | "error";

const tones: Record<BadgeTone, string> = {
  neutral: "bg-sf text-mu border border-bd",
  brand: "bg-soft text-prt",
  lime: "bg-lime text-ink",
  ok: "bg-okb text-ok",
  warn: "bg-wab text-wa",
  error: "bg-erb text-er",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 mono-label",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
