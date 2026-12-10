"use client";

import { cn } from "@/lib/cn";

/** An on/off switch: a real checkbox with role="switch". */
export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <label
      className={cn(
        "flex min-h-11 cursor-pointer items-center justify-between gap-4",
        disabled && "cursor-not-allowed opacity-60",
        className,
      )}
    >
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {description && (
          <span className="mt-0.5 block text-sm text-mu">{description}</span>
        )}
      </span>
      <span className="relative inline-flex shrink-0">
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="h-7 w-12 rounded-full border border-bd bg-sf transition-colors peer-checked:border-pr peer-checked:bg-pr peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-prt"
        />
        <span
          aria-hidden="true"
          className="absolute top-1 left-1 size-5 rounded-full bg-tx/70 shadow transition-transform peer-checked:translate-x-5 peer-checked:bg-white"
        />
      </span>
    </label>
  );
}
