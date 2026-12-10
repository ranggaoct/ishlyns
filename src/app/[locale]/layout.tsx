import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Footer } from "@/components/site/footer";
import { PageViewTracker } from "@/components/site/page-view-tracker";
import { PillNav } from "@/components/site/pill-nav";
import { ThirdPartyScripts } from "@/components/site/third-party-scripts";
import { ThemeProvider } from "@/components/site/theme-provider";
import { routing } from "@/i18n/routing";
import { isValidPublisherId } from "@/lib/adsense/ads-txt";
import { brandCss } from "@/lib/brand/color";
import { getSettings } from "@/lib/db/queries/settings";
import { fontVariables } from "@/lib/fonts";
import { siteUrl } from "@/lib/site";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const [t, settings] = await Promise.all([
    getTranslations({ locale, namespace: "meta" }),
    getSettings(),
  ]);
  return {
    metadataBase: new URL(siteUrl),
    title: { default: t("title"), template: "%s · Rangkai" },
    description: t("description"),
    ...(settings.searchConsoleTag
      ? { verification: { google: settings.searchConsoleTag } }
      : {}),
    // AdSense site verification (alongside the script tag).
    ...(isValidPublisherId(settings.publisherId)
      ? { other: { "google-adsense-account": settings.publisherId } }
      : {}),
    alternates: {
      canonical: `/${locale}`,
      languages: {
        id: "/id",
        en: "/en",
        "x-default": "/id",
      },
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const settings = await getSettings();
  const css = brandCss(settings.brandHex, settings.headingFont);
  const tagline = locale === "en" ? settings.taglineEn : settings.taglineId;

  return (
    <html lang={locale} className={fontVariables} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col antialiased">
        {/* Brand colour and heading font from settings. React hoists it into <head>. */}
        {css && (
          <style href="rangkai-brand" precedence="high">
            {css}
          </style>
        )}
        <ThemeProvider defaultTheme={settings.defaultTheme}>
          <NextIntlClientProvider>
            <PillNav
              siteName={settings.siteName}
              logoUrl={settings.logoBlobUrl}
            />
            <main id="main" className="flex-1">
              {children}
            </main>
            <Footer
              siteName={settings.siteName}
              logoUrl={settings.logoBlobUrl}
              tagline={tagline}
            />
            <PageViewTracker />
            <ThirdPartyScripts settings={settings} />
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
