// The painted arm (hover) at 1440: frames from entering Adam's wrist until he is fully painted, the painted
// arm at page scale, then the burin re-engraving him after the cursor leaves.
//   DPR=1|2 node scripts/hero-paint.mjs
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const out = "../docs/shots/hero-v3";
mkdirSync(out, { recursive: true });
const dpr = Number(process.env.DPR || 2);
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: dpr })).newPage();
await p.goto("http://localhost:5481/", { waitUntil: "networkidle" });
await p.waitForSelector(".hero[data-stage='ready']", { timeout: 15000 });
await p.evaluate(() => document.querySelector(".gap-bridge").click()); // met: Adam at his contact pose
await p.waitForTimeout(3200);
await p.mouse.move(700, 880); // off him: the colour file loads on the first fine-pointer move
await p.waitForTimeout(600);
const gap = await p.locator(".gap-bridge").boundingBox();
const wrist = [gap.x - 210, gap.y - 45]; // the back of the hand, just past the wrist
const clip = { x: 0, y: gap.y - 170, width: 760, height: 330 };
const shots = [];
const shoot = async (label) => {
  const f = `${out}/paint-1440-dpr${dpr}-${label}.png`;
  await p.screenshot({ path: f, clip });
  shots.push(f);
};
const t0 = await p.evaluate(() => performance.now());
await p.mouse.move(wrist[0], wrist[1], { steps: 3 });
for (let i = 0; i < 7; i++) {
  const ms = Math.round((await p.evaluate(() => performance.now())) - t0);
  await shoot(`enter-${String(ms).padStart(4, "0")}`);
  await p.waitForTimeout(90);
}
await p.waitForTimeout(400);
await p.screenshot({ path: `${out}/paint-1440-dpr${dpr}-held-page.png` });
// leave
await p.mouse.move(wrist[0], wrist[1] - 260, { steps: 2 });
const t1 = await p.evaluate(() => performance.now());
for (let i = 0; i < 9; i++) {
  const ms = Math.round((await p.evaluate(() => performance.now())) - t1);
  await shoot(`leave-${String(ms).padStart(4, "0")}`);
  await p.waitForTimeout(100);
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
    x=(k%cols)*(W+8); y=(k//cols)*(H+26); d.text((x+4,y+5),os.path.basename(f).split("-",3)[3][:-4].replace("-"," +")+" ms",fill=(0,0,0)); c.paste(im,(x,y+22))
c.save(sys.argv[1])
`, `${out}/paint-1440-dpr${dpr}-strip.png`, ...shots]);
console.log(`${out}/paint-1440-dpr${dpr}-strip.png`);
