"use client";

import { ThemeToggleBase } from "@/components/site/theme-toggle";

export function AdminThemeToggle({ className }: { className?: string }) {
  return (
    <ThemeToggleBase
      className={className}
      labels={{
        label: "Theme",
        system: "System",
        light: "Light",
        dark: "Dark",
      }}
    />
  );
}
