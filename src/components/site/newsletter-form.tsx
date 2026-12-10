"use client";

import { useLocale, useTranslations } from "next-intl";
import { useActionState, useId } from "react";
import { subscribe } from "@/lib/actions/newsletter";
import type { NewsletterState } from "@/lib/validation/newsletter";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export function NewsletterForm() {
  const t = useTranslations("newsletter");
  const locale = useLocale();
  const id = useId();
  const [state, action, pending] = useActionState<NewsletterState, FormData>(
    subscribe,
    {
      status: "idle",
    },
  );
  const done = state.status === "success" || state.status === "already";
  const errorId = `${id}-msg`;

  return (
    <form action={action} className="w-full max-w-md" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <div
        aria-hidden="true"
        className="absolute -left-[9999px] h-px w-px overflow-hidden"
      >
        <label>
          Website{" "}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <label htmlFor={`${id}-email`} className="sr-only">
        {t("label")}
      </label>
      <div className="flex flex-col gap-2 rounded-[28px] bg-white/10 p-1.5 sm:flex-row sm:rounded-full">
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder={t("placeholder")}
          disabled={done}
          aria-invalid={state.message === "invalid" || undefined}
          aria-describedby={errorId}
          className="min-h-11 flex-1 rounded-full bg-transparent px-4 text-[15px] text-white placeholder:text-white/60 focus-visible:outline-2 focus-visible:outline-lime"
        />
        <button
          type="submit"
          disabled={pending || done}
          className={buttonClasses({
            variant: "lime",
            className: "focus-visible:outline-white",
          })}
        >
          {t("submit")}
        </button>
      </div>
      <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 text-sm text-white/80">
        <input
          type="checkbox"
          name="consent"
          required
          disabled={done}
          aria-invalid={state.message === "consentRequired" || undefined}
          aria-describedby={errorId}
          className="size-5 shrink-0 accent-[var(--lime)]"
        />
        {t("consent")}
      </label>
      <p
        id={errorId}
        role="status"
        aria-live="polite"
        className={cn("min-h-6 text-sm", done ? "text-lime" : "text-[#FCA5A5]")}
      >
        {state.status === "success" && t("success")}
        {state.status === "already" && t("already")}
        {state.status === "error" && t(state.message ?? "error")}
      </p>
    </form>
  );
}
