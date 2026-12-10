import type { AppLocale } from "@/i18n/routing";
import { getProductBySlug, productName } from "@/lib/db/queries/products";
import { getSettings } from "@/lib/db/queries/settings";
import { formatPrice } from "@/lib/format";
import { OG_SIZE, ogCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Product";

const TYPE = {
  template: "Template",
  app: "App",
  ebook: "Ebook",
  saas: "SaaS",
} as const;

export default async function Image({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const [settings, p] = await Promise.all([
    getSettings(),
    getProductBySlug(slug),
  ]);
  return ogCard({
    brandHex: settings.brandHex,
    siteName: settings.siteName,
    eyebrow: p ? TYPE[p.type] : "Product",
    title: p ? productName(p, locale as AppLocale) : settings.siteName,
    footer: p
      ? formatPrice(Number(p.price), p.currency, locale as AppLocale)
      : undefined,
  });
}
