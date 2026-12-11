import { expect, type Page } from "@playwright/test";

/** Collects console errors and uncaught exceptions (hydration included). */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const url = m.location().url;
    errors.push(url ? `${m.text()} — ${url}` : m.text());
  });
  return errors;
}

/** On narrow screens the nav controls live in the mobile menu. */
export async function openNavControls(page: Page) {
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  if (await menu.isVisible()) {
    await menu.click();
    await expect(page.locator("#mobile-menu")).toBeVisible();
  }
}

export const themeButton = (page: Page) =>
  page
    .getByRole("button", { name: /^(Theme|Tema): / })
    .filter({ visible: true });
