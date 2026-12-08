// Shots for the small extras (docs/EGGS.md) at 1440 and 390, 2x.
// Usage: node scripts/eggs-shots.mjs <what: 404|ee4|ee8> <out-dir> [url]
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
    if (what === "ee8") {
      // The colophon on an ordinary day and on the two anniversaries (the page's clock set to each)
      for (const [name, day] of [["ordinary", "2026-12-09T10:00:00"], ["22dec", "2026-12-22T10:00:00"], ["1nov", "2026-11-01T10:00:00"]]) {
        const p2 = await browser.newPage({ viewport: { width: s.width, height: s.height }, deviceScaleFactor: 2 });
        await p2.clock.setFixedTime(new Date(day));
        await p2.goto(url, { waitUntil: "networkidle" });
        await p2.evaluate(() => document.fonts.ready);
        await p2.evaluate(() => document.querySelector(".footer-base").scrollIntoView({ block: "center", behavior: "instant" }));
        await p2.waitForTimeout(300);
        const clip = await p2.evaluate(() => {
          const r = document.querySelector(".footer-base").getBoundingClientRect();
          return { x: 0, y: r.y - 24, width: innerWidth, height: r.height + 48 };
        });
        await p2.screenshot({ path: `${out}/ee8-${name}-${s.name}.png`, clip });
        console.log(`${s.name} ${name}: ${await p2.evaluate(() => document.querySelector(".footer-anniversary")?.textContent ?? "(no line)")}`);
        await p2.close();
      }
    }
    if (what === "ee4") {
      // The brief's number and stamp: send a brief with something in it (Gmail opens a tab), come back to
      // the page, then reload. CSS motion at 1/4 so the stamp and the roll are caught mid-move.
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Animation.enable");
      await page.goto(url, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => localStorage.removeItem("wognext.brief"));
      await page.reload({ waitUntil: "networkidle" });
      await cdp.send("Animation.setPlaybackRate", { playbackRate: 0.25 });
      await page.evaluate(() => document.querySelector(".brief").scrollIntoView({ block: "start", behavior: "instant" }));
      await page.evaluate(() => scrollBy(0, -24));
      const top = await page.evaluate(() => {
        const r = document.querySelector(".brief-top").getBoundingClientRect();
        return { x: r.x - 16, y: r.y - 16, width: r.width + 32, height: r.height + 32 };
      });
      const back = () => page.evaluate(() => {
        document.querySelector(".brief").scrollIntoView({ block: "start", behavior: "instant" });
        scrollBy(0, -24);
      });
      const shot = async (n, label) => {
        await back();
        await page.screenshot({ path: `${out}/ee4-${s.name}-${n}.png`, clip: top });
        console.log(`${s.name} ${n}: ${label} | ${await page.evaluate(() => document.querySelector(".brief-top").textContent)} | stored ${await page.evaluate(() => localStorage.getItem("wognext.brief"))}`);
      };
      await shot(1, "a first visit");
      await page.fill(".brief input[autocomplete=name]", "Asha Rao");
      await page.fill(".brief textarea", "Our finance team loses most of Monday to the weekly MIS report.");
      const popup = page.waitForEvent("popup");
      await page.click(".brief-alt >> nth=0");
      const tab = await popup;
      await back();
      await page.screenshot({ path: `${out}/ee4-${s.name}-2.png`, clip: top });
      await page.waitForTimeout(700);
      await shot(3, "sent: stamped");
      await page.evaluate(() => {
        Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await tab.close();
      await page.evaluate(() => {
        Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await back();
      console.log(`  roll: ${await page.evaluate(() => document.querySelector(".brief-no-digits").getAnimations().map((a) => `${a.animationName} at ${Math.round(a.currentTime)} ms`).join(", ") || "none")}`);
      await page.screenshot({ path: `${out}/ee4-${s.name}-4.png`, clip: top });
      await page.waitForTimeout(1200);
      await shot(5, "back from the mail tab: a fresh sheet");
      await page.reload({ waitUntil: "networkidle" });
      await page.evaluate(() => document.querySelector(".brief").scrollIntoView({ block: "start", behavior: "instant" }));
      await page.evaluate(() => scrollBy(0, -24));
      await page.waitForTimeout(300);
      await shot(6, "next visit");
    }
    await page.close();
  }
} finally {
  await browser.close();
}
