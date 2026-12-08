// FIG. 7, the caliper ("Close the gap"). A vernier caliper lying on a bench plate: a main beam with an
// engraved scale, a fixed jaw, a slider with its jaw, a vernier scale, inside nibs, a depth rod, a lock
// thumbscrew and a fine-adjust wheel. The slider, with everything on it, is one group the page moves
// along the beam (src/sections/CloseGap.tsx); the main scale reads 1 h per 2 units, so the vernier
// riding with the slider always reads the gap the card shows. Built with the anatomy kit (figure/kit,
// MIT), on the page's camera.
//
//   node figure/caliper/build.mjs           writes src/figures/caliper-art.ts (drawn closed)
//   node figure/caliper/build.mjs --page    also writes figure/caliper/caliper-light.html (--gap <h>)
//   node figure/caliper/build.mjs --audit   proves the geometry closed, half open and fully open
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { k, G, A, kitFor, emit, minify } from "../services/common.mjs";
import { tubePieces, tubeSvg } from "../kit/tube.mjs";
import { CAMERA } from "../../src/figures/camera.ts";
import { TOTAL_SAVED } from "../../src/workline.model.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE = join(HERE, "..", "..");
const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : fallback;
};
void tubePieces;
void tubeSvg;

export const WIDTH = 1000;
export const HEIGHT = 640;

// ---------- The caliper's own frame ----------
// The caliper is drawn in its own coordinates, as if lying face up: x along the beam, y from the beam's
// back edge toward the jaw tips, z out of its face. It stands on its display stand turned upright, face
// to the viewer: its x is the world's x, its face points along world +y, its jaws hang down (-z).
const Z0 = 1.6; // the caliper's back face
const Z1 = 5; // the beam's face
const TOP = 6.8; // the slider plate's face
const ZB = 78; // the world height of the beam's top edge
const W = ([x, y, z]) => [x, z - Z0, ZB - y];
const CF = G.frameOf(W([0, 0, 0]), [0, 1, 0], [1, 0, 0], [0, 0, -1]); // a prism: plan (x, y), extruded along z

// ---------- The world (x along the beam, y toward the viewer, z up) ----------
const PLATE = { x: -124, y: -30, w: 368, d: 46, r: 8 };
const PLATE_H = 8;
const FOOT_H = 5;
const PER_HOUR = 2; // world units per hour on the main scale
const MAX = TOTAL_SAVED; // 50 h: the example team's hours saved a week
const TRAVEL = MAX * PER_HOUR;
const FACE = -90; // the fixed jaw's contact face
const BEAM = { x0: -106, x1: 128, y0: 0, y1: 16 };
const SL = 56; // the slider's length
const ZERO = FACE + 10; // the main scale's zero: where the vernier's index stands when the jaws touch
const STAND = [-99, 114]; // the two uprights, clear of the slider's travel

const P = k.fitProjection([...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0), W([FACE - 9, -26, TOP]), W([BEAM.x1 + TRAVEL, 8, TOP])], WIDTH, HEIGHT, { pad: 14, azimuth: CAMERA.azimuth, elevation: CAMERA.elevation });

export function build({ gap = 0 } = {}) {
  const T = kitFor(P);
  const { S, L, D, plan, put, box, turned, rec } = T;
  const g = gap * PER_HOUR; // how far the slider stands open, in world units
  const part = "slider";
  const S0 = FACE + g;
  const S1 = S0 + SL;
  const on = (p) => k.iso(W(p), P); // a point of the caliper, on screen
  const centre = (poly, z0, z1) => W([poly.reduce((a, p) => a + p[0], 0) / poly.length, poly.reduce((a, p) => a + p[1], 0) / poly.length, (z0 + z1) / 2]);
  /** A part of the caliper: an outline in its plan, from z0 to z1 out of its face. */
  function cprism(name, poly, z0, z1, style = {}, { extra = "", bias, part: pt } = {}) {
    const shape = rec(A.prism(CF, poly, z0, z1, { name }));
    return put(name, centre(poly, z0, z1), S(G.prismOf(CF, poly, z0, z1, P), { tone: "mid", ...style }) + extra, [shape], { bias, part: pt });
  }
  const cbox = (name, pl, z0, z1, style, opts) => cprism(name, k.roundedPlan(pl, 2), z0, z1, style, opts);
  /** A turned part standing out of the caliper's face at (x, y). */
  function cturned(name, x, y, profile, style = {}, { extra = "", part: pt } = {}) {
    const F = G.frameOf(W([x, y, 0]), [0, 1, 0], [1, 0, 0], [0, 0, 1]);
    return { F, item: T.turned(name, F, profile, style, { extra, part: pt }) };
  }
  const faceLine = (pts, z) => k.pathOf(pts.map(([x, y]) => on([x, y, z])));

  // ---------- The bench plate and the display stand ----------
  T.bench(PLATE, PLATE_H, FOOT_H, { inset: 12, ruler: plan(PLATE.x + 132, PLATE.x + 304, PLATE.y + PLATE.d - 9, PLATE.y + PLATE.d - 2.6, 1) });
  for (const x of STAND) {
    const foot = plan(x - 13, x + 13, -24, -4, 1.6);
    box(`stand${x}.foot`, foot, 0, 4, {}, { bevel: 0.5, extra: D([at([x - 9, -14, 4]), at([x + 9, -14, 4])], { size: 0.5 }) + L(k.ring(x - 9, -14, 1.6, 4, P, 12) + k.ring(x + 9, -14, 1.6, 4, P, 12), { tone: "lo" }) });
    box(`stand${x}.post`, plan(x - 4, x + 4, -12, -4, 0.8), 4, ZB + 2 - 4, {}, { bevel: 0.4 });
    // The clamp: a block from the post to the beam's back face, with its screw.
    box(`stand${x}.clamp`, plan(x - 5, x + 5, -4, 0, 0.6), ZB - 15, 14, {}, { bevel: 0.3, extra: D([at([x, -4, ZB - 8])], { size: 0.55, tone: "mid" }) });
  }
  function at(p) {
    return k.iso(p, P);
  }

  // ---------- The beam with its fixed jaw and inside nib, the main scale and the label plate ----------
  const minor = [];
  const mid = [];
  const major = [];
  for (let h = 0; h <= 55; h++) {
    const x = ZERO + h * PER_HOUR;
    // The long ticks (every 5 h and 10 h) reach the scale's engraved baseline; the hours are short.
    const len = h % 5 === 0 ? 5.2 : 2.8;
    (h % 10 === 0 ? major : h % 5 === 0 ? mid : minor).push(faceLine([[x, BEAM.y0], [x, BEAM.y0 + len]], Z1));
  }
  cbox("beam", plan(BEAM.x0, BEAM.x1, BEAM.y0, BEAM.y1, 0.8), Z0, Z1, {}, {
    extra:
      L(faceLine([[ZERO, 5.2], [ZERO + 55 * PER_HOUR, 5.2]], Z1), { tone: "faint" }) +
      // Engraved graduations: each starts on the beam's edge and stops on the face, like print.
      L(minor.join(""), { tone: "lo", free: "end" }) +
      L(mid.join(""), { tone: "lo" }) +
      L(major.slice(1).join(""), { tone: "mid" }) +
      L(major[0], { tone: "hi" }),
  });
  // The engraved label: the figure's one word, on a plate let into the beam's right end.
  const label = plan(84, 120, 7.4, 14.6, 0.6);
  const o = on([label.x + 4.2, label.y + 5.6, Z1 + 0.4]);
  const ux = on([label.x + 5.2, label.y + 5.6, Z1 + 0.4]);
  const vy = on([label.x + 4.2, label.y + 6.6, Z1 + 0.4]);
  const plane = `matrix(${[ux[0] - o[0], ux[1] - o[1], vy[0] - o[0], vy[1] - o[1], o[0], o[1]].map((n) => n.toFixed(3)).join(" ")})`;
  cbox("beam.label", label, Z1, Z1 + 0.4, { tone: "lo", crease: "none" }, {
    extra: k.faceTextSvg(plane, "WOGNEXT", { size: 5, tone: "mid" }) + D([on([label.x + 1.6, label.y + label.d / 2, Z1 + 0.4]), on([label.x + label.w - 1.6, label.y + label.d / 2, Z1 + 0.4])], { size: 0.4 }),
  });
  // The fixed jaw: a tapered blade down from the beam's left end; its contact edge a hardened pad.
  cprism("jaw.fixed", [[FACE - 1.2, BEAM.y1], [FACE - 16, BEAM.y1], [FACE - 3.4, 60], [FACE - 1.2, 61.4]], Z0, Z1);
  cprism("jaw.fixed.pad", [[FACE - 1.2, BEAM.y1 + 2], [FACE, BEAM.y1 + 2], [FACE, 61.4], [FACE - 1.2, 61.4]], Z0, Z1, { tone: "mid", className: "cl-contact" });
  // The fixed inside nib, up from the beam; its inner face is the contact face's plane.
  cprism("nib.fixed", [[FACE - 9, BEAM.y0], [FACE, BEAM.y0], [FACE, -24], [FACE - 5, -25.4]], Z0, Z1);

  // ---------- The depth rod: it rides in a groove in the beam and leaves its end by the gap ----------
  const rodEnd = BEAM.x1 + g;
  const rodPoly = k.roundedPlan(plan(rodEnd - TRAVEL - 6, rodEnd, 7, 9, 0.3), 2);
  const rodShape = rec(A.prism(CF, k.roundedPlan(plan(BEAM.x1 - 0.2, rodEnd + 0.01, 7, 9, 0.3), 2), 2.6, 4, { name: "depth.rod" }));
  put("depth.rod", W([rodEnd - 1, 8, 3.3]), S(G.prismOf(CF, rodPoly, 2.6, 4, P), { tone: "mid" }) + D([on([rodEnd - 1.6, 8, 4])], { size: 0.4, tone: "mid" }), [rodShape], { part, bias: -50 });

  // ---------- The slider: a frame round the beam with a window over the scale ----------
  cbox("slider.gib", plan(S0, S1, BEAM.y0 - 1.4, BEAM.y0, 0.3), Z0 - 0.4, Z1, {}, { part });
  cbox("slider.rail", plan(S0 + 6, S1 - 4, BEAM.y0 - 1.4, BEAM.y0 + 0.6, 0.3), Z1, TOP, {}, { part });
  // The vernier: 10 divisions over 9 hours, its index at the slider's reading point.
  const vy0 = 6.2;
  const vern = [];
  for (let i = 0; i <= 10; i++) vern.push([ZERO + g + i * 0.9 * PER_HOUR, i === 0 || i === 10 ? 3.6 : i === 5 ? 3 : 2.2]);
  const vline = ([x, len]) => faceLine([[x, vy0], [x, vy0 + len]], TOP);
  cbox("slider.front", plan(S0 + 6, S1 - 4, vy0, BEAM.y1 + 1.4, 0.4), Z1, TOP, {}, {
    part,
    extra: L(vern.slice(1, -1).map(vline).join(""), { tone: "lo", free: "end" }) + L(vline(vern[10]), { tone: "mid", free: "end" }) + L(vline(vern[0]), { tone: "hi", free: "end" }),
  });
  for (const [name, x0, x1] of [["slider.left", S0, S0 + 6], ["slider.right", S1 - 4, S1]]) {
    cbox(name, plan(x0, x1, BEAM.y0 - 1.4, BEAM.y1 + 1.4, 0.4), Z1, TOP, {}, { part, extra: D([on([(x0 + x1) / 2, (BEAM.y0 + BEAM.y1) / 2, TOP])], { size: 0.45 }) });
  }
  cbox("slider.wrap", plan(S0, S1, BEAM.y1, BEAM.y1 + 1.4, 0.3), Z0 - 0.4, Z1, {}, { part });
  // The slider's jaw, its pad on the contact edge, and its inside nib.
  cprism("jaw.slider", [[S0 + 1.2, BEAM.y1 + 1.4], [S0 + 16, BEAM.y1 + 1.4], [S0 + 3.4, 60], [S0 + 1.2, 61.4]], Z0, Z1, {}, { part });
  cprism("jaw.slider.pad", [[S0, BEAM.y1 + 2], [S0 + 1.2, BEAM.y1 + 1.4], [S0 + 1.2, 61.4], [S0, 61.4]], Z0, Z1, { tone: "mid", className: "cl-contact" }, { part });
  cprism("nib.slider", [[S0, BEAM.y0 - 1.4], [S0 + 9, BEAM.y0 - 1.4], [S0 + 5, -25.4], [S0, -24]], Z0, Z1, {}, { part });
  // The lock thumbscrew on the slider's face, and the fine-adjust wheel on a bracket below it.
  const [lx, ly] = [S1 - 12, 11];
  cturned("slider.lock.shank", lx, ly, [[TOP, 1.6], [TOP + 1.4, 1.6]], {}, { part });
  const lock = G.frameOf(W([lx, ly, 0]), [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  cturned("slider.lock", lx, ly, [[TOP + 1.4, 3.4], [TOP + 4.6, 3.4]], {}, { part, extra: L(G.ribsOf(lock, TOP + 1.4, TOP + 4.6, 3.4, 22, P, { seams: true }), { tone: "lo" }) + D([on([lx, ly, TOP + 4.6])], { size: 0.45, tone: "mid" }) });
  cbox("slider.bracket", plan(S0 + 20, S0 + 34, BEAM.y1 + 1.4, BEAM.y1 + 9, 1), Z0, Z0 + 1.6, {}, { part });
  const [wx, wy] = [S0 + 27, BEAM.y1 + 5.2];
  cturned("slider.wheel.axle", wx, wy, [[Z0 + 1.6, 1.2], [Z0 + 2.2, 1.2]], {}, { part });
  const wheel = G.frameOf(W([wx, wy, 0]), [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  cturned("slider.wheel", wx, wy, [[Z0 + 2.2, 3.6], [Z0 + 4.8, 3.6]], {}, { part, extra: L(G.ribsOf(wheel, Z0 + 2.2, Z0 + 4.8, 3.6, 24, P, { seams: true }), { tone: "lo" }) + D([on([wx, wy, Z0 + 4.8])], { size: 0.45, tone: "mid" }) });

  return emit(T, {
    width: WIDTH,
    height: HEIGHT,
    className: "cl-svg",
    // The rod is drawn whole so it can slide; only the part out of the beam's end is real to see.
    audit: { cover: ["depth.rod"] },
    label: "A vernier caliper standing on its display stand, its jaws closed: the gap reads zero hours.",
  });
}

const rest = build();
// How the slider moves when the jaws stand fully open: the page interpolates from here to closed.
const open = k.axisVector(P, [TRAVEL, 0, 0]);
const art = `// Generated by figure/caliper/build.mjs. Do not edit by hand.
// FIG. 7, the caliper, drawn closed; the page slides the [data-part="slider"] groups open by OPEN.
export const CALIPER_SVG = ${JSON.stringify(minify(rest.svg))};
/** The slider's travel on screen, in the drawing's units, at the full ${MAX} h gap. */
export const OPEN = { x: ${open[0].toFixed(2)}, y: ${open[1].toFixed(2)}, hours: ${MAX} } as const;
`;
writeFileSync(join(SITE, "src", "figures", "caliper-art.ts"), art);
console.log(`wrote src/figures/caliper-art.ts (${(art.length / 1024).toFixed(0)} KB)`);

if (process.argv.includes("--page")) {
  const gap = Number(arg("--gap", "0"));
  const css = ["src/styles/tokens.css", "src/figures/workline.css", "src/styles/close.css"].map((f) => readFileSync(join(SITE, f), "utf8")).join("\n");
  const svg = gap ? build({ gap }).svg : rest.svg;
  const body = `<style>${css} body{background:var(--paper)} .iso-plate{background:var(--plate);box-shadow:0 0 0 1px var(--rule)}</style>` +
    k.plateHtml({ fig: "Fig. 7", title: "Caliper", hint: "Scroll to close", readout: `GAP ${gap} h`, body: `<div class="iso-stage sv cl"${gap ? "" : " data-shut"}>${minify(svg)}</div>` });
  writeFileSync(join(HERE, "caliper-light.html"), k.pageHtml({ title: "Caliper", theme: "light", body, width: 1100 }));
  console.log(`wrote figure/caliper/caliper-light.html at ${gap} h`);
}

if (process.argv.includes("--audit")) {
  let failed = 0;
  for (const gap of [0, MAX / 2, MAX]) {
    const fig = gap ? build({ gap }) : rest;
    const result = fig.audit();
    const count = A.failures(result);
    console.log(`--- caliper at ${gap} h: ${count} problems${count ? `\n${fig.report(result)}` : ""}`);
    failed += count;
  }
  if (failed) {
    console.log(`audit failed: ${failed} problems`);
    process.exit(1);
  }
  console.log("audit passed");
}
