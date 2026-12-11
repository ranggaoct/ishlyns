import { expect, test } from "@playwright/test";
import { openNavControls, themeButton, watchErrors } from "./helpers";

test.use({ locale: "en-US", colorScheme: "light" });

test("switching language sticks, and / follows the visitor's choice", async ({
  page,
  context,
}) => {
  const errors = watchErrors(page);

  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Grow");

  await openNavControls(page);
  await page
    .getByRole("link", { name: "ID · Bahasa Indonesia" })
    .filter({ visible: true })
    .click();
  await expect(page).toHaveURL(/\/id$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "id");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Besarkan",
  );

  const cookies = await context.cookies();
  expect(cookies.find((c) => c.name === "NEXT_LOCALE")?.value).toBe("id");

  // The saved choice beats the English browser language.
  await page.goto("/");
  await expect(page).toHaveURL(/\/id$/);

  expect(errors).toEqual([]);
});

test("theme toggle cycles System → Light → Dark and survives a reload", async ({
  page,
}) => {
  const errors = watchErrors(page);
  const html = page.locator("html");

  await page.goto("/en");
  await expect(html).not.toHaveClass(/\bdark\b/);

  await openNavControls(page);
  await expect(themeButton(page)).toHaveAttribute("aria-label", /System/);
  await themeButton(page).click();
  await expect(themeButton(page)).toHaveAttribute(
    "aria-label",
    /^Theme: Light/,
  );
  await themeButton(page).click();
  await expect(html).toHaveClass(/\bdark\b/);

  // No flash: the class is already on <html> in the first paint after reload.
  await page.reload({ waitUntil: "commit" });
  await page.waitForSelector("html.dark", { timeout: 5_000 });
  await page.waitForLoadState("load");
  await expect(html).toHaveClass(/\bdark\b/);
  expect(
    await page.evaluate(() => getComputedStyle(document.body).backgroundColor),
  ).toBe("rgb(9, 9, 11)");

  // Dark follows the visitor to the other language.
  await page.goto("/id/guides");
  await expect(html).toHaveClass(/\bdark\b/);

  expect(errors).toEqual([]);
});

test("read an article, open a related product, and the buy button redirects to checkout", async ({
  page,
  request,
}) => {
  const errors = watchErrors(page);

  await page.goto("/en/guides");
  await page
    .getByRole("link", { name: /How to record daily sales/i })
    .first()
    .click();
  await expect(page).toHaveURL(/\/en\/guides\/how-to-record-daily-sales$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // The Indonesian version is linked.
  await expect(
    page.getByRole("link", { name: "Also in Bahasa Indonesia" }),
  ).toHaveAttribute("href", "/id/guides/cara-mencatat-penjualan-harian");

  // A related product chosen by the author, below the article body.
  const product = page
    .locator('a[href^="/en/products/"]')
    .filter({ hasText: /KasirKu Desk/ })
    .first();
  await product.scrollIntoViewIfNeeded();
  await product.click();
  await expect(page).toHaveURL(/\/en\/products\/kasirku-desk$/);

  const buy = page.getByRole("link", { name: /^Buy on / });
  await expect(buy).toHaveAttribute("href", /^\/api\/go\/[0-9a-f-]{36}(\?|$)/);
  await expect(buy).toHaveAttribute("target", "_blank");
  await expect(buy).toHaveAttribute("rel", /noopener/);

  // /api/go answers 302 to the stored checkout URL.
  const href = (await buy.getAttribute("href"))!;
  const res = await request.get(href, { maxRedirects: 0 });
  expect(res.status()).toBe(302);
  expect(res.headers().location).toBe(
    "https://example.com/checkout/kasirku-desk",
  );

  // Clicking opens the checkout in a new tab and lands on the platform.
  // The outside request is aborted so the test needs no network.
  await page
    .context()
    .route(/^https:\/\/example\.com\//, (route) => route.abort());
  const checkout = page
    .context()
    .waitForEvent("request", (r) => r.url().startsWith("https://example.com/"));
  const [popup] = await Promise.all([page.waitForEvent("popup"), buy.click()]);
  expect((await checkout).url()).toBe(
    "https://example.com/checkout/kasirku-desk",
  );
  await popup.close();

  expect(errors).toEqual([]);
});

test("unknown products and links 404", async ({ request }) => {
  expect((await request.get("/en/products/does-not-exist")).status()).toBe(404);
  expect(
    (
      await request.get("/api/go/00000000-0000-0000-0000-000000000000", {
        maxRedirects: 0,
      })
    ).status(),
  ).toBe(404);
  expect(
    (await request.get("/api/go/not-a-uuid", { maxRedirects: 0 })).status(),
  ).toBe(404);
});
