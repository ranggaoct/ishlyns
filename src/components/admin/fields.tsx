"use client";

import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/cn";
import { controlClasses } from "./control-classes";

export { controlClasses };

type FieldProps = {
  label: string;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
  /** Renders the control; receives the ids it must use. */
  children: (ids: {
    id: string;
    describedBy: string | undefined;
    invalid: boolean;
  }) => ReactNode;
};

/** Label + control + hint + inline error, wired for screen readers. */
export function Field({
  label,
  error,
  hint,
  required,
  className,
  children,
}: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
        {required && (
          <span aria-hidden="true" className="text-er">
            {" "}
            *
          </span>
        )}
      </label>
      {children({ id, describedBy, invalid: Boolean(error) })}
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-sm text-mu">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-sm font-medium text-er">
          {error}
        </p>
      )}
    </div>
  );
}

type Common = {
  label: string;
  error?: string;
  hint?: ReactNode;
  className?: string;
};

export function TextField({
  label,
  error,
  hint,
  className,
  required,
  ...props
}: Common & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Field
      label={label}
      error={error}
      hint={hint}
      required={required}
      className={className}
    >
      {({ id, describedBy, invalid }) => (
        <input
          id={id}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          aria-required={required || undefined}
          className={controlClasses(invalid)}
          {...props}
        />
      )}
    </Field>
  );
}

export function TextAreaField({
  label,
  error,
  hint,
  className,
  required,
  ...props
}: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Field
      label={label}
      error={error}
      hint={hint}
      required={required}
      className={className}
    >
      {({ id, describedBy, invalid }) => (
        <textarea
          id={id}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          className={controlClasses(invalid, "min-h-24 resize-y")}
          {...props}
        />
      )}
    </Field>
  );
}

export function SelectField({
  label,
  error,
  hint,
  className,
  required,
  children,
  ...props
}: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <Field
      label={label}
      error={error}
      hint={hint}
      required={required}
      className={className}
    >
      {({ id, describedBy, invalid }) => (
        <select
          id={id}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          className={controlClasses(invalid, "min-h-11 pr-8")}
          {...props}
        >
          {children}
        </select>
      )}
    </Field>
  );
}

/** ID / EN tabs for bilingual content. Marks a tab that has errors. */
export function LocaleTabs({
  value,
  onChange,
  errors,
  className,
}: {
  value: "id" | "en";
  onChange: (v: "id" | "en") => void;
  errors?: { id?: boolean; en?: boolean };
  className?: string;
}) {
  const tabs = [
    { key: "id" as const, label: "Bahasa Indonesia" },
    { key: "en" as const, label: "English (optional)" },
  ];
  return (
    <div
      role="tablist"
      aria-label="Content language"
      className={cn(
        "inline-flex rounded-full border border-bd bg-sf p-0.5",
        className,
      )}
    >
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          role="tab"
          aria-selected={value === t.key}
          onClick={() => onChange(t.key)}
          className={cn(
            "inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-prt",
            value === t.key
              ? "bg-bg text-tx shadow-sm"
              : "text-mu hover:text-tx",
          )}
        >
          {t.label}
          {errors?.[t.key] && (
            <span
              className="size-2 rounded-full bg-er"
              aria-label="has errors"
            />
          )}
        </button>
      ))}
    </div>
  );
}

export function FormSection({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-card border border-bd bg-bg p-5 sm:p-6",
        className,
      )}
    >
      <h2 className="text-base font-semibold">{title}</h2>
      {description && <p className="mt-1 text-sm text-mu">{description}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-xl border border-er/30 bg-erb px-4 py-3 text-sm font-medium text-er"
    >
      {message}
    </p>
  );
}
