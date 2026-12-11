import { routing } from "@/i18n/routing";

/**
 * Slug used when a content route has nothing published yet. With Cache
 * Components, generateStaticParams must return at least one entry or the
 * build fails, which would break the first deploy of an empty site. The
 * page finds no content for this slug and answers notFound().
 */
export const PLACEHOLDER_SLUG = "__none__";

export function withPlaceholder<T extends { locale: string; slug: string }>(
  params: T[],
): (T | { locale: string; slug: string })[] {
  return params.length
    ? params
    : [{ locale: routing.defaultLocale, slug: PLACEHOLDER_SLUG }];
}
