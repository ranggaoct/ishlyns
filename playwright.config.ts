import { defineConfig, devices } from "@playwright/test";
import { config as loadEnv } from "dotenv";

// Local runs read AUTH_SECRET and ADMIN_EMAILS from .env.local; anything
// already set in the environment (CI, or E2E_DATABASE_URL below) wins.
loadEnv({ path: ".env.local", quiet: true });

const PORT = Number(process.env.E2E_PORT ?? 3200);
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;
const databaseUrl = process.env.E2E_DATABASE_URL ?? process.env.DATABASE_URL;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  // The admin specs change shared data (products, ad slots).
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  globalSetup: "./tests/e2e/global-setup.ts",
  use: {
    baseURL,
    trace: "off",
    navigationTimeout: 20_000,
    actionTimeout: 10_000,
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"] },
      testMatch: /public\.spec\.ts/,
    },
  ],
  // Expects a production build (`pnpm build`) made against the same database.
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `pnpm exec next start -p ${PORT}`,
        url: `${baseURL}/en`,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
        env: {
          ...(databaseUrl ? { DATABASE_URL: databaseUrl } : {}),
          NEXT_PUBLIC_SITE_URL: baseURL,
          // Show enabled slots as dashed placeholders so the ad-slot spec
          // can see them before AdSense approval.
          AD_PLACEHOLDERS: "1",
          AUTH_TRUST_HOST: "true",
        },
      },
});
