// The end of the page, shot for the art director: "Close the gap" at three scroll positions, the brief
// empty and filled, the footer. At 1440 and 390, 2x.
// Usage: node scripts/end-shots.mjs <out-dir> [only: band|brief|footer] [url]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const out = process.argv[2] ?? "../docs/shots/end";
const only = process.argv[3] ?? "";
const url = process.argv[4] ?? "http://localhost:5481/";
const sizes = [
  { name: "1440", width: 1440, height: 900 },
  { name: "390", width: 390, height: 844 },
];

mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const want = (k) => !only || only === k;
try {
  for (const s of sizes) {
    const page = await browser.newPage({ viewport: { width: s.width, height: s.height }, deviceScaleFactor: 2 });
    await page.goto(url, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const scrollTo = async (y) => {
      await page.evaluate((y) => window.scrollTo(0, y), y);
      await page.waitForTimeout(300);
    };
    const box = async (sel) => page.evaluate((sel) => {
      const r = document.querySelector(sel).getBoundingClientRect();
      return { top: r.top + window.scrollY, height: r.height };
    }, sel);

    if (want("band")) {
      // Load the pictures first, then place the stage: progress p of its close (0 at entering, 1 touching)
      const st = await box(".tips-stage");
      await scrollTo(st.top - s.height / 2);
      await page.waitForTimeout(800);
      for (const [name, p] of [["entering", 0.15], ["half", 0.5], ["touching", 1]]) {
        // cover progress q = p / 2; the stage top sits at vh - q (vh + h)
        const top = s.height - (p / 2) * (s.height + st.height);
        await scrollTo(st.top - top);
        await page.screenshot({ path: `${out}/band-${name}-${s.name}.png` });
      }
      const p = await page.evaluate(() => getComputedStyle(document.querySelector(".tips-stage")).getPropertyValue("--close"));
      console.log(`${s.name} band: --close at touching ${p}`);
    }

    if (want("brief")) {
      const f = await box(".brief");
      await scrollTo(f.top - (s.width < 700 ? 24 : 96));
      await page.mouse.move(0, 0);
      await page.screenshot({ path: `${out}/brief-empty-${s.name}.png` });
      await page.fill(".brief input[autocomplete=name]", "Asha Rao");
      await page.fill(".brief input[autocomplete=organization]", "Northwind Finance");
      const ticks = page.locator(".brief .tick"); // a visitor clicks the printed box or its words
      await ticks.nth(0).click();
      await ticks.nth(1).click();
      await page.fill(".brief textarea", "Our finance team loses most of Monday to the weekly MIS report. We'd like the team to build it with Copilot and check it, not type it.");
      await page.focus(".brief input[autocomplete=organization]");
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${out}/brief-filled-${s.name}.png` });
      if (s.width < 700) {
        await scrollTo(f.top + s.height - 200);
        await page.screenshot({ path: `${out}/brief-filled-end-${s.name}.png` });
      }
    }

    if (want("footer")) {
      await scrollTo(1e6);
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${out}/footer-${s.name}.png` });
    }
    await page.close();
  }
} finally {
  await browser.close();
}
