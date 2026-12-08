// Hero v3 by scroll position: waits until the machine is ready, then scrolls like a reader (wheel steps) to
// each runway progress p and captures the frame; at contact also +250 ms and +1 s.
//   node scripts/hero-scroll-strip.mjs <name> <width> [p list, e.g. 0,0.15,0.3,0.45,contact,1]
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const [name, width = "1440", list = "0,0.15,0.3,0.45,contact,1"] = process.argv.slice(2);
const out = "../docs/shots/hero-v3";
mkdirSync(out, { recursive: true });
const w = Number(width);
const h = Number(process.env.H || (w >= 1000 ? 900 : 844));
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })).newPage();
await p.goto("http://localhost:5481/", { waitUntil: "networkidle" });
await p.waitForSelector(".hero[data-stage='ready']", { timeout: 12000 });
await p.waitForTimeout(400);
await p.mouse.move(w / 2, h * 0.8);
// the runway in px: pinned, 60 % of the viewport's height; else the hero scrolling out (contact at 35 %)
const geo = await p.evaluate(() => {
  const pin = document.querySelector(".hero-runway")?.hasAttribute("data-pin");
  const hero = document.querySelector(".hero");
  // phones: the reach is the hero's own runway (data-run), and contact comes at p 0.75 here as on desktop
  return { pin, run: pin ? 0.6 * innerHeight : Number(document.querySelector(".hero-runway").dataset.run || 150) / 0.75 };
});
const scrollTo = async (y) => {
  for (let i = 0; i < 200; i++) {
    const now = await p.evaluate(() => scrollY);
    const d = y - now;
    if (Math.abs(d) < 2) break;
    await p.mouse.wheel(0, Math.sign(d) * Math.min(60, Math.abs(d)));
    await p.waitForTimeout(30);
  }
};
const files = [];
const shot = async (label) => {
  const f = `${out}/${name}-${w}x${h}-${label}.png`;
  await p.screenshot({ path: f });
  files.push([f, label]);
};
for (const item of list.split(",")) {
  if (item === "contact") {
    await scrollTo(0.76 * geo.run);
    await p.waitForSelector(".hero[data-stage='contact'], .hero[data-stage='settle']", { timeout: 4000 });
    await shot("contact");
    await p.waitForTimeout(250);
    await shot("contact+250ms");
    await p.waitForTimeout(750);
    await shot("contact+1s");
  } else {
    await scrollTo(Number(item) * geo.run);
    await p.waitForTimeout(700); // the reach's spring settles
    await shot(`p${item}`);
  }
}
console.log(JSON.stringify(geo));
await b.close();
execFileSync("python3", ["-I", "-c", `
import sys
from PIL import Image, ImageDraw
args=sys.argv[1:]; fs=args[0::2]; labels=args[1::2]
ims=[Image.open(f).convert("RGB") for f in fs]
s=min(1, 480/ims[0].width); ims=[i.resize((int(i.width*s), int(i.height*s))) for i in ims]
cols=min(len(ims),4); rows=(len(ims)+cols-1)//cols
W,H=ims[0].size; c=Image.new("RGB",(cols*(W+8),rows*(H+28)),"white"); d=ImageDraw.Draw(c)
for k,(im,l) in enumerate(zip(ims,labels)):
    x=(k%cols)*(W+8); y=(k//cols)*(H+28); d.text((x+4,y+6),l,fill=(0,0,0)); c.paste(im,(x,y+24))
c.save(sys.argv[1].rsplit("-",1)[0]+"-strip.png")
`, ...files.flat()]);
