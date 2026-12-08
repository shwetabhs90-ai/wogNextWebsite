// A section's arrival captured in real time: scroll toward it at reading speed (1 px/ms) until its
// moving part comes into view, stop there, and cut the screencast at exact milliseconds after that.
//   node scripts/arrival-strip.mjs <name> <arrival selector> <threshold> <crop selector> <ms list> [width]
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const [name, sel, threshold, cropSel, list, width = "1440"] = process.argv.slice(2);
const out = "../docs/shots/motion";
mkdirSync(out, { recursive: true });
const w = Number(width);
const h = w >= 1000 ? 900 : 844;
const b = await chromium.launch({ channel: "chrome" });
const ctx = await b.newContext({ viewport: { width: w, height: h } });
const p = await ctx.newPage();
await p.goto("http://localhost:5481/", { waitUntil: "networkidle" });
// Park the part just below the fold, and let the page settle.
await p.evaluate((s) => {
  const el = document.querySelector(s);
  scrollTo(0, el.getBoundingClientRect().top + scrollY - innerHeight + 20);
}, sel);
await p.waitForTimeout(1200);
// The moment it arrives, by the same rule the page uses.
await p.evaluate(
  ([s, t]) => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !window.__arrivedAt) window.__arrivedAt = performance.timeOrigin + performance.now();
      },
      { threshold: t },
    );
    io.observe(document.querySelector(s));
  },
  [sel, Number(threshold)],
);
const cdp = await ctx.newCDPSession(p);
const frames = [];
cdp.on("Page.screencastFrame", async (f) => {
  frames.push({ t: f.metadata.timestamp * 1000, data: f.data });
  await cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
});
await cdp.send("Page.startScreencast", { format: "png", maxWidth: w, maxHeight: h, everyNthFrame: 1 });
await p.mouse.move(w / 2, h / 2);
for (let i = 0; i < 200; i++) {
  if (await p.evaluate(() => !!window.__arrivedAt)) break;
  await p.mouse.wheel(0, 24);
  await p.waitForTimeout(24);
}
const t0 = await p.evaluate(() => window.__arrivedAt);
const ms = list.split(",").map(Number);
await p.waitForTimeout(Math.max(...ms) + 400);
const crop = await p.evaluate((s) => {
  const r = document.querySelector(s).getBoundingClientRect();
  return [Math.max(0, r.left - 16), Math.max(0, r.top - 16), Math.min(innerWidth, r.right + 16), Math.min(innerHeight, r.bottom + 16)].map(Math.round);
}, cropSel);
await cdp.send("Page.stopScreencast");
await b.close();
const files = [];
for (const m of ms) {
  const before = frames.filter((f) => f.t <= t0 + m + 8);
  const f = before.length ? before[before.length - 1] : frames[0];
  const file = `${out}/${name}-${w}-${String(m).padStart(4, "0")}.png`;
  writeFileSync(file, Buffer.from(f.data, "base64"));
  files.push(file);
}
console.log(`${frames.length} frames; arrived ${t0 ? "yes" : "NO"}`);
execFileSync("python3", ["-I", "-c", `
import sys, json
from PIL import Image, ImageDraw
box=tuple(json.loads(sys.argv[2])); fs=sys.argv[3:]
ims=[Image.open(f).convert("RGB").crop(box) for f in fs]
for f,i in zip(fs,ims): i.save(f)
s=min(1, 560/ims[0].width); ims=[i.resize((int(i.width*s), int(i.height*s))) for i in ims]
cols=min(len(ims),4); rows=(len(ims)+cols-1)//cols
W=max(i.width for i in ims); H=max(i.height for i in ims)+22
strip=Image.new("RGB",(cols*W+8*(cols-1), rows*H+8*(rows-1)),(255,255,255)); d=ImageDraw.Draw(strip)
for k,(f,i) in enumerate(zip(fs,ims)):
  x=(k%cols)*(W+8); y=(k//cols)*(H+8)
  strip.paste(i,(x,y+22)); d.text((x+4,y+4), str(int(f.split("-")[-1][:-4]))+" ms", fill=(60,60,60))
strip.save(sys.argv[1])
`, `${out}/${name}-${w}-strip.png`, JSON.stringify(crop), ...files]);
console.log(`${out}/${name}-${w}-strip.png`);
