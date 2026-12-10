// Usage: node scripts/screenshot.mjs [baseUrl] [outDir]
// Full-page screenshots of the public templates across locale, theme and device.
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:3000";
const out = process.argv[3] ?? "docs/screenshots";

const FULL = [
  ["id", "light"],
  ["id", "dark"],
  ["en", "light"],
  ["en", "dark"],
];
const DEVICES = {
  desktop: { width: 1280, height: 860 },
  mobile: { width: 390, height: 844 },
};

// [name, path per locale, combinations]
const PAGES = [
  ["home", { id: "/id", en: "/en" }, FULL],
  [
    "article",
    {
      id: "/id/guides/fixture-artikel-panjang",
      en: "/en/guides/fixture-long-article",
    },
    FULL,
  ],
  ["guides", { id: "/id/guides", en: "/en/guides" }],
  ["catalog", { id: "/id/products", en: "/en/products" }],
  [
    "product",
    {
      id: "/id/products/template-kasir-stok-laporan",
      en: "/en/products/template-kasir-stok-laporan",
    },
  ],
  [
    "saas",
    {
      id: "/id/products/fixture-saas-kasir-cloud",
      en: "/en/products/fixture-saas-kasir-cloud",
    },
  ],
  ["search", { id: "/id/search?q=stok", en: "/en/search?q=stock" }],
];
// Reduced set for the remaining pages: each locale and theme still appears once per device.
const REDUCED = {
  desktop: [
    ["en", "light"],
    ["id", "dark"],
  ],
  mobile: [
    ["id", "light"],
    ["en", "dark"],
  ],
};

const browser = await chromium.launch();
for (const [name, paths, combos] of PAGES) {
  for (const [device, viewport] of Object.entries(DEVICES)) {
    for (const [locale, theme] of combos ?? REDUCED[device]) {
      const ctx = await browser.newContext({
        viewport,
        deviceScaleFactor: 2,
        colorScheme: theme,
      });
      const page = await ctx.newPage();
      await page.goto(base + paths[locale], { waitUntil: "load" });
      await page.waitForTimeout(400);
      await page.screenshot({
        path: `${out}/${name}-${locale}-${theme}-${device}.png`,
        fullPage: true,
      });
      await ctx.close();
    }
  }
}
await browser.close();
