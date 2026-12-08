// The contact wave as a frame strip, each frame at an exact offset after contact (v3: the visitor makes
// contact, here with the button in the gap), one fresh load per frame.
//   node scripts/wave-strip.mjs <name> <width> [ms after contact, list] [dpr]
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const [name, width = "1440", list = "0,125,250,375,500,625,750,875,1000,1250,1500,2000,2500", dpr = "1"] = process.argv.slice(2);
const out = "../docs/shots/hero-story";
mkdirSync(out, { recursive: true });
const w = Number(width);
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const files = [];
for (const ms of list.split(",").map(Number)) {
  const ctx = await b.newContext({ viewport: { width: w, height: w >= 1000 ? 900 : 844 }, deviceScaleFactor: Number(dpr) });
  const p = await ctx.newPage();
  await p.goto("http://localhost:5481/", { waitUntil: "networkidle" });
  await p.waitForSelector(".hero[data-stage='ready']", { timeout: 12000 });
  await p.waitForTimeout(300);
  await p.evaluate(async (ms) => {
    const hero = document.querySelector(".hero");
    document.querySelector(".gap-bridge").click();
    const t0 = await new Promise((r) => { const k = (now) => (["contact", "settle"].includes(hero.dataset.stage) ? r(now) : requestAnimationFrame(k)); requestAnimationFrame(k); });
    await new Promise((r) => { const k = (now) => (now - t0 >= ms - 8 ? r() : requestAnimationFrame(k)); requestAnimationFrame(k); });
  }, ms);
  const file = `${out}/${name}-${w}-c${String(ms).padStart(4, "0")}.png`;
  await p.screenshot({ path: file });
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
W,H=ims[0].size; c=Image.new("RGB",(cols*(W+8),rows*(H+28)),"white"); d=ImageDraw.Draw(c)
for k,(im,f) in enumerate(zip(ims,fs)):
    x=(k%cols)*(W+8); y=(k//cols)*(H+28); d.text((x+4,y+6),"contact +"+str(int(f.rsplit("-c",1)[1][:4]))+" ms",fill=(0,0,0)); c.paste(im,(x,y+24))
c.save(sys.argv[1])
`, `${out}/${name}-${w}-strip.png`, ...files]);
console.log(`${out}/${name}-${w}-strip.png`);
