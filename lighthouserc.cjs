// Lighthouse CI on the four public templates, mobile (Lighthouse's default
// form factor and throttling). Fails when performance < 90 or
// accessibility < 95, or when LCP/CLS miss the PRD targets.
const base = (process.env.LHCI_BASE_URL ?? "http://localhost:3200").replace(
  /\/$/,
  "",
);
// The production workflow can pass its own paths (its content differs
// from the seed); CI uses the seeded article and product.
const paths = process.env.LHCI_PATHS?.split(",")
  .map((p) => p.trim())
  .filter(Boolean);

module.exports = {
  ci: {
    collect: {
      url: (
        paths ?? [
          "/en", // Homepage
          "/en/guides/how-to-record-daily-sales", // Article
          "/en/products/kasirku-desk", // Product
          "/en/products", // Catalog
        ]
      ).map((p) => `${base}${p}`),
      numberOfRuns: 3,
      settings: {
        chromeFlags: "--headless=new --no-sandbox",
      },
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: 0.9 }],
        "categories:accessibility": ["error", { minScore: 0.95 }],
        "largest-contentful-paint": ["error", { maxNumericValue: 2500 }],
        "cumulative-layout-shift": ["error", { maxNumericValue: 0.1 }],
      },
    },
    upload: {
      // Reports stay on the runner (uploaded as a workflow artifact);
      // nothing is sent to a public server.
      target: "filesystem",
      outputDir: ".lighthouseci/reports",
    },
  },
};
