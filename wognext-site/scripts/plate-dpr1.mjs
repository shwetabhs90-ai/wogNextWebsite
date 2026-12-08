// The plate marks at 1440 on a 1x screen, as the art director drives them: each section's figure, and a 100 %
// crop of each plate's top-left and bottom-right corners (all four edges must read at 1x). Then Services at 390.
// Usage: node scripts/plate-dpr1.mjs <out-dir> [url]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const out = process.argv[2] ?? "../docs/shots/plate/dpr1";
const url = process.argv[3] ?? "http://localhost:5481/";
mkdirSync(out, { recursive: true });
const figures = [
  { name: "services", path: "/", sel: "#services .plates", mark: "#services .fig-art" },
  { name: "how", path: "/", sel: ".wl-card", mark: ".wl-card > :not(.figure-corners)" },
  { name: "savings", path: "/", sel: ".savings-figure .plate", mark: ".savings-figure .plate > :not(.figure-corners)" },
  { name: "close", path: "/", sel: ".cl-card", mark: ".cl-card > .cl", wide: true }, // the card travels sideways with the scroll
  { name: "404", path: "/404.html", sel: ".nf-card", mark: ".nf-card > .pc" },
];
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=metal"] });
const box = (page, sel) => page.evaluate((sel) => {
  const b = document.querySelector(sel).getBoundingClientRect();
  return { x: b.left, y: b.top, w: b.width, h: b.height };
}, sel);

async function shoot(f, w, h, dpr, file, crops) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: w < 640, hasTouch: w < 640 });
  await page.goto(new URL(f.path, url).href, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  // lazy figures mount as they near view
  await page.waitForFunction((sel) => {
    const el = document.querySelector(sel);
    (el ?? document.querySelector("#how"))?.scrollIntoView({ block: "center" });
    return el && el.getBoundingClientRect().height > 200 && el.querySelector("svg, canvas, img");
  }, f.sel, { polling: 300, timeout: 15000 });
  await page.evaluate((sel) => document.querySelector(sel).scrollIntoView({ block: "center" }), f.sel);
  await page.waitForTimeout(2500);
  const r = await box(page, f.sel);
  const x = f.wide ? 0 : Math.max(0, r.x - 24), y = Math.max(0, r.y - 24);
  await page.screenshot({ path: `${out}/${file}.png`, clip: { x, y, width: f.wide ? w : Math.min(w - x, r.w + 48), height: Math.min(h - y, r.h + 48) } });
  if (crops) {
    const m = await box(page, f.mark);
    await page.screenshot({ path: `${out}/${f.name}-tl.png`, clip: { x: m.x - 16, y: m.y - 32, width: 120, height: 80 } });
    await page.screenshot({ path: `${out}/${f.name}-br.png`, clip: { x: m.x + m.w - 104, y: m.y + m.h - 48, width: 120, height: 80 } });
  }
  await page.close();
}

const only = process.env.ONLY;
try {
  for (const f of figures.filter((f) => !only || f.name === only)) await shoot(f, 1440, 1000, 1, `${f.name}-1440-dpr1`, true);
  if (!only) await shoot(figures[0], 390, 2400, 3, "services-390", false);
} finally {
  await browser.close();
}
