// Scroll like a reader (wheel steps) until an element's top sits under the header, wait, and capture the
// viewport: did its counters arrive?   node scripts/arrival-shot.mjs <name> <width> <selector> [height]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const [name, width = "390", sel = ".savings-figure", height] = process.argv.slice(2);
const out = "../docs/shots/edit-1";
mkdirSync(out, { recursive: true });
const w = Number(width);
const h = Number(height || (w >= 1000 ? 900 : 844));
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
await p.goto("http://localhost:5481/", { waitUntil: "networkidle" });
await p.mouse.move(w / 2, h / 2);
for (let i = 0; i < 400; i++) {
  const top = await p.locator(sel).first().evaluate((el) => el.getBoundingClientRect().top);
  if (top < Number(process.env.STOP || 90)) break;
  await p.mouse.wheel(0, Math.min(120, top - 80));
  await p.waitForTimeout(60);
}
await p.waitForTimeout(Number(process.env.WAIT || 2000));
await p.screenshot({ path: `${out}/${name}-${w}.png` });
console.log(name, w, h);
await b.close();
