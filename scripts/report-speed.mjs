// Sends the worst mobile LCP and CLS from the latest Lighthouse CI run to
// the site's /api/readiness/speed endpoint (Bearer CRON_SECRET), where the
// AdSense readiness check "speed_layout" picks it up.
//
// Usage: CRON_SECRET=… node scripts/report-speed.mjs https://your-site.com
import { readFileSync } from "node:fs";

const origin = process.argv[2];
const secret = process.env.CRON_SECRET;
if (!origin || !secret) {
  console.error(
    "Usage: CRON_SECRET=… node scripts/report-speed.mjs <site origin>",
  );
  process.exit(1);
}

const manifest = JSON.parse(
  readFileSync(".lighthouseci/reports/manifest.json", "utf8"),
);
const runs = manifest
  .filter((r) => r.isRepresentativeRun)
  .map((r) => {
    const lhr = JSON.parse(readFileSync(r.jsonPath, "utf8"));
    return {
      url: r.url,
      lcpMs: lhr.audits["largest-contentful-paint"].numericValue,
      cls: lhr.audits["cumulative-layout-shift"].numericValue,
    };
  });
if (!runs.length) throw new Error("No Lighthouse runs found.");

// Report the slowest page: the check should fail if any template is slow.
const worst = runs.reduce((a, b) => (b.lcpMs > a.lcpMs ? b : a));
const body = {
  lcpMs: Math.round(worst.lcpMs),
  cls: Math.max(...runs.map((r) => r.cls)),
  url: worst.url,
  source: "Lighthouse CI",
};

const res = await fetch(new URL("/api/readiness/speed", origin), {
  method: "POST",
  headers: {
    authorization: `Bearer ${secret}`,
    "content-type": "application/json",
  },
  body: JSON.stringify(body),
});
console.log(res.status, JSON.stringify(body));
if (!res.ok) process.exit(1);
