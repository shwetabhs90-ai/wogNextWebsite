import { chromium } from "playwright-core";
const w = Number(process.argv[2] || 1440);
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader=false"] });
const p = await (await b.newContext({ viewport: { width: w, height: w > 1000 ? 900 : 844 }, deviceScaleFactor: 2 })).newPage();
await p.goto("http://localhost:5481/", { waitUntil: "domcontentloaded" });
const r = await p.evaluate(async () => {
  const gl = document.createElement("canvas").getContext("webgl"); const ext = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "?";
  await new Promise((r) => { const wait = () => (window.__heroT0 ? r() : setTimeout(wait, 5)); wait(); });
  const t0 = window.__heroT0; const hero = document.querySelector(".hero"); const marks = {}; const win = { gen: [], wave: [], all: [] }; let last = performance.now();
  await new Promise((res) => { const step = (now) => { const dt = now - last; last = now; const t = now - t0; win.all.push(dt); if (t > 250 && t < 1500) win.gen.push(dt); if (t > 4500 && t < 7200) win.wave.push(dt); const st = hero.dataset.stage; if (!marks[st]) marks[st] = Math.round(t); if (hero.hasAttribute("data-after") && !marks.after) marks.after = Math.round(t); if (t < 7400) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });
  const s = (a) => ({ fps: +(a.length / (a.reduce((x, y) => x + y, 0) / 1000)).toFixed(1), over17: a.filter((f) => f > 17.5).length, worst: Math.round(Math.max(...a)) });
  return { renderer, marks, gen: s(win.gen), wave: s(win.wave), all: s(win.all) };
});
console.log(JSON.stringify(r));
await b.close();
