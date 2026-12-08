// Full-page screenshots at the three widths the art director judges by.
// Usage: node scripts/shots.mjs <out-dir> [url]   (uses the installed Google Chrome)
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const out = process.argv[2] ?? "../docs/shots/latest";
const url = process.argv[3] ?? "http://localhost:5481/";
const sizes = [
  { name: "1440", width: 1440, height: 900 },
  { name: "1024", width: 1024, height: 768 },
  { name: "390", width: 390, height: 844 },
];

mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const s of sizes) {
    const page = await browser.newPage({ viewport: { width: s.width, height: s.height }, deviceScaleFactor: 1 });
    await page.goto(url, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    // Walk the page once so anything that waits to be on screen has drawn.
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += s.height) {
      await page.evaluate((y) => window.scrollTo(0, y), y);
      await page.waitForTimeout(150);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${out}/fold-${s.name}.png` });
    await page.screenshot({ path: `${out}/full-${s.name}.png`, fullPage: true });
    await page.close();
    console.log(`${s.name}: ${h}px tall`);
  }
} finally {
  await browser.close();
}
