import { expect, test, type Page } from "@playwright/test";
import { ADMIN_STATE } from "./global-setup";
import { watchErrors } from "./helpers";

test.use({ storageState: ADMIN_STATE, locale: "en-US" });

test("admin pages need a session", async ({ browser }) => {
  const anon = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  });
  const page = await anon.newPage();
  await page.goto("/admin/products");
  await expect(page).toHaveURL(
    /\/admin\/login\?callbackUrl=%2Fadmin%2Fproducts/,
  );
  await anon.close();
});

test("create a product: validation errors first, then publish", async ({
  page,
}) => {
  const errors = watchErrors(page);
  const name = `Template Uji E2E ${Date.now()}`;
  const slug = name.toLowerCase().replace(/\s+/g, "-");

  await page.goto("/admin/products");
  await page.getByRole("button", { name: "+ New product" }).click();
  const drawer = page.getByRole("dialog", { name: "New product" });
  await expect(drawer).toBeVisible();

  const nameField = drawer.getByLabel(/^Name \(Bahasa Indonesia\)/);
  const price = drawer.getByLabel(/^Price/);
  const checkout = drawer.getByLabel(/^Checkout URL/);

  // 1. Publish an empty form: three required fields go red.
  await drawer.getByRole("button", { name: "Publish" }).click();
  await expect(drawer.getByText("Fix 3 fields marked in red.")).toBeVisible();
  await expect(drawer.getByText("Add the Indonesian name")).toBeVisible();
  await expect(drawer.getByText("Add a price (0 for free)")).toBeVisible();
  await expect(drawer.getByText("Add the checkout link")).toBeVisible();
  for (const field of [nameField, price, checkout])
    await expect(field).toHaveAttribute("aria-invalid", "true");

  // 2. Wrong formats are caught too.
  await nameField.fill(name);
  await price.fill("79.000");
  await checkout.fill("http://lynk.id/e2e");
  await drawer.getByRole("button", { name: "Publish" }).click();
  await expect(drawer.getByText("Numbers only, e.g. 79000")).toBeVisible();
  await expect(drawer.getByText("Must be a full https:// link")).toBeVisible();
  await expect(nameField).not.toHaveAttribute("aria-invalid", "true");

  // 3. Preview renders the public card from the current values.
  await drawer.getByRole("button", { name: "Preview" }).click();
  await expect(drawer.getByText("Preview · public product card")).toBeVisible();

  // 4. Fix and publish: drawer closes, toast shows, row is on top.
  await price.fill("79000");
  await checkout.fill("https://lynk.id/e2e");
  await drawer.getByRole("button", { name: "Publish" }).click();
  await expect(drawer).toBeHidden();
  await expect(
    page.getByRole("status").getByText("Product published"),
  ).toBeVisible();
  await expect(page.locator("tbody tr").first()).toContainText(name);
  await expect(page.locator("tbody tr").first()).toContainText("Published");

  // 5. The public page is live straight away.
  await page.goto(`/id/products/${slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  await expect(
    page.getByRole("link", { name: "Beli di Lynk.id" }),
  ).toBeVisible();

  // 6. Edit opens the same drawer pre-filled; saving updates the row.
  await page.goto(`/admin/products?q=${encodeURIComponent(name)}`);
  await page.getByRole("button", { name: `Edit ${name}` }).click();
  const edit = page.getByRole("dialog", { name: `Edit ${name}` });
  await expect(edit.getByLabel(/^Price/)).toHaveValue("79000");
  await edit.getByLabel(/^Price/).fill("99000");
  await edit.getByRole("button", { name: "Publish" }).click();
  await expect(edit).toBeHidden();
  await expect(
    page.getByRole("status").getByText("Product updated"),
  ).toBeVisible();
  await expect(page.locator("tbody tr").first()).toContainText("99");

  expect(errors).toEqual([]);
});

async function setSlot(page: Page, label: string, on: boolean) {
  await page.goto("/admin/ad-slots");
  const toggle = page.getByRole("switch", { name: label });
  if ((await toggle.isChecked()) === on) return;
  // The checkbox is visually hidden; people click its label.
  await page.locator("label", { has: toggle }).click();
  await expect(toggle).toBeChecked({ checked: on });
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.getByRole("status").getByText(/Ad slots saved/),
  ).toBeVisible();
}

test("turning an ad slot off removes it from the homepage", async ({
  page,
  browser,
}) => {
  test.setTimeout(90_000);
  const visitor = await (
    await browser.newContext({
      locale: "en-US",
      storageState: { cookies: [], origins: [] },
    })
  ).newPage();
  const slot = visitor.locator('[data-ad-slot="home:in_feed_after_guides"]');
  const hero = visitor.locator("main section").first();

  try {
    await setSlot(page, "In-feed after guides", true);
    await visitor.goto("/en");
    await expect(slot).toHaveCount(1);
    await expect(slot).toHaveAttribute("aria-label", "Advertisement");
    // Never in or above the hero.
    await expect(hero.locator("[data-ad-slot]")).toHaveCount(0);

    await setSlot(page, "In-feed after guides", false);
    await expect
      .poll(
        async () => {
          await visitor.reload();
          return slot.count();
        },
        { timeout: 15_000 },
      )
      .toBe(0);
    // The other homepage slot is untouched.
    await expect(
      visitor.locator('[data-ad-slot="home:above_footer"]'),
    ).toHaveCount(1);
  } finally {
    await setSlot(page, "In-feed after guides", true);
  }
  await expect
    .poll(
      async () => {
        await visitor.reload();
        return slot.count();
      },
      { timeout: 15_000 },
    )
    .toBe(1);
  await visitor.context().close();
});

test("subscriber and dashboard exports are admin-only CSV", async ({
  page,
  playwright,
  baseURL,
}) => {
  const anon = await playwright.request.newContext({
    baseURL,
    storageState: { cookies: [], origins: [] },
  });
  expect((await anon.get("/api/admin/subscribers")).status()).toBe(401);
  expect((await anon.get("/api/admin/export?range=7")).status()).toBe(401);
  await anon.dispose();

  // A sign-up from the public newsletter form shows up in the export.
  const email = `e2e-${Date.now()}@example.com`;
  await page.goto("/en");
  await page.getByPlaceholder("you@business.com").fill(email);
  await page.getByRole("checkbox", { name: /I agree/ }).check();
  await page.getByRole("button", { name: "Subscribe" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: /subscribed|Thanks/i }),
  ).toBeVisible();

  const res = await page.request.get("/api/admin/subscribers");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("text/csv");
  const csv = await res.text();
  expect(csv.split("\r\n")[0]).toBe("email,language,consent,subscribed_at");
  expect(csv).toContain(`${email},en,yes,`);
});
