// A look at the console plate: its %c segments laid out as the console lays them out (inline, pre).
import { chromium } from "playwright-core";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 900, height: 200 }, deviceScaleFactor: 2 });
let args = null;
p.on("console", async (m) => {
  if (m.text().includes("WOGNEXT")) args = await Promise.all(m.args().map((a) => a.jsonValue()));
});
await p.goto("http://localhost:5481/", { waitUntil: "networkidle" });
await p.waitForTimeout(300);
await p.setContent("<body style='margin:16px;background:#fff'><div id=c style='font: 11px/1.5 monospace; white-space: pre'></div></body>");
await p.evaluate(([fmt, ...styles]) => {
  const parts = fmt.split("%c").slice(1);
  const c = document.getElementById("c");
  parts.forEach((t, i) => {
    const s = document.createElement("span");
    s.style.cssText = styles[i];
    s.textContent = t;
    c.append(s);
  });
}, args);
await p.screenshot({ path: process.argv[2], clip: { x: 0, y: 0, width: 640, height: 110 } });
await b.close();
