// The cursor as the bridge: frames with the cursor near the gap and in it, after the meeting has played.
//   node scripts/hero-cursor.mjs [width]
import { chromium } from "playwright-core";
const w = Number(process.argv[2] || 1440);
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await (await b.newContext({ viewport: { width: w, height: w > 1000 ? 900 : 844 }, deviceScaleFactor: 2 })).newPage();
await p.goto("http://localhost:5481/", { waitUntil: "domcontentloaded" });
await p.waitForTimeout(7000);
// the gap: halfway between the robot's resting tip and Adam's, read from the page
const gap = await p.evaluate(() => {
  const band = document.querySelector(".creation-in"), css = getComputedStyle(band), n = (k) => parseFloat(css.getPropertyValue(k));
  const f = document.querySelector(".creation-film .film").getBoundingClientRect();
  const a = document.querySelector(".creation-adam .hand-scroll").getBoundingClientRect();
  return { x: (f.left + n("--robot-reach-x") * f.width + a.left + n("--hand-tip-x") * a.width) / 2, y: f.top + n("--robot-tip-y") * f.height };
});
const shots = [["far", gap.x - 420, gap.y + 140], ["near", gap.x - 120, gap.y + 60], ["gap", gap.x, gap.y]];
for (const [name, x, y] of shots) {
  await p.mouse.move(x, y, { steps: 12 });
  await p.waitForTimeout(700);
  await p.screenshot({ path: `../docs/shots/hero-story/cursor-${name}-${w}.png`, clip: { x: gap.x - 360, y: gap.y - 170, width: 720, height: 340 } });
}
console.log(JSON.stringify(gap));
await b.close();
