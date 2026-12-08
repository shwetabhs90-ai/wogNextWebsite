// Shots for the small extras (docs/EGGS.md) at 1440 and 390, 2x.
// Usage: node scripts/eggs-shots.mjs <what: 404> <out-dir> [url]
import { chromium } from "playwright-core";

const [what, out = "../docs/shots/eggs", url = "http://localhost:5481/"] = process.argv.slice(2);
const sizes = [
  { name: "1440", width: 1440, height: 900 },
  { name: "390", width: 390, height: 844 },
];
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const s of sizes) {
    const page = await browser.newPage({ viewport: { width: s.width, height: s.height }, deviceScaleFactor: 2 });
    if (what === "404") {
      // an unknown address: on the dev server ask for 404.html itself; on a build served by wrangler, any path
      const res = await page.goto(new URL(url.includes(":5481") ? "404.html" : "training", url).href, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      const scripts = await page.evaluate(() => document.scripts.length);
      console.log(`${s.name}: ${res.status()}, ${scripts} scripts`);
      await page.screenshot({ path: `${out}/404-${s.name}.png`, fullPage: true });
      await page.hover(".btn-main");
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${out}/404-hover-${s.name}.png`, clip: await page.evaluate(() => { const r = document.querySelector(".btn-main").getBoundingClientRect(); return { x: r.x - 16, y: r.y - 16, width: r.width + 32, height: r.height + 32 }; }) });
    }
    await page.close();
  }
} finally {
  await browser.close();
}
