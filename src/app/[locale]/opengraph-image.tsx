import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { getSettings } from "@/lib/db/queries/settings";
import { OG_SIZE, ogCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Rangkai";

export default async function Image({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const [settings, t] = await Promise.all([
    getSettings(),
    getTranslations({ locale: locale as AppLocale, namespace: "meta" }),
  ]);
  return ogCard({
    brandHex: settings.brandHex,
    siteName: settings.siteName,
    eyebrow: locale === "en" ? "Guides · Tools" : "Panduan · Alat",
    title: t("title"),
    footer:
      (locale === "en" ? settings.taglineEn : settings.taglineId) ?? undefined,
  });
}
