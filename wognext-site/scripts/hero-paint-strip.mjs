// The painted arm, exactly timed: one fresh load per frame, each taken a set number of ms after the cursor
// enters the back of Adam's hand (enter) or, once he is painted, after it leaves (leave).
//   DPR=1|2 node scripts/hero-paint-strip.mjs
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const out = "../docs/shots/hero-v3";
mkdirSync(out, { recursive: true });
const dpr = Number(process.env.DPR || 2);
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const frames = [...[0, 125, 250, 375, 500, 625, 750].map((ms) => ["enter", ms]), ...[0, 125, 250, 375, 500, 625, 750, 875, 1000, 1125].map((ms) => ["leave", ms])];
const files = [];
for (const [phase, ms] of frames) {
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: dpr })).newPage();
  await p.goto("http://localhost:5481/", { waitUntil: "networkidle" });
  await p.waitForSelector(".hero[data-stage='ready']", { timeout: 15000 });
  await p.evaluate(() => document.querySelector(".gap-bridge").click());
  await p.waitForTimeout(3200);
  await p.mouse.move(700, 880); // the colour file loads on the first fine-pointer move: wait for it
  await p.waitForFunction(() => performance.getEntriesByType("resource").some((r) => r.name.includes("adam-arm-colour")), null, { timeout: 8000 });
  await p.waitForTimeout(400);
  const gap = await p.locator(".gap-bridge").boundingBox();
  const hand = [gap.x - 210, gap.y - 45];
  const clip = { x: 0, y: gap.y - 170, width: 760, height: 330 };
  await p.mouse.move(hand[0], hand[1]);
  if (phase === "leave") {
    await p.waitForTimeout(1000);
    await p.mouse.move(hand[0], hand[1] - 260);
  }
  // wait on the page's own frames from the move (the 150 ms grace before a leave counts in it)
  await p.evaluate(async (ms) => { const t0 = performance.now(); await new Promise((r) => { const k = (now) => (now - t0 >= ms - 8 ? r() : requestAnimationFrame(k)); requestAnimationFrame(k); }); }, ms);
  const f = `${out}/paintx-1440-dpr${dpr}-${phase}-${String(ms).padStart(4, "0")}.png`;
  await p.screenshot({ path: f, clip });
  files.push(f);
  await p.context().close();
}
await b.close();
execFileSync("python3", ["-I", "-c", `
import sys, os
from PIL import Image, ImageDraw
fs=sys.argv[2:]; ims=[Image.open(f).convert("RGB") for f in fs]
s=min(1, 380/ims[0].width); ims=[i.resize((int(i.width*s), int(i.height*s))) for i in ims]
cols=4; rows=(len(ims)+cols-1)//cols
W,H=ims[0].size; c=Image.new("RGB",(cols*(W+8),rows*(H+26)),"white"); d=ImageDraw.Draw(c)
for k,(im,f) in enumerate(zip(ims,fs)):
    n=os.path.basename(f)[:-4].split("-"); x=(k%cols)*(W+8); y=(k//cols)*(H+26); d.text((x+4,y+5),n[-2]+" +"+str(int(n[-1]))+" ms",fill=(0,0,0)); c.paste(im,(x,y+22))
c.save(sys.argv[1])
`, `${out}/paint-1440-dpr${dpr}-strip.png`, ...files]);
console.log(`${out}/paint-1440-dpr${dpr}-strip.png`);
