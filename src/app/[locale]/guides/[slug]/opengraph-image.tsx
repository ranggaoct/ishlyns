import type { AppLocale } from "@/i18n/routing";
import { getArticleBySlug } from "@/lib/db/queries/articles";
import { getSettings } from "@/lib/db/queries/settings";
import { OG_SIZE, ogCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Article";

export default async function Image({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const [settings, a] = await Promise.all([
    getSettings(),
    getArticleBySlug(locale as AppLocale, slug),
  ]);
  return ogCard({
    brandHex: settings.brandHex,
    siteName: settings.siteName,
    eyebrow: locale === "en" ? "Guide" : "Panduan",
    title: a?.title ?? settings.siteName,
    footer: a
      ? `${a.author} · ${Math.max(1, Math.round(a.wordCount / 200))} min`
      : undefined,
  });
}
