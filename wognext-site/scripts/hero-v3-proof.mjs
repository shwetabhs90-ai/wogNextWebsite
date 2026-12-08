// Hero v3's proofs at 1440: a drag strip, a fast fling, the keyboard bridge, frame times during the reach,
// and whether the WebGL loop stops while the machine waits.   node scripts/hero-v3-proof.mjs
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const out = "../docs/shots/hero-v3";
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = async () => {
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  // count the hands canvas's draws, to see the loop stop while nothing moves
  await p.addInitScript(() => {
    window.__draws = 0;
    const d = WebGLRenderingContext.prototype.drawArrays;
    WebGLRenderingContext.prototype.drawArrays = function (...a) { window.__draws++; return d.apply(this, a); };
  });
  await p.goto("http://localhost:5481/", { waitUntil: "networkidle" });
  await p.waitForSelector(".hero[data-stage='ready']", { timeout: 12000 });
  await p.waitForTimeout(500);
  return p;
};
const state = (p) => p.evaluate(() => ({ stage: document.querySelector(".hero").dataset.stage, after: document.querySelector(".hero").hasAttribute("data-after"), scrollY }));
const result = {};

// 1. Idle: the machine waits, nothing moves; the tip glow is CSS, so the canvas should not draw
{
  const p = await page(); // no pointer: the pointer light would rightly follow it on its spring
  await p.waitForTimeout(600);
  const before = await p.evaluate(() => window.__draws);
  await p.waitForTimeout(2000);
  const after = await p.evaluate(() => window.__draws);
  result.idleDrawsIn2s = after - before;
  await p.context().close();
}

// 2. Frame times during the reach: wheel steps through the runway, every rAF timed
{
  const p = await page();
  await p.mouse.move(720, 800);
  await p.evaluate(() => { window.__dts = []; let last = performance.now(); const f = (now) => { window.__dts.push(now - last); last = now; if (window.__dts.length < 400) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  for (let i = 0; i < 9; i++) { await p.mouse.wheel(0, 50); await p.waitForTimeout(120); }
  await p.waitForTimeout(600);
  const dts = await p.evaluate(() => window.__dts.slice(2));
  result.reach = { frames: dts.length, fps: +(dts.length / (dts.reduce((a, c) => a + c, 0) / 1000)).toFixed(1), over17: dts.filter((d) => d > 17.5).length, worst: Math.round(Math.max(...dts)) };
  result.reachEnd = await state(p);
  await p.context().close();
}

// 3. The drag: grab his hand, pull it to the gap
{
  const p = await page();
  const g = await p.locator(".reach-grab").boundingBox();
  const travel = await p.evaluate(() => document.querySelector(".creation-in").clientWidth * 0.0875);
  const x0 = g.x + g.width - travel - 30, y0 = g.y + g.height * 0.45;
  await p.mouse.move(x0, y0);
  await p.mouse.down();
  const shots = [];
  for (const [k, label] of [[0, "0"], [0.33, "33"], [0.66, "66"], [1.05, "contact"]]) {
    await p.mouse.move(x0 + travel * k, y0, { steps: 6 });
    await p.waitForTimeout(label === "contact" ? 120 : 450);
    const f = `${out}/drag-1440-${label}.png`;
    await p.screenshot({ path: f });
    shots.push(f, label);
  }
  await p.mouse.up();
  await p.waitForTimeout(1000);
  await p.screenshot({ path: `${out}/drag-1440-contact+1s.png` });
  shots.push(`${out}/drag-1440-contact+1s.png`, "contact+1s");
  result.drag = await state(p);
  execFileSync("python3", ["-I", "-c", `
import sys
from PIL import Image, ImageDraw
a=sys.argv[1:]; fs=a[0::2]; ls=a[1::2]
ims=[Image.open(f).convert("RGB").crop((300,300,1440,760)) for f in fs]
W,H=ims[0].size; c=Image.new("RGB",(W,len(ims)*(H+26)),"white"); d=ImageDraw.Draw(c)
for k,(im,l) in enumerate(zip(ims,ls)): d.text((6,k*(H+26)+6),"drag "+l,fill=(0,0,0)); c.paste(im,(0,k*(H+26)+24))
c.save("${out}/drag-1440-strip.png")
`, ...shots]);
  await p.context().close();
}

// 4. A fast fling past the hero: one big wheel, then back up: is the hero met?
{
  const p = await page();
  await p.mouse.move(720, 800);
  await p.mouse.wheel(0, 3000);
  await p.waitForTimeout(1500);
  const past = await state(p);
  await p.mouse.wheel(0, -3000);
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}/fling-1440-back.png` });
  result.fling = { past, back: await state(p) };
  await p.context().close();
}

// 5. The keyboard: Tab to the button in the gap, Enter
{
  const p = await page();
  let found = false;
  for (let i = 0; i < 30 && !found; i++) {
    await p.keyboard.press("Tab");
    found = await p.evaluate(() => document.activeElement?.classList.contains("gap-bridge"));
  }
  await p.screenshot({ path: `${out}/keyboard-1440-focus.png` });
  await p.keyboard.press("Enter");
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}/keyboard-1440-bridged.png` });
  result.keyboard = { focused: found, ...(await state(p)) };
  await p.context().close();
}
console.log(JSON.stringify(result, null, 1));
await b.close();
