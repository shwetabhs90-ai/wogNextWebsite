// What a first visit downloads, cache empty: 1440 at 2x and 390 at 3x, the first screen (load, no scroll) and the
// whole page (scrolled to the end), in bytes over the network, by kind.
// Usage: node scripts/weight.mjs [url]   (serve a build: npx vite preview --port 5490)
import { chromium } from "playwright-core";

const url = process.argv[2] ?? "http://localhost:4173/";
const browser = await chromium.launch({ channel: "chrome" });
const kb = (n) => (n / 1024).toFixed(1);
try {
  for (const [w, h, dpr, mobile] of [[1440, 900, 2, false], [390, 844, 3, true]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    const kinds = new Map();
    const files = new Map();
    let total = 0;
    cdp.on("Network.responseReceived", (e) => kinds.set(e.requestId, [e.type, e.response.url.split("/").pop().split("?")[0]]));
    cdp.on("Network.loadingFinished", (e) => {
      total += e.encodedDataLength;
      const [type, name] = kinds.get(e.requestId) ?? ["Other", "?"];
      files.set(`${type} ${name}`, (files.get(`${type} ${name}`) ?? 0) + e.encodedDataLength);
    });
    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForTimeout(1500);
    const first = total;
    for (let y = 0; y < 30; y++) {
      await page.mouse.wheel(0, h * 0.8);
      await page.waitForTimeout(250);
    }
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(1500);
    console.log(`${w} at ${dpr}x: first screen ${kb(first)} KB, whole page ${kb(total)} KB`);
    const grain = [...files].filter(([k]) => k.includes("paper-grain"));
    console.log(`  paper-grain: ${grain.map(([k, v]) => `${k} ${kb(v)} KB`).join(", ") || "not fetched"}`);
    await ctx.close();
  }
} finally {
  await browser.close();
}
