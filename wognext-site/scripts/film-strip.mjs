// The hero's opening captured in real time with the browser's own screencast (a frame per paint,
// timestamped), then cut at exact milliseconds after the timeline's start.
//   node scripts/film-strip.mjs <name> <width> [ms list] [reduced]
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const [name, width = "1440", list = "0,500,1500,2000,3250,4500,4750,5750,6250", reduced] = process.argv.slice(2);
const out = "../docs/shots/hero-story";
mkdirSync(out, { recursive: true });
const w = Number(width);
const h = w >= 1000 ? 900 : 844;
// the real GPU (Metal), so the WebGL drawings render at their true pace
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: reduced ? "reduce" : "no-preference" });
const p = await ctx.newPage();
const cdp = await ctx.newCDPSession(p);
const frames = [];
cdp.on("Page.screencastFrame", async (f) => {
  frames.push({ t: f.metadata.timestamp * 1000, data: f.data });
  await cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
});
await cdp.send("Page.startScreencast", { format: "png", maxWidth: w, maxHeight: h, everyNthFrame: 1 });
await p.goto("http://localhost:5481/", { waitUntil: "domcontentloaded" });
await p.waitForTimeout(7500);
const t0 = await p.evaluate(() => performance.timeOrigin + (window.__heroT0 ?? 0));
await cdp.send("Page.stopScreencast");
await b.close();
const files = [];
for (const ms of list.split(",").map(Number)) {
  const target = t0 + ms;
  // the frame on screen at that moment: the last one painted at or before it
  const before = frames.filter((f) => f.t <= target + 8);
  // at 0 ms nothing may have painted yet: take the first frame painted after the start
  const f = ms === 0 ? frames.find((x) => x.t >= target) ?? frames[0] : before.length ? before[before.length - 1] : frames[0];
  const file = `${out}/${name}-${w}-${String(ms).padStart(4, "0")}.png`;
  writeFileSync(file, Buffer.from(f.data, "base64"));
  files.push(file);
}
console.log(`${frames.length} frames over ${((frames.at(-1).t - frames[0].t) / 1000).toFixed(2)} s`);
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
