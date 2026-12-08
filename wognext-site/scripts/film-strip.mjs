// The hero's opening as a frame strip, each frame a direct screenshot taken at an exact moment on the
// page's own clock (ms after the timeline's start), one fresh load per frame. (A screencast was tried:
// it drops frames while the whole hero repaints during the wave, so its strips showed stale frames.)
//   node scripts/film-strip.mjs <name> <width> [ms list] [reduced]
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const [name, width = "1440", list = "0,250,500,1000,1500,2500,3250,3437,3625,4250", reduced] = process.argv.slice(2);
const out = "../docs/shots/hero-story";
mkdirSync(out, { recursive: true });
const w = Number(width);
const h = w >= 1000 ? 900 : 844;
// the real GPU (Metal), so the WebGL drawing runs at its true pace
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const files = [];
for (const ms of list.split(",").map(Number)) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: reduced ? "reduce" : "no-preference" });
  const p = await ctx.newPage();
  await p.goto("http://localhost:5481/", { waitUntil: "domcontentloaded" });
  const at = await p.evaluate(async (ms) => {
    const until = performance.now() + 8000; // a broken page must not hang the capture
    await new Promise((r, no) => { const k = () => (window.__heroT0 || document.querySelector(".hero[data-still]") ? r() : performance.now() > until ? no(new Error("the hero's clock never started")) : setTimeout(k, 2)); k(); });
    const t0 = window.__heroT0 ?? performance.now();
    await new Promise((r) => { const k = (now) => (now - t0 >= ms - 8 ? r() : requestAnimationFrame(k)); requestAnimationFrame(k); });
    return Math.round(performance.now() - t0);
  }, ms);
  const file = `${out}/${name}-${w}-${String(ms).padStart(4, "0")}.png`;
  await p.screenshot({ path: file });
  if (Math.abs(at - ms) > 20) console.log(`  ${ms} ms taken at ${at} ms`);
  files.push(file);
  await ctx.close();
}
await b.close();
execFileSync("python3", ["-I", "-c", `
import sys
from PIL import Image, ImageDraw
fs=sys.argv[2:]; ims=[Image.open(f).convert("RGB") for f in fs]
s=min(1, 420/ims[0].width); ims=[i.resize((int(i.width*s), int(i.height*s))) for i in ims]
cols=min(len(ims),5); rows=(len(ims)+cols-1)//cols
W=max(i.width for i in ims); H=max(i.height for i in ims)+22
strip=Image.new("RGB",(cols*W+8*(cols-1), rows*H+8*(rows-1)),(243,242,238)); d=ImageDraw.Draw(strip)
for k,(f,i) in enumerate(zip(fs,ims)):
  x=(k%cols)*(W+8); y=(k//cols)*(H+8)
  strip.paste(i,(x,y+22)); d.text((x+4,y+4), str(int(f.split("-")[-1][:-4]))+" ms", fill=(60,60,60))
strip.save(sys.argv[1])
`, `${out}/${name}-${w}-strip.png`, ...files]);
console.log(`${out}/${name}-${w}-strip.png`);
