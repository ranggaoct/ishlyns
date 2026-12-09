import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Card({
  className,
  tone = "surface",
  ...props
}: HTMLAttributes<HTMLDivElement> & { tone?: "surface" | "plain" | "dark" }) {
  return (
    <div
      className={cn(
        "rounded-card border",
        tone === "surface" && "border-bd bg-sf",
        tone === "plain" && "border-bd bg-bg",
        tone === "dark" && "border-transparent bg-ink text-white",
        className,
      )}
      {...props}
    />
  );
}
