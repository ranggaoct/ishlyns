"use client";

import { useId, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type SegmentOption<T extends string> = {
  value: T;
  label: ReactNode;
  /** Accessible name when the label is only an icon. */
  ariaLabel?: string;
};

type Props<T extends string> = {
  label: string;
  value: T;
  options: SegmentOption<T>[];
  onChange: (value: T) => void;
  size?: "sm" | "md";
  className?: string;
};

/** A radio group styled as a pill switch. Arrow keys move the selection. */
export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
  size = "md",
  className,
}: Props<T>) {
  const name = useId();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "inline-flex items-center rounded-full border border-bd bg-sf p-0.5",
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <label
            key={opt.value}
            className={cn(
              "relative inline-flex cursor-pointer items-center justify-center rounded-full font-medium transition-colors",
              size === "sm"
                ? "min-h-11 min-w-11 px-2.5 text-xs"
                : "min-h-11 px-4 text-sm",
              active ? "bg-bg text-tx shadow-sm" : "text-mu hover:text-tx",
              "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-prt",
            )}
          >
            <input
              type="radio"
              name={name}
              value={opt.value}
              checked={active}
              onChange={() => onChange(opt.value)}
              aria-label={opt.ariaLabel}
              className="sr-only"
            />
            {opt.label}
          </label>
        );
      })}
    </div>
  );
}
