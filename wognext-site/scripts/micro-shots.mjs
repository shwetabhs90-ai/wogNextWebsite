// Micro-interactions (docs/MICRO.md), shot before and after at 1440 and 390, 2x.
// Each scenario returns labelled frames, each clipped to the part that moves; a contact sheet puts the
// before rows over the after rows.
// Usage: [MICRO_FRAMES=<dir>] node scripts/micro-shots.mjs <item> <out-dir> [before-url] [after-url]
//   before: a build of the commit before the change; after: the dev server
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const [item, out = "../docs/shots/micro", before = "http://localhost:5493/", after = "http://localhost:5481/"] = process.argv.slice(2);
const sizes = [
  { name: "1440", width: 1440, height: 900 },
  { name: "390", width: 390, height: 844 },
];

const wait = (page, ms) => page.waitForTimeout(ms);
const box = (page, sel, pad = 16) =>
  page.evaluate(
    ([sel, pad]) => {
      const r = document.querySelector(sel).getBoundingClientRect();
      const x = Math.max(0, r.left - pad);
      const y = Math.max(0, r.top - pad);
      return { x, y, width: Math.min(innerWidth - x, r.width + 2 * pad), height: Math.min(innerHeight - y, r.height + 2 * pad) };
    },
    [sel, pad],
  );
const center = (page, sel) => page.evaluate((sel) => document.querySelector(sel).scrollIntoView({ block: "center", behavior: "instant" }), sel);

/* CSS motion slowed for these scenarios (timers and page code are not) */
const SLOW = { b1: 4, b2: 4, b3: 2, b4: 4, q1: 4 };

/* Each scenario: (page, snap) where snap(label, clip?) records one frame */
const SCENARIOS = {
  // B1: the calculator's hand-over. The trace should play where it can be seen.
  async b1(page, snap, size) {
    await center(page, "#savings .btn-main");
    await wait(page, 400);
    const phone = size.width < 700;
    await page.click("#savings .btn-main");
    if (phone) {
      await wait(page, 60);
      await snap("just after the jump: field 01, the lines below");
      await wait(page, 4000); // a phone reader takes a moment (1 s of motion at 1/4) before scrolling down
      await center(page, ".brief-lines");
    }
    const t1 = Date.now();
    const clip = await box(page, ".brief-lines", 40);
    for (const ms of [0, 500, 1100, 1700, 2300, 3600]) {
      const dt = ms - (Date.now() - t1);
      if (dt > 0) await wait(page, dt);
      await snap(`${phone ? "scrolled to the message" : "after the jump"} +${Date.now() - t1} ms (motion 1/4)`, clip);
    }
    if (!phone) await snap("the jump, whole screen");
  },
  // B3: the first send of an empty brief (Gmail, which opens a tab) draws line 01 red and focuses it;
  // the second goes through
  async b3(page, snap) {
    await page.evaluate(() => document.querySelector(".brief").scrollIntoView({ block: "start", behavior: "instant" }));
    await page.evaluate(() => scrollBy(0, -24));
    await page.mouse.move(0, 0);
    await wait(page, 300);
    const clip = await box(page, ".brief", 8);
    const tabs = [];
    page.context().on("page", (p) => tabs.push(p));
    const sent = () => page.evaluate(() => document.querySelector(".contact-note").dataset.sent === "true");
    await snap("empty", clip);
    await page.click(".brief-alt >> nth=0");
    await wait(page, 120);
    await snap(`1st send: ${(await sent()) ? "sent blank" : "held"}`, clip);
    await wait(page, 500);
    await snap("+0.6 s", clip);
    await wait(page, 1300);
    await snap("+1.9 s", clip);
    await page.click(".brief-alt >> nth=0");
    await wait(page, 800);
    await snap(`2nd send: ${(await sent()) ? "sent" : "held"}`, clip);
    for (const t of tabs) await t.close();
  },
  // B2: the focus line draws from the left; a filled field's number stays ink
  async b2(page, snap) {
    await page.evaluate(() => document.querySelector(".brief").scrollIntoView({ block: "start", behavior: "instant" }));
    await page.evaluate(() => scrollBy(0, -24));
    await page.mouse.move(0, 0);
    await wait(page, 300);
    const clip = await box(page, ".brief-pair", 24);
    await snap("rest", clip);
    await page.click(".brief input[autocomplete=name]");
    for (const ms of [120, 450, 1100]) {
      await wait(page, ms === 120 ? 120 : ms === 450 ? 330 : 650);
      await snap(`01 focused +${ms} ms (1/4)`, clip);
    }
    await page.keyboard.type("Asha Rao");
    await page.click(".brief input[autocomplete=organization]");
    await wait(page, 300);
    await snap("02 focused +300 ms (1/4)", clip);
    await wait(page, 1200);
    await snap("02 focused, 01 filled", clip);
    await page.click(".brief .tick >> nth=0");
    await page.mouse.move(0, 0);
    await wait(page, 1500);
    await snap("both filled, focus on 03", await box(page, ".brief", 8));
  },
  // B4: the copy tick (and nothing moves beside it), the tick box press, the sent note's fade
  async b4(page, snap) {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await center(page, ".contact-address");
    await page.mouse.move(0, 0);
    await wait(page, 300);
    const clip = await box(page, ".contact-address", 16);
    const widths = () => page.evaluate(() => Math.round(document.querySelector(".copy-link").getBoundingClientRect().width));
    const w0 = await widths();
    await snap(`copy: rest, ${w0} px wide`, clip);
    await page.click(".copy-link");
    await page.mouse.move(0, 0);
    await wait(page, 200);
    await snap(`+0.2 s (1/4), ${await widths()} px`, clip);
    await wait(page, 600);
    await snap(`+0.8 s (1/4), ${await widths()} px`, clip);
    await page.evaluate(() => document.querySelector(".brief .tick").scrollIntoView({ block: "center", behavior: "instant" }));
    await wait(page, 200);
    const tick = await box(page, ".brief .tick", 12);
    await snap("box: rest", tick);
    await page.mouse.move(tick.x + 20, tick.y + tick.height / 2);
    await page.mouse.down();
    await wait(page, 600);
    await snap("box: held down", tick);
    await page.mouse.up();
    await page.mouse.move(0, 0);
    await page.fill(".brief input[autocomplete=name]", "Asha Rao");
    await page.evaluate(() => document.querySelector(".contact-note").scrollIntoView({ block: "center", behavior: "instant" }));
    await wait(page, 200);
    const note = await box(page, ".brief-send", 16);
    const noteClip = { ...note, height: note.height + 70 };
    await snap("note: rest", noteClip);
    const tabs = [];
    page.context().on("page", (p) => tabs.push(p));
    await page.click(".brief-alt >> nth=0");
    await page.mouse.move(0, 0);
    await wait(page, 100);
    await snap("sent +0.1 s (1/4)", noteClip);
    await wait(page, 400);
    await snap("+0.5 s (1/4)", noteClip);
    await wait(page, 1200);
    await snap("+1.7 s", noteClip);
    for (const t of tabs) await t.close();
  },
  // B5: the ruled message grows a rule at a time, 5 to 10
  async b5(page, snap) {
    const lines = ["Our finance team loses most of Monday to the weekly MIS report.", "Six people build it by hand from three exports.", "We'd like them to build it with Copilot", "and check it, not type it.", "Two of them have tried ChatGPT on their own.", "Our data can't leave the tenant.", "We have Microsoft 365 E3 and Copilot for 20 seats.", "Ideally before the March close.", "The CFO will join the first session.", "Can you also look at the board pack?", "And the vendor reconciliations?", "Thanks."];
    for (const n of [0, 4, 7, 9, 12]) {
      await page.fill(".brief textarea", lines.slice(0, n).join("\n"));
      await page.evaluate(() => document.querySelector(".brief-lines").scrollIntoView({ block: "center", behavior: "instant" }));
      await page.mouse.move(0, 0);
      await wait(page, 250);
      const h = await page.evaluate(() => Math.round(document.querySelector(".brief textarea").getBoundingClientRect().height));
      await snap(`${n} lines typed: ${h} px`, await box(page, ".brief-lines", 24));
    }
  },
  // Q1: FAQ rows hover, press, open with an ink rule; the answer fades in
  async q1(page, snap) {
    await page.evaluate(() => document.querySelector(".faq-item:nth-child(2)").scrollIntoView({ block: "center", behavior: "instant" }));
    await page.mouse.move(0, 0);
    await wait(page, 300);
    const r = await box(page, ".faq-item:nth-child(2)", 0);
    const clip = { x: r.x - 16, y: r.y - 70, width: r.width + 32, height: 300 };
    await snap("rest", clip);
    const q = await box(page, ".faq-item:nth-child(2) .faq-q", 0);
    await page.mouse.move(q.x + q.width / 2, q.y + q.height / 2);
    await wait(page, 700);
    await snap("hover", clip);
    await page.mouse.down();
    await wait(page, 700);
    await snap("pressed", clip);
    await page.mouse.up();
    await page.mouse.move(0, 0);
    await wait(page, 150);
    await snap("open +0.15 s (1/4)", clip);
    await wait(page, 450);
    await snap("+0.6 s (1/4)", clip);
    await wait(page, 1600);
    await snap("open", clip);
  },
  // H2: the phone menu closes on Escape (focus back on Menu), an outside tap, and a scroll past 40 px
  async h2(page, snap, size) {
    await page.evaluate(() => scrollTo(0, 1200));
    await wait(page, 300);
    const view = { x: 0, y: 0, width: size.width, height: Math.min(size.height, 460) };
    if (size.width > 900) {
      await snap("no menu above 900 px", { ...view, height: 120 });
      return;
    }
    const open = async () => {
      // clicked from inside the page: Playwright's own click scrolls the sticky header's button "into view"
      await page.evaluate(() => {
        const m = document.querySelector(".menu-btn");
        m.focus();
        m.click();
      });
      await wait(page, 600);
    };
    const state = () =>
      page.evaluate(() => {
        const o = document.querySelector(".header").dataset.open === "true";
        const f = document.activeElement?.classList.contains("menu-btn");
        return `${o ? "open" : "closed"}${f ? ", focus on Menu" : ""}, at ${Math.round(scrollY)}`;
      });
    await open();
    await page.keyboard.press("Tab"); // into the panel: its first link
    await wait(page, 200);
    await snap(`open, Tab: focus on ${await page.evaluate(() => document.activeElement?.textContent)}`, view);
    await page.keyboard.press("Escape");
    await wait(page, 500);
    await snap(`Escape: ${await state()}`, view);
    await open();
    const h = await box(page, "#services h2", 0);
    await page.mouse.click(h.x + 20, h.y + h.height / 2); // the heading's words: not a link
    await wait(page, 500);
    await snap(`tap on a heading: ${await state()}`, view);
    await open();
    await snap(`open again: ${await state()}`, view);
    await page.mouse.move(size.width / 2, 700);
    await page.mouse.wheel(0, 80);
    await wait(page, 600);
    await snap(`scroll 80 px: ${await state()}`, view);
  },
  // H1: the header link for the section being read is ink and underlined
  async h1(page, snap, size) {
    const head = { x: 0, y: 0, width: size.width, height: 64 };
    if (size.width <= 900) {
      await snap("390: the links live in the menu", head);
      return;
    }
    await page.mouse.move(0, 400);
    await wait(page, 300);
    await snap("over the hero", { ...head, x: 440, width: 1000 });
    for (const id of ["services", "how", "savings", "faq", "contact"]) {
      await page.evaluate((id) => {
        const el = document.getElementById(id);
        scrollTo(0, el.getBoundingClientRect().top + scrollY - innerHeight * 0.2);
      }, id);
      await wait(page, 600);
      await snap(`reading #${id}`, { ...head, x: 440, width: 1000 });
    }
  },
  // F1: "Back to top" lifts its arrow on hover; the wordmarks press
  async f1(page, snap) {
    await page.evaluate(() => scrollTo(0, 1e6));
    await page.mouse.move(0, 0);
    await wait(page, 500);
    const top = await box(page, ".footer-top", 12);
    const arrowY = () =>
      page.evaluate(() => {
        const a = document.querySelector(".footer-top > :is(.footer-arrow, .icon)") ?? document.querySelector(".footer-top");
        return Math.round(a.getBoundingClientRect().top * 10) / 10;
      });
    await snap(`Back to top: rest (arrow at ${await arrowY()})`, top);
    await page.hover(".footer-top");
    await wait(page, 400);
    await snap(`hover (arrow at ${await arrowY()})`, top);
    await page.mouse.move(0, 0);
    const wm = await box(page, ".footer-wordmark", 12);
    const wmY = (sel) => page.evaluate((sel) => Math.round(document.querySelector(sel).getBoundingClientRect().top * 10) / 10, sel);
    await snap(`footer wordmark: rest (${await wmY(".footer-wordmark")})`, wm);
    await page.mouse.move(wm.x + 20, wm.y + wm.height / 2);
    await page.mouse.down();
    await wait(page, 400);
    await snap(`pressed (${await wmY(".footer-wordmark")})`, wm);
    await page.mouse.move(0, 0); // release off the link: no jump to the top
    await page.mouse.up();
    const hw = await box(page, ".header .wordmark", 12);
    await snap(`header wordmark: rest (${await wmY(".header .wordmark")})`, hw);
    await page.mouse.move(hw.x + 20, hw.y + hw.height / 2);
    await page.mouse.down();
    await wait(page, 400);
    await snap(`pressed (${await wmY(".header .wordmark")})`, hw);
    await page.mouse.move(0, 400);
    await page.mouse.up();
  },
};

// The frames are working files; only the sheet is kept (in <out-dir>)
const framesDir = process.env.MICRO_FRAMES ?? `${out}/frames`;
mkdirSync(out, { recursive: true });
mkdirSync(framesDir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const rows = [];
try {
  for (const [when, url] of [["before", before], ["after", after]]) {
    for (const size of sizes) {
      const page = await browser.newPage({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 2 });
      await page.goto(url, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      // CSS and WAAPI motion at 1/SLOW speed where a scenario asks for it (labels say so), so a
      // screenshot (100 to 700 ms on the dev page) can't miss a 4-beat move
      const slow = SLOW[item] ?? 1;
      if (slow > 1) {
        const cdp = await page.context().newCDPSession(page);
        await cdp.send("Animation.enable");
        await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 / slow });
      }
      const frames = [];
      const snap = async (label, clip) => {
        const path = `${framesDir}/${item}-${when}-${size.name}-${frames.length}.png`;
        await page.screenshot({ path, clip });
        frames.push({ path, label });
      };
      await SCENARIOS[item](page, snap, size);
      rows.push({ title: `${when} · ${size.name}`, frames });
      await page.close();
    }
  }
} finally {
  await browser.close();
}
writeFileSync(`${framesDir}/${item}.json`, JSON.stringify(rows));
execFileSync("python3", ["-I", new URL("./micro-sheet.py", import.meta.url).pathname, `${framesDir}/${item}.json`, `${out}/${item}-sheet.png`], { stdio: "inherit" });
