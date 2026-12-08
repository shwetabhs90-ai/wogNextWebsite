// The share picture (og:image): the hero's met state, composed as a poster from the live page.
// The page draws it with its own fonts, tokens, engraving and film, laid out by scripts/og-poster.mjs;
// this holds the film on the frame where the red reaches the fingertip.
// Usage: node scripts/og-image.mjs <master-dir> <site-dir> [url]
//   writes <master-dir>/og-image@2x.png (2400 x 1260) and <site-dir>/og-image.jpg (1200 x 630), the master
//   halved with Lanczos, which keeps the engraving's lines blacker than a 1x render
import { chromium } from "playwright-core";
import { mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { POSTER } from "./og-poster.mjs";

const out = process.argv[2] ?? "../art/og";
const site = process.argv[3] ?? "public/og";
const url = process.argv[4] ?? "https://wognext.unlocalhosted.com/";
const RED_AT_TIP = 5.7; // Hero.tsx: seconds into the film when its red reaches the tip

mkdirSync(out, { recursive: true });
mkdirSync(site, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
    await page.goto(url, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    // The hero plays its opening to READY, then waits for the visitor: press the button in the gap, as a
    // visitor would, and let the meeting play out and settle
    await page.waitForSelector(".hero[data-ready]", { timeout: 20000 });
    await page.evaluate(() => document.querySelector(".gap-bridge").click());
    await page.waitForTimeout(4500);
    await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
    await page.addStyleTag({ content: POSTER });
    // The canvas shows the poster while the film is paused, so the film keeps playing, slowed to a
    // crawl from the frame where the red reaches the tip
    await page.evaluate(async (t) => {
      const v = document.querySelector(".hero video");
      v.currentTime = t - 0.4;
      v.playbackRate = 1;
      await v.play();
      await new Promise((r) => {
        const watch = (_, meta) => (meta.mediaTime >= t ? r() : v.requestVideoFrameCallback(watch));
        v.requestVideoFrameCallback(watch);
      });
      v.playbackRate = 0.0625;
    }, RED_AT_TIP);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${out}/og-image@2x.png` });
    await page.close();
  }
} finally {
  await browser.close();
}
// Halved with Lanczos, then a JPEG: libjpeg-turbo's cjpeg at quality 90, full-resolution colour (4:4:4),
// progressive. At 85 the faintest paper grain went to flat 8 px blocks when stretched; 90 keeps it, at
// about 130 KB instead of the PNG's 645 KB.
const ppm = `${out}/og-image.ppm`;
execFileSync("python3", ["-I", "-c", `from PIL import Image
Image.open("${out}/og-image@2x.png").convert("RGB").resize((1200, 630), Image.LANCZOS).save("${ppm}")`]);
execFileSync("cjpeg", ["-quality", "90", "-sample", "1x1", "-optimize", "-progressive", "-outfile", `${site}/og-image.jpg`, ppm]);
rmSync(ppm);
