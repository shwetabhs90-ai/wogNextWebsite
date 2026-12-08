// The A4 print proof: Chrome's own print to PDF (print media, A4 from the page's @page rule), with the
// visitor's calculator moved off its defaults first, so the PDF shows their own figures.
// Usage: node scripts/print-proof.mjs <out.pdf> [url]
import { chromium } from "playwright-core";

const [out = "../docs/shots/print/wognext-a4.pdf", url = "http://localhost:5481/"] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  // A visitor's own figures: move the first slider up three steps
  const range = page.locator("#savings input[type=range]").first();
  if (await range.count()) {
    await range.focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  }
  // A reader who scrolled the page: the figures load as they near view
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 600) {
    await page.evaluate((y) => scrollTo(0, y), y);
    await page.waitForTimeout(250);
  }
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(1500);
  await page.pdf({ path: out, preferCSSPageSize: true, printBackground: false });
} finally {
  await browser.close();
}
