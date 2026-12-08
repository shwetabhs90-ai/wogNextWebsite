// The plate marks, shot for the art director: each section's figure at 1440 and 390 (2x), a 100 % crop of one
// plate's top-left and bottom-right edges at DPR 1 and 2, the hero's foot with the next section's head (one sheet
// of paper), and the same figure on the X-ray negative.
// Usage: node scripts/plate-shots.mjs <out-dir> [url]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const out = process.argv[2] ?? "../docs/shots/plate";
const url = process.argv[3] ?? "http://localhost:5481/";
mkdirSync(out, { recursive: true });

const figures = [
  { name: "services", sel: "#services .service" },
  { name: "how", sel: ".wl-card" },
  { name: "savings", sel: ".savings-figure .plate" },
  { name: "close", sel: ".cl-card" },
];

const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=metal"] });

async function open(width, height, dpr, path = "") {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr });
  await page.goto(new URL(path, url).href, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function shoot(page, sel, file, pad = 24) {
  // lazy figures (the work line) mount as they near view: bring the spot into view until the drawing is there
  await page.waitForFunction((sel) => {
    const el = document.querySelector(sel);
    if (el) el.scrollIntoView({ block: "center" });
    else document.querySelector("#how")?.scrollIntoView();
    return el && el.getBoundingClientRect().height > 200 && el.querySelector("svg, canvas, img");
  }, sel, { polling: 300, timeout: 15000 });
  const r = await page.evaluate(async (sel) => {
    const el = document.querySelector(sel);
    el.scrollIntoView({ block: "center" });
    await new Promise((f) => setTimeout(f, 1600));
    const b = el.getBoundingClientRect();
    return { x: b.left, y: b.top, w: b.width, h: b.height };
  }, sel);
  const vw = page.viewportSize();
  const x = Math.max(0, r.x - pad), y = Math.max(0, r.y - pad);
  await page.screenshot({ path: file, clip: { x, y, width: Math.min(vw.width - x, r.w + 2 * pad), height: Math.min(vw.height - y, r.h + 2 * pad) } });
}

try {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const page = await open(w, h, 2);
    for (const f of figures) await shoot(page, f.sel, `${out}/${f.name}-${w}.png`);
    // the hero's foot and the next section's head: the paper runs on
    const y = await page.evaluate(() => {
      const hero = document.querySelector(".hero").getBoundingClientRect();
      return hero.bottom + scrollY;
    });
    await page.evaluate((y) => scrollTo(0, Math.max(0, y - innerHeight / 2)), y);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${out}/hero-next-${w}.png` });
    await page.close();

    const nf = await open(w, h, 2, "/404.html");
    await shoot(nf, ".nf-card", `${out}/404-${w}.png`);
    await nf.close();
  }

  // 100 % crops of the savings plate's corners, DPR 1 and 2 (device pixels, not resampled)
  for (const dpr of [1, 2]) {
    const page = await open(1440, 900, dpr);
    const r = await page.evaluate(async () => {
      const el = document.querySelector(".savings-figure .plate");
      el.scrollIntoView({ block: "center" });
      await new Promise((f) => setTimeout(f, 1600));
      const b = el.getBoundingClientRect();
      return { x: b.left, y: b.top, w: b.width, h: b.height };
    });
    await page.screenshot({ path: `${out}/edge-tl-dpr${dpr}.png`, clip: { x: r.x - 24, y: r.y - 24, width: 160, height: 100 } });
    await page.screenshot({ path: `${out}/edge-br-dpr${dpr}.png`, clip: { x: r.x + r.w - 136, y: r.y + r.h - 76, width: 160, height: 100 } });
    await page.close();
  }

  // the negative: the same plate, inverted with the tokens
  const page = await open(1440, 900, 2);
  await page.evaluate(() => document.documentElement.setAttribute("data-negative", ""));
  await shoot(page, ".savings-figure .plate", `${out}/savings-1440-negative.png`);
  await shoot(page, "#services .service", `${out}/services-1440-negative.png`);
  await page.close();
} finally {
  await browser.close();
}
