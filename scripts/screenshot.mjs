// Usage: node scripts/screenshot.mjs [baseUrl] [outDir]
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:3000";
const out = process.argv[3] ?? "docs/screenshots";
const browser = await chromium.launch();

for (const locale of ["id", "en"]) {
  for (const theme of ["light", "dark"]) {
    for (const [device, viewport] of [
      ["desktop", { width: 1280, height: 860 }],
      ["mobile", { width: 390, height: 844 }],
    ]) {
      const ctx = await browser.newContext({
        viewport,
        deviceScaleFactor: 2,
        colorScheme: theme,
      });
      const page = await ctx.newPage();
      await page.goto(`${base}/${locale}`, { waitUntil: "networkidle" });
      await page.screenshot({
        path: `${out}/${locale}-${theme}-${device}.png`,
        fullPage: true,
      });
      await ctx.close();
    }
  }
}
await browser.close();
