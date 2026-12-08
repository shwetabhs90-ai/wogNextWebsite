// When the meeting really happens: the film time at contact, the page time the wave's front leaves the gap
// (one beat after contact), and every slow
// frame from the clock's start to 6.6 s, measured on the GPU.
//   node scripts/hero-contact.mjs [width] [cast]
import { chromium } from "playwright-core";
const w = Number(process.argv[2] || 1440);
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await (await b.newContext({ viewport: { width: w, height: w > 1000 ? 900 : 844 }, deviceScaleFactor: Number(process.env.DPR || 1) })).newPage();
if (process.argv[3] === "cast") {
  // the same screencast the frame strips record, to see whether capturing moves the timing
  const cdp = await p.context().newCDPSession(p);
  cdp.on("Page.screencastFrame", (f) => cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {}));
  await cdp.send("Page.startScreencast", { format: "png", maxWidth: w, maxHeight: 900, everyNthFrame: 1 });
}
await p.goto("http://localhost:5481/", { waitUntil: "domcontentloaded" });
const r = await p.evaluate(async () => {
  const until = performance.now() + 8000; // a broken page must not hang the measurement
  await new Promise((r, no) => { const k = () => (window.__heroT0 ? r() : performance.now() > until ? no(new Error("the hero's clock never started")) : setTimeout(k, 2)); k(); });
  const t0 = window.__heroT0; const v = document.querySelector("video"); const hours = document.querySelector(".hero-hours");
  let lastFilm = 0, seen = null, playAt = null, last = performance.now(), maxRate = 0; const slow = [];
  const onFrame = (now, meta) => { lastFilm = meta.mediaTime; v.requestVideoFrameCallback(onFrame); };
  v.requestVideoFrameCallback(onFrame);
  await new Promise((res) => { const s = (now) => { const dt = now - last; last = now; const t = now - t0; if (dt > 17.5) slow.push(`${Math.round(t)}ms:${dt.toFixed(0)}`); if (playAt === null && !v.paused) playAt = Math.round(t); maxRate = Math.max(maxRate, v.playbackRate); if (!seen && parseFloat(hours.style.getPropertyValue("--wave-r") || "0") > 0) seen = { ringAt: Math.round(t), film: +lastFilm.toFixed(3) }; t < 6600 ? requestAnimationFrame(s) : res(); }; requestAnimationFrame(s); });
  return { playAt, contact: seen && seen.ringAt - 125, ...seen, steeredRate: +maxRate.toFixed(3), slow };
});
console.log(w, JSON.stringify(r));
await b.close();
