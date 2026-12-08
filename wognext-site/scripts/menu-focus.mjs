// The phone menu by keyboard, at 390: does handing focus around move the page? Logs the scroll position and
// what is under the header at each step.
import { chromium } from "playwright-core";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto(process.argv[2] ?? "http://localhost:5481/", { waitUntil: "networkidle" });
await p.evaluate(() => scrollTo(0, 1200));
await p.waitForTimeout(400);
const at = async (label) => console.log(label.padEnd(26), await p.evaluate(() => {
  const el = document.elementFromPoint(195, 300);
  return `y ${Math.round(scrollY)} · focus ${document.activeElement?.className || document.activeElement?.tagName} · under ${(el?.textContent ?? "").trim().slice(0, 34)}`;
}));
await at("start");
// Tab from the top of the page's focus order (the header comes first)
await p.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
for (let i = 0; i < 4; i++) {
  await p.keyboard.press("Tab");
  await p.waitForTimeout(150);
  await at(`Tab ${i + 1}`);
  if (await p.evaluate(() => document.activeElement?.classList.contains("menu-btn"))) break;
}
await p.keyboard.press("Enter");
await p.waitForTimeout(600);
await at("Enter: open");
await p.keyboard.press("Tab");
await p.waitForTimeout(200);
await at("Tab into the panel");
await p.keyboard.press("Escape");
await p.waitForTimeout(600);
await at("Escape");
await b.close();
