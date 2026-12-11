import { Badge } from "@/components/ui/mono-label";
import { hasServiceAccount } from "@/lib/google/auth";

/**
 * Which optional server integrations are configured. These use Vercel
 * environment variables (secrets), never settings in the database, and
 * only their presence is shown here.
 */
export function ApiConnections() {
  const sa = hasServiceAccount();
  const rows = [
    {
      name: "GA4 Data API",
      on: Boolean(process.env.GA4_PROPERTY_ID) && sa,
      how: "Set GA4_PROPERTY_ID (the numeric property ID) and GOOGLE_SERVICE_ACCOUNT_JSON, then add the service account's email as a Viewer in GA4 › Admin › Property access management.",
      use: "Dashboard: GA4 totals beside our own numbers.",
    },
    {
      name: "Search Console API",
      on: Boolean(process.env.SEARCH_CONSOLE_SITE) && sa,
      how: "Set SEARCH_CONSOLE_SITE (e.g. sc-domain:example.com) and GOOGLE_SERVICE_ACCOUNT_JSON, then add the service account's email as a user in Search Console › Settings › Users and permissions.",
      use: "Dashboard: top search queries.",
    },
    {
      name: "PageSpeed Insights API",
      on: Boolean(process.env.PSI_API_KEY),
      how: "Set PSI_API_KEY (a Google Cloud API key with the PageSpeed Insights API enabled).",
      use: "Readiness: mobile LCP and CLS.",
    },
    {
      name: "Vercel Blob",
      on: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      how: "Add a Blob store to the project in Vercel › Storage; it sets BLOB_READ_WRITE_TOKEN.",
      use: "Image uploads.",
    },
  ];
  return (
    <section
      id="integrations"
      aria-labelledby="integrations-h"
      className="mt-8 scroll-mt-8 rounded-card border border-bd bg-bg p-5 sm:p-6"
    >
      <h2 id="integrations-h" className="text-base font-semibold">
        API connections
      </h2>
      <p className="mt-1 text-sm text-mu">
        Optional. These are secrets, so they live in Vercel › Project › Settings
        › Environment Variables, not here. Redeploy after changing them.
      </p>
      <ul className="mt-5 divide-y divide-bd">
        {rows.map((r) => (
          <li key={r.name} className="grid gap-2 py-4 sm:grid-cols-[200px_1fr]">
            <div>
              <p className="font-medium">{r.name}</p>
              <Badge tone={r.on ? "ok" : "neutral"} className="mt-1">
                {r.on ? "Connected" : "Not connected"}
              </Badge>
            </div>
            <div className="text-sm text-mu">
              <p>{r.use}</p>
              {!r.on && <p className="mt-1">{r.how}</p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
