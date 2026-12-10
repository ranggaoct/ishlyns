import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function EmptyState({
  title,
  children,
  className,
}: {
  title: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-card-lg border border-dashed border-bd dot-grid px-6 py-16 text-center",
        className,
      )}
    >
      <p className="text-lg font-semibold">{title}</p>
      {children && <div className="mt-4 flex justify-center">{children}</div>}
    </div>
  );
}
