import { Analytics } from "@vercel/analytics/next";
import Script from "next/script";
import { adsenseScriptSrc, isValidPublisherId } from "@/lib/adsense/ads-txt";
import type { SiteSettings } from "@/lib/db/schema";

/** EEA countries plus the UK and Switzerland (ISO 3166-1 alpha-2). */
const CONSENT_REGIONS = [
  "AT",
  "BE",
  "BG",
  "HR",
  "CY",
  "CZ",
  "DK",
  "EE",
  "FI",
  "FR",
  "DE",
  "GR",
  "HU",
  "IE",
  "IT",
  "LV",
  "LT",
  "LU",
  "MT",
  "NL",
  "PL",
  "PT",
  "RO",
  "SK",
  "SI",
  "ES",
  "SE",
  "IS",
  "LI",
  "NO",
  "GB",
  "CH",
];

const GA4_RE = /^G-[A-Z0-9]{4,16}$/;

/**
 * Consent mode defaults, the AdSense tag, GA4 and Vercel Analytics.
 *
 * With consent on, ad and analytics storage start as "denied" for EEA, UK
 * and Swiss visitors (granted elsewhere). Google's certified CMP, which the
 * AdSense tag loads once a GDPR message is published in AdSense › Privacy &
 * messaging, then updates the choice. Nothing here sets a cookie before
 * that in those regions.
 */
export function ThirdPartyScripts({
  settings,
}: {
  settings: Pick<SiteSettings, "publisherId" | "ga4Id" | "cmpEnabled">;
}) {
  const pub = isValidPublisherId(settings.publisherId)
    ? settings.publisherId
    : null;
  const ga4 =
    settings.ga4Id && GA4_RE.test(settings.ga4Id) ? settings.ga4Id : null;

  return (
    <>
      {settings.cmpEnabled && (pub || ga4) && (
        // Rendered from the root layout, where App Router allows beforeInteractive.
        // eslint-disable-next-line @next/next/no-before-interactive-script-outside-document
        <Script id="consent-defaults" strategy="beforeInteractive">
          {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500,region:${JSON.stringify(CONSENT_REGIONS)}});
gtag('consent','default',{ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted',analytics_storage:'granted'});`}
        </Script>
      )}
      {pub && (
        <Script
          id="adsense"
          async
          src={adsenseScriptSrc(pub)}
          crossOrigin="anonymous"
          strategy="afterInteractive"
        />
      )}
      {ga4 && (
        <>
          <Script
            id="ga4"
            src={`https://www.googletagmanager.com/gtag/js?id=${ga4}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-config" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
gtag('js',new Date());gtag('config',${JSON.stringify(ga4)});`}
          </Script>
        </>
      )}
      {/* Its script is served by Vercel; elsewhere it would 404. */}
      {process.env.VERCEL === "1" && <Analytics />}
    </>
  );
}
