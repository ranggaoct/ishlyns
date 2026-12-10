import type { Metadata } from "next";
import type { AppLocale } from "@/i18n/routing";

/**
 * Canonical + hreflang for a page. `paths` holds the locale-less path in
 * each language that has a version (e.g. different article slugs).
 */
export function alternates(
  locale: AppLocale,
  paths: Partial<Record<AppLocale, string>>,
): Metadata["alternates"] {
  const href = (l: AppLocale) => `/${l}${paths[l] === "/" ? "" : paths[l]}`;
  const languages: Record<string, string> = {};
  for (const l of ["id", "en"] as const) if (paths[l]) languages[l] = href(l);
  if (paths.id) languages["x-default"] = href("id");
  return { canonical: paths[locale] ? href(locale) : undefined, languages };
}
