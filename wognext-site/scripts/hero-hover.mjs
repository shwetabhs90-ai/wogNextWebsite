// Hero hover proofs at 1440 (2x): the fresco window with the cursor on Adam's forearm, wrist and fingers (100 %
// crops around the cursor), a leave strip, E1 (the call to action hovered) and E2 (the gap's cue).
//   node scripts/hero-hover.mjs
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const out = "../docs/shots/hero-v3";
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const dpr = Number(process.env.DPR || 2);
const tag = dpr === 2 ? "" : `-dpr${dpr}`;
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: dpr })).newPage();
await p.goto("http://localhost:5481/", { waitUntil: "networkidle" });
await p.waitForSelector(".hero[data-stage='ready']", { timeout: 12000 });
await p.waitForTimeout(600);
const gap = await p.locator(".gap-bridge").boundingBox();
const gx = gap.x + gap.width / 2, gy = gap.y + gap.height / 2;
const travel = await p.evaluate(() => document.querySelector(".creation-in").clientWidth * 0.0875);
const tipX = gx - travel - 12; // his fingertip, held back
const spots = { fingers: [tipX - 70, gy + 25], wrist: [tipX - 230, gy - 40], forearm: [tipX - 480, gy + 30] };
const crops = [];
for (const [name, [x, y]] of Object.entries(spots)) {
  await p.mouse.move(x, y, { steps: 8 });
  await p.waitForTimeout(700);
  const f = `${out}/hover-1440${tag}-${name}.png`;
  await p.screenshot({ path: f, clip: { x: x - 190, y: y - 130, width: 380, height: 260 } });
  crops.push(f, name);
}
// leave: from the wrist off the arm, frames as the loupe fades over 2 beats
await p.mouse.move(...spots.wrist, { steps: 4 });
await p.waitForTimeout(700);
const leave = [];
const [wx, wy] = spots.wrist;
await p.mouse.move(wx, wy - 220, { steps: 1 });
for (const ms of [0, 120, 240, 400]) {
  if (ms) await p.waitForTimeout(ms === 400 ? 160 : 120);
  const f = `${out}/hover-1440${tag}-leave-${ms}.png`;
  await p.screenshot({ path: f, clip: { x: wx - 190, y: wy - 130, width: 380, height: 260 } });
  leave.push(f, `leave +${ms} ms`);
}
// E1: the call to action hovered: both fingertips lean in, the robot's tip warms
await p.mouse.move(10, 890);
await p.waitForTimeout(500);
await p.screenshot({ path: `${out}/e1-1440${tag}-rest.png`, clip: { x: gx - 260, y: gy - 120, width: 520, height: 240 } });
const cta = await p.locator("#hero-cta").boundingBox();
await p.mouse.move(cta.x + cta.width / 2, cta.y + cta.height / 2, { steps: 4 });
await p.waitForTimeout(600);
await p.screenshot({ path: `${out}/e1-1440${tag}-cta.png`, clip: { x: gx - 260, y: gy - 120, width: 520, height: 240 } });
// E2: the gap's cue
await p.mouse.move(gx, gy, { steps: 4 });
await p.waitForTimeout(300);
await p.screenshot({ path: `${out}/e2-1440${tag}-gap.png`, clip: { x: gx - 260, y: gy - 120, width: 520, height: 240 } });
const cursor = await p.evaluate(([x, y]) => getComputedStyle(document.elementFromPoint(x, y)).cursor, [gx, gy]);
const grab = await p.evaluate(([x, y]) => getComputedStyle(document.elementFromPoint(x, y)).cursor, spots.fingers);
console.log(JSON.stringify({ gapCursor: cursor, handCursor: grab }));
await b.close();
execFileSync("python3", ["-I", "-c", `
import sys
from PIL import Image, ImageDraw
a=sys.argv[2:]; fs=a[0::2]; ls=a[1::2]
ims=[Image.open(f).convert("RGB") for f in fs]
W,H=ims[0].size; c=Image.new("RGB",(len(ims)*(W+10),H+30),"white"); d=ImageDraw.Draw(c)
for k,(im,l) in enumerate(zip(ims,ls)): d.text((k*(W+10)+6,6),l,fill=(0,0,0)); c.paste(im,(k*(W+10),28))
c.save(sys.argv[1])
`, `${out}/hover-1440${tag}-strip.png`, ...crops, ...leave]);
