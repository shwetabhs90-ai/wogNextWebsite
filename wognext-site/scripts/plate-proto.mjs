// The plate mark's two prototypes (FIG. 404 and Services), shot for the art director: 1440 at DPR 1 and 2, 390 at
// DPR 3, the X-ray negative, and print (print media in the browser, and a PDF of the 404). Each also gets a 100 %
// crop of the plate's top-left and bottom-right corners at DPR 1.
// Usage: node scripts/plate-proto.mjs <out-dir> [url]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const out = process.argv[2] ?? "../docs/shots/plate/proto";
const url = process.argv[3] ?? "http://localhost:5481/";
mkdirSync(out, { recursive: true });

const targets = [
  { name: "404", path: "/404.html", sel: ".nf-card", mark: ".nf-card > .pc" },
  { name: "services", path: "/", sel: "#services .plates", mark: "#services .fig-art" },
];
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=metal"] });

async function shot(t, { w, h, dpr, mode = "", file }) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: w < 640, hasTouch: w < 640 });
  if (mode === "print") await page.emulateMedia({ media: "print" });
  await page.goto(new URL(t.path, url).href, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  if (mode === "negative") await page.evaluate(() => document.documentElement.setAttribute("data-negative", ""));
  const r = await page.evaluate(async (sel) => {
    const el = document.querySelector(sel);
    el.scrollIntoView({ block: "start" });
    scrollBy(0, -40);
    await new Promise((f) => setTimeout(f, 1800));
    const b = el.getBoundingClientRect();
    return { x: b.left, y: b.top, w: b.width, h: b.height };
  }, t.sel);
  const x = Math.max(0, r.x - 24), y = Math.max(0, r.y - 24);
  await page.screenshot({ path: `${out}/${file}.png`, clip: { x, y, width: Math.min(w - x, r.w + 48), height: Math.min(h - y, r.h + 48) } });
  if (dpr === 1 && !mode && w > 640) {
    const m = await page.evaluate((sel) => {
      const b = document.querySelector(sel).getBoundingClientRect();
      return { x: b.left, y: b.top, w: b.width, h: b.height };
    }, t.mark);
    await page.screenshot({ path: `${out}/${t.name}-edge-tl-dpr1.png`, clip: { x: m.x - 16, y: m.y - 32, width: 120, height: 80 } });
    await page.screenshot({ path: `${out}/${t.name}-edge-br-dpr1.png`, clip: { x: m.x + m.w - 104, y: m.y + m.h - 48, width: 120, height: 80 } });
  }
  if (mode === "print" && t.name === "404") await page.pdf({ path: `${out}/404-print.pdf` });
  await page.close();
}

try {
  for (const t of targets) {
    await shot(t, { w: 1440, h: 1000, dpr: 1, file: `${t.name}-1440-dpr1` });
    await shot(t, { w: 1440, h: 1000, dpr: 2, file: `${t.name}-1440-dpr2` });
    await shot(t, { w: 390, h: 1600, dpr: 3, file: `${t.name}-390` });
    await shot(t, { w: 1440, h: 1000, dpr: 2, mode: "negative", file: `${t.name}-1440-negative` });
    await shot(t, { w: 1440, h: 1000, dpr: 1, mode: "print", file: `${t.name}-1440-print` });
  }
} finally {
  await browser.close();
}
