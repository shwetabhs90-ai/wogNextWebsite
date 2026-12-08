// V1 at 1440 (2x): the thumb's focus ring, hover, a drag with the readouts keeping up, the double-click
// reset, and how many live regions the sliders add.   node scripts/slider-proof.mjs
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const out = "../docs/shots/edit-1";
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })).newPage();
await p.goto("http://localhost:5481/#savings", { waitUntil: "networkidle" });
await p.waitForTimeout(2500);
const range = p.locator(".range").first();
await range.scrollIntoViewIfNeeded();
const box = await p.locator(".sliders").boundingBox();
const clip = { x: box.x - 16, y: box.y - 16, width: box.width + 32, height: box.height + 32 };
// focus by keyboard
await range.focus();
await p.keyboard.press("ArrowRight");
await p.keyboard.press("ArrowLeft");
await p.screenshot({ path: `${out}/v1-focus.png`, clip });
// hover the thumb of the second slider
const r2 = await p.locator(".range").nth(1).boundingBox();
const v2 = await p.locator(".range").nth(1).evaluate((el) => (el.value - el.min) / (el.max - el.min));
const tx = r2.x + 7 + v2 * (r2.width - 14), ty = r2.y + r2.height / 2;
await p.mouse.move(tx, ty);
await p.waitForTimeout(300);
await p.screenshot({ path: `${out}/v1-hover.png`, clip });
const cursor = await p.evaluate(() => getComputedStyle(document.activeElement).cursor);
// drag it right, sample the readout's digit transform 150 ms after the move
const before = await p.locator(".readout .big-number").first().getAttribute("aria-label").catch(() => null);
await p.mouse.down();
await p.mouse.move(tx + 120, ty, { steps: 6 });
const sliding = await p.evaluate(() => Boolean(document.querySelector("[data-sliding]")));
const dur = await p.evaluate(() => getComputedStyle(document.querySelector(".readout .rolling-strip")).transitionDuration);
await p.waitForTimeout(150);
await p.screenshot({ path: `${out}/v1-drag-150ms.png`, clip: { x: box.x - 16, y: box.y - 16, width: box.width + 32, height: box.height + 380 } });
await p.mouse.up();
const after = await p.evaluate(() => [Boolean(document.querySelector("[data-sliding]")), document.querySelectorAll(".range")[1].value]);
// double-click resets it
await p.locator(".range").nth(1).dblclick({ position: { x: 20, y: 16 } });
await p.waitForTimeout(100);
const reset = await p.evaluate(() => document.querySelectorAll(".range")[1].value);
const live = await p.evaluate(() => [...document.querySelectorAll("#savings [aria-live], #savings output:not([aria-hidden]), #savings [role=status]")].map((e) => e.className || e.tagName));
console.log(JSON.stringify({ thumbCursorOnFocused: cursor, slidingWhileDragging: sliding, readoutRollDuringDrag: dur, afterDrag: after, valueAfterDoubleClick: reset, liveRegions: live, before }));
await b.close();
