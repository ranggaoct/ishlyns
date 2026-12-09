"use client";

import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { MonitorIcon, MoonIcon, SunIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

const order = ["system", "light", "dark"] as const;
type ThemeChoice = (typeof order)[number];

const noop = () => () => {};

type Labels = Record<"label" | ThemeChoice, string>;

/** Public site version: labels come from next-intl. */
export function ThemeToggle({ className }: { className?: string }) {
  const t = useTranslations("theme");
  const labels: Labels = {
    label: t("label"),
    system: t("system"),
    light: t("light"),
    dark: t("dark"),
  };
  return <ThemeToggleBase labels={labels} className={className} />;
}

/** Cycles System → Light → Dark. The icon shows the current choice. */
export function ThemeToggleBase({
  labels,
  className,
}: {
  labels: Labels;
  className?: string;
}) {
  const t = (key: keyof Labels) => labels[key];
  const { theme, setTheme } = useTheme();
  // The stored theme is only known on the client; render a neutral icon on
  // the server to avoid a hydration mismatch.
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

  const current: ThemeChoice = mounted
    ? (order as readonly string[]).includes(theme ?? "")
      ? (theme as ThemeChoice)
      : "system"
    : "system";
  const next = order[(order.indexOf(current) + 1) % order.length];
  const Icon =
    current === "light" ? SunIcon : current === "dark" ? MoonIcon : MonitorIcon;

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={`${t("label")}: ${t(current)}. → ${t(next)}`}
      title={`${t("label")}: ${t(current)}`}
      className={cn(
        "inline-flex size-11 items-center justify-center rounded-full border border-bd bg-sf text-tx transition-colors hover:bg-bg",
        className,
      )}
    >
      <Icon size={18} />
    </button>
  );
}
