// Adam's engraving at 100 %: the page at a width and DPR, an exact moment on the hero's clock, and his
// box cropped in device pixels.
//   node scripts/adam-shot.mjs <name> <width> <dpr> <ms> [reduced]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const [name, width = "1440", dpr = "2", ms = "7500", reduced] = process.argv.slice(2);
const out = "../docs/shots/edit-1";
mkdirSync(out, { recursive: true });
const w = Number(width);
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const ctx = await b.newContext({ viewport: { width: w, height: w >= 1000 ? 900 : 844 }, deviceScaleFactor: Number(dpr), reducedMotion: reduced ? "reduce" : "no-preference" });
const p = await ctx.newPage();
await p.goto("http://localhost:5481/", { waitUntil: "domcontentloaded" });
await p.evaluate(async (ms) => {
  const until = performance.now() + 8000;
  await new Promise((r, no) => { const k = () => (window.__heroT0 || document.querySelector(".hero[data-still]") ? r() : performance.now() > until ? no(new Error("the hero's clock never started")) : setTimeout(k, 2)); k(); });
  const t0 = window.__heroT0 ?? performance.now();
  await new Promise((r) => { const k = (now) => (now - t0 >= ms - 8 ? r() : requestAnimationFrame(k)); requestAnimationFrame(k); });
}, Number(ms));
await p.screenshot({ path: `${out}/${name}-${w}.png` });
const box = await p.locator(".engraved").boundingBox();
await p.screenshot({ path: `${out}/${name}-${w}-adam.png`, clip: { x: box.x - 8, y: box.y - 8, width: box.width + 16, height: box.height + 16 } });
console.log(name, w, JSON.stringify(box));
await b.close();
