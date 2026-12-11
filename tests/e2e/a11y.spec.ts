import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { ADMIN_STATE } from "./global-setup";

const PUBLIC = [
  "/en",
  "/id",
  "/en/guides",
  "/en/guides/how-to-record-daily-sales",
  "/id/guides/cara-mencatat-penjualan-harian",
  "/en/products",
  "/en/products/kasirku-desk",
  "/en/products/template-kasir-stok-laporan",
  "/en/category/penjualan",
  "/en/search?q=kasir",
  "/en/about",
];

const ADMIN = [
  "/admin",
  "/admin/articles",
  "/admin/products",
  "/admin/ad-slots",
  "/admin/readiness",
  "/admin/settings",
];

const scan = (page: Page) =>
  new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

type Result = Awaited<ReturnType<AxeBuilder["analyze"]>>;
const summary = (violations: Result["violations"]) =>
  violations.map(
    (v) =>
      `${v.id} (${v.impact}): ${v.nodes
        .map((n) => n.target.join(" "))
        .slice(0, 3)
        .join(", ")}`,
  );

test.describe("axe: WCAG 2.1 AA", () => {
  test.skip(({ isMobile }) => isMobile, "Desktop run covers the markup.");

  for (const scheme of ["light", "dark"] as const) {
    test.describe(scheme, () => {
      test.use({ colorScheme: scheme });

      for (const path of PUBLIC)
        test(`public ${path}`, async ({ page }) => {
          const res = await page.goto(path);
          // About is a draft in the seed; a 404 page must still be accessible.
          expect(res?.status()).toBeLessThan(500);
          expect(summary((await scan(page)).violations)).toEqual([]);
        });

      test.describe("admin", () => {
        test.use({ storageState: ADMIN_STATE });
        for (const path of ADMIN)
          test(`admin ${path}`, async ({ page }) => {
            await page.addInitScript(
              (s) => localStorage.setItem("rangkai-theme", s),
              scheme,
            );
            await page.goto(path);
            expect(summary((await scan(page)).violations)).toEqual([]);
          });
      });
    });
  }
});
