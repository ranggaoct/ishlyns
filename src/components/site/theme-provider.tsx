"use client";

import { ThemeProvider as NextThemes } from "next-themes";
import type { ReactNode } from "react";

export type DefaultTheme = "system" | "light" | "dark";

/**
 * next-themes injects a blocking script in <head> that sets `.dark` before
 * first paint, so there is no flash of the wrong theme.
 */
export function ThemeProvider({
  children,
  defaultTheme = "system",
}: {
  children: ReactNode;
  defaultTheme?: DefaultTheme;
}) {
  return (
    <NextThemes
      attribute="class"
      defaultTheme={defaultTheme}
      enableSystem
      disableTransitionOnChange
      storageKey="rangkai-theme"
    >
      {children}
    </NextThemes>
  );
}
