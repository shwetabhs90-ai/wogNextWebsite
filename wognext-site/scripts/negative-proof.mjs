// EE2 at 1440: the X-ray negative, the whole page (every section legible?), the wipe from the hands, and
// back to paper.   node scripts/negative-proof.mjs
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const out = "../docs/shots/eggs";
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errors = [];
p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await p.goto("http://localhost:5481/", { waitUntil: "networkidle" });
await p.waitForSelector(".hero[data-stage='ready']", { timeout: 15000 });
await p.evaluate(() => document.querySelector(".gap-bridge").click()); // met, so the hero is in its final look
await p.waitForTimeout(3200);
await p.mouse.click(1400, 880); // focus the page, not a field
await p.keyboard.press("Shift+X");
await p.waitForTimeout(120);
await p.screenshot({ path: `${out}/negative-1440-wipe-120ms.png` });
await p.waitForTimeout(130);
await p.screenshot({ path: `${out}/negative-1440-wipe-250ms.png` });
await p.waitForTimeout(700);
await p.screenshot({ path: `${out}/negative-1440-hero.png` });
await p.screenshot({ path: `${out}/negative-1440-page.png`, fullPage: true });
await p.keyboard.press("Escape");
await p.waitForTimeout(900);
await p.screenshot({ path: `${out}/negative-1440-back.png` });
// typing "xray" also works
for (const k of "xray") await p.keyboard.press(k);
await p.waitForTimeout(900);
const typed = await p.evaluate(() => document.documentElement.hasAttribute("data-negative"));
console.log(JSON.stringify({ typedXray: typed, errors }));
await b.close();
