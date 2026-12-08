// Frame strips for motion review: freeze every animation at chosen moments and photograph them.
//   node scripts/frames.mjs <name> <setup> <times ms, comma list> [clip selector] [width]
// setup: "load" (the hero's opening), "section:<id>" (scroll a section in, then its arrival),
//        "scroll:<px list>" (scroll-linked: one frame per scroll position)
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";

const [name, setup, times, clip = "body", width = "1440"] = process.argv.slice(2);
const out = "../docs/shots/motion";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: Number(width), height: 900 } });
await p.goto("http://localhost:5481/", { waitUntil: "domcontentloaded" });
await p.evaluate(() => document.fonts.ready);
const freeze = (t) => p.evaluate((t) => { for (const a of document.getAnimations()) { if (a.timeline && a.timeline !== document.timeline) continue; a.pause(); a.currentTime = t; } }, t);
const files = [];
const box = async () => {
  const r = await p.evaluate((sel) => { const e = document.querySelector(sel); const r = e.getBoundingClientRect(); return { x: Math.max(0, r.x), y: Math.max(0, r.y), width: Math.min(r.width, innerWidth), height: Math.min(r.height, innerHeight - Math.max(0, r.y)) }; }, clip);
  return r;
};
if (setup === "load") {
  await p.waitForTimeout(100);
  for (const t of times.split(",").map(Number)) { await freeze(t); const f = `${out}/${name}-${t}.png`; await p.screenshot({ path: f, clip: clip === "body" ? undefined : await box() }); files.push(f); }
} else if (setup.startsWith("section:")) {
  const id = setup.slice(8);
  await p.evaluate((id) => { const el = document.getElementById(id) || document.querySelector(id); scrollTo(0, el.getBoundingClientRect().top + scrollY - 120); }, id);
  await p.waitForTimeout(250);
  for (const t of times.split(",").map(Number)) { await freeze(t); const f = `${out}/${name}-${t}.png`; await p.screenshot({ path: f, clip: clip === "body" ? undefined : await box() }); files.push(f); }
} else if (setup.startsWith("scroll:")) {
  await p.waitForTimeout(2600);
  for (const y of setup.slice(7).split(",").map(Number)) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(250); const f = `${out}/${name}-y${y}.png`; await p.screenshot({ path: f }); files.push(f); }
}
await b.close();
// One strip, frames side by side, each labelled with its time.
execFileSync("python3", ["-I", "-c", `
import sys
from PIL import Image, ImageDraw
fs=sys.argv[2:]; ims=[Image.open(f) for f in fs]
s=min(1, 480/ims[0].width); ims=[i.resize((int(i.width*s), int(i.height*s))) for i in ims]
W=sum(i.width for i in ims)+8*(len(ims)-1); H=max(i.height for i in ims)+22
strip=Image.new("RGB",(W,H),(243,242,238)); x=0; d=ImageDraw.Draw(strip)
for f,i in zip(fs,ims):
  strip.paste(i,(x,22)); d.text((x+4,4), f.split("-")[-1].replace(".png",""), fill=(80,80,80)); x+=i.width+8
strip.save(sys.argv[1])
`, `${out}/${name}-strip.png`, ...files]);
console.log(`${out}/${name}-strip.png`);
