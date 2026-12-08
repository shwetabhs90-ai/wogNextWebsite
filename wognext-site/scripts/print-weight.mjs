// Does the print stand-in cost a phone anything? A 390 load, no scrolling: every image and media file
// fetched. Then Chrome's print to PDF of the same page, to check the hero's still pictures still print.
// Usage: node scripts/print-weight.mjs <out.pdf> [url]
import { chromium } from "playwright-core";

const [out, url = "http://localhost:5481/"] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const got = [];
  page.on("request", (r) => {
    if (["image", "media"].includes(r.resourceType())) got.push(r.url().split("/").pop().split("?")[0]);
  });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  console.log("phone load fetched:", got.join(", "));
  const before = got.length;
  await page.pdf({ path: out, preferCSSPageSize: true });
  console.log("fetched for the print:", got.slice(before).join(", ") || "(nothing new)");
} finally {
  await browser.close();
}
