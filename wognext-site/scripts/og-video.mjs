// The share video (og:video): the hero's own opening, captured from the live page at 2x on the GPU.
// The DevTools screencast can't keep up with 2560 x 1440 at full speed (it dropped up to 800 ms at
// contact while the page itself ran smooth), so the page runs SLOW times slower while it is captured: its
// clock, timers and frame times, its CSS and WAAPI animations (the DevTools Animation domain) and the
// film's playback rate. Each captured frame is mapped back to the page's own time, so the clip plays at
// true speed. Laid out like the share picture (scripts/og-poster.mjs); from just after the opening starts
// (Hero.tsx sets window.__heroT0) for CLIP seconds.
// Usage: node scripts/og-video.mjs <frames-dir> <out.mp4> [url]   (OG_DEBUG=1 logs the film's time)
//   writes <frames-dir>/f-NNNNN.jpg, <frames-dir>/frames.txt (an ffmpeg concat list, true times) and
//   <out.mp4>: H.264 High, yuv420p, 1280 x 720, 30 fps, faststart, no sound
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { POSTER } from "./og-poster.mjs";

const dir = process.argv[2];
const mp4 = process.argv[3];
const url = process.argv[4] ?? "https://wognext.unlocalhosted.com/";
const FROM = 0.5; // s after the opening starts: Adam's engraving is under way in the first frame
const CLIP = 8; // s: engrave-in, generation, the answer, READY, the reach (the gap's button), contact, the wave, the payoff
const SLOW = 16; // the film's slowest rate is 1/16 (Chrome's floor), at its 1x loop

/* Runs in the page before its own scripts. The DevTools animation rate slows the document timeline, and
   with it CSS and WAAPI animations and the frame times requestAnimationFrame hands out; this puts the
   page's clock on that same timeline, stretches its timers, and slows its film to match. It also logs
   pairs of (wall time, page time), from which each captured frame's page time is found. */
function slowTime({ k, css }) {
  const P = performance;
  const realNow = P.now.bind(P);
  P.now = () => document.timeline.currentTime ?? realNow() / k;
  const st = window.setTimeout.bind(window);
  const si = window.setInterval.bind(window);
  window.setTimeout = (fn, ms = 0, ...a) => st(fn, ms * k, ...a);
  window.setInterval = (fn, ms = 0, ...a) => si(fn, ms * k, ...a);
  const rate = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "playbackRate");
  Object.defineProperty(HTMLMediaElement.prototype, "playbackRate", {
    configurable: true,
    get() {
      return rate.get.call(this) * k;
    },
    set(v) {
      this.__slow = true;
      rate.set.call(this, v / k);
    },
  });
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (!this.__slow) this.playbackRate = 1;
    return play.call(this);
  };
  window.__clock = [];
  let n = 0;
  window.__vlog = [];
  const log = (t) => {
    if (n++ % 20 === 0) window.__clock.push([P.timeOrigin + realNow(), t]);
    const v = document.querySelector(".hero video");
    if (v && n % 4 === 0) window.__vlog.push([t, v.currentTime, v.paused, rate.get.call(v), v.readyState, document.querySelector(".hero")?.dataset.stage]);
    requestAnimationFrame(log);
  };
  requestAnimationFrame(log);
  document.addEventListener("DOMContentLoaded", () => {
    const s = document.createElement("style");
    s.textContent = css;
    document.head.append(s);
  });
}

mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  // Warm the cache first, so the opening's clock starts on the hands, not on the network
  const warm = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  await warm.goto(url, { waitUntil: "networkidle" });
  await warm.close();

  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  await page.addInitScript(slowTime, { k: SLOW, css: POSTER });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Animation.enable");
  await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 / SLOW });
  const frames = [];
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    frames.push({ wall: metadata.timestamp * 1000, data });
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 95, maxWidth: 2560, maxHeight: 1440, everyNthFrame: 1 });
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 / SLOW });
  await page.waitForFunction(() => window.__heroT0 !== undefined, null, { timeout: 60000 });
  const t0 = await page.evaluate(() => window.__heroT0);
  // v3: the opening plays to READY, then waits for the visitor; press the button in the gap at once
  await page.waitForSelector(".hero[data-ready]", { timeout: 120000 });
  await page.evaluate(() => document.querySelector(".gap-bridge").click());
  await page.waitForTimeout((FROM + CLIP + 0.5) * SLOW * 1000);
  await cdp.send("Page.stopScreencast");

  // Wall time to page time: a straight line fitted to the page's own log (its slope is 1 / SLOW)
  const pairs = await page.evaluate(() => window.__clock);
  const mx = pairs.reduce((a, [w]) => a + w, 0) / pairs.length;
  const my = pairs.reduce((a, [, t]) => a + t, 0) / pairs.length;
  const slope = pairs.reduce((a, [w, t]) => a + (w - mx) * (t - my), 0) / pairs.reduce((a, [w]) => a + (w - mx) ** 2, 0);
  const worst = Math.max(...pairs.map(([w, t]) => Math.abs(my + slope * (w - mx) - t)));
  console.log(`clock: slope 1/${(1 / slope).toFixed(2)}, worst miss ${worst.toFixed(1)} ms of page time over ${pairs.length} samples`);
  if (process.env.OG_DEBUG) {
    const vlog = await page.evaluate(() => window.__vlog);
    let last = "";
    for (const [t, ct, paused, r, rs, st] of vlog) {
      const key = `${paused} ${r} ${rs} ${st}`;
      const pt = (t - t0) / 1000;
      if (key !== last || (pt > 2.4 && pt < 6 && Math.round(pt * 40) % 5 === 0)) console.log(pt.toFixed(3), ct.toFixed(3), key);
      last = key;
    }
  }
  const pageTime = (w) => (my + slope * (w - mx) - t0) / 1000;
  const all = frames.map((f) => ({ ...f, t: pageTime(f.wall) }));
  let first = all.findLastIndex((f) => f.t <= FROM);
  if (first < 0) first = 0;
  const kept = all.slice(first).filter((f) => f.t < FROM + CLIP);
  const lines = [];
  kept.forEach((f, i) => {
    const name = `f-${String(i).padStart(5, "0")}.jpg`;
    writeFileSync(`${dir}/${name}`, Buffer.from(f.data, "base64"));
    const from = Math.max(f.t, FROM);
    const to = i + 1 < kept.length ? kept[i + 1].t : FROM + CLIP;
    lines.push(`file '${name}'`, `duration ${(to - from).toFixed(5)}`);
  });
  lines.push(`file 'f-${String(kept.length - 1).padStart(5, "0")}.jpg'`);
  writeFileSync(`${dir}/frames.txt`, lines.join("\n") + "\n");
  const gaps = kept.slice(1).map((f, i) => [kept[i].t.toFixed(2), Math.round((f.t - kept[i].t) * 1000)]);
  const big = gaps.filter(([, g]) => g > 34);
  console.log(`${kept.length} frames over ${CLIP} s; longest gap ${Math.max(...gaps.map(([, g]) => g))} ms; over one 30 fps frame at (s, ms):`, JSON.stringify(big));
} finally {
  await browser.close();
}
// ffmpeg holds each frame until the next one, samples 30 fps, and halves the 2x frames
execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", `${dir}/frames.txt`,
  "-vf", "fps=30,scale=1280:720:flags=lanczos:in_range=pc:out_range=tv,format=yuv420p", "-t", String(CLIP),
  "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-profile:v", "high", "-pix_fmt", "yuv420p", "-color_range", "tv",
  "-movflags", "+faststart", "-an", mp4]);
