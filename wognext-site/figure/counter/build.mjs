// FIG. 6, the hour counter. A cast tally counter on a small base plate: six number drums behind a
// window, a reset knob and a small rate dial on top. Built with the anatomy kit (figure/kit, MIT).
//
//   node figure/counter/build.mjs            writes src/figures/counter-art.ts (the site's art)
//   node figure/counter/build.mjs --page     also writes counter-light.html here, for the kit's line check
//
// The drums are the one lit part. Their digits are strips drawn in the plane of the front face and
// clipped to the window; the page rolls each strip from the same model as the readout.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../kit/iso-kit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE = join(HERE, "..", "..");

const WIDTH = 600;
const HEIGHT = 420;

// ---------- World (about 1 unit per px of the real thing; x, y on the bench, z up) ----------
const PLATE = { x: -118, y: -74, w: 236, d: 172, r: 9 };
const PLATE_H = 10;
const FOOT_H = 5;

const FLANGE = { x: -96, y: -40, w: 192, d: 92, r: 8 }; // the cast foot of the housing
const FLANGE_H = 6;
const BODY = { x: -86, y: -32, w: 172, d: 74, r: 12 };
const BODY_Z = FLANGE_H;
const TOP = 92;
const FRONT = BODY.y + BODY.d; // the face with the window
const SIDE = BODY.x + BODY.w;

const DRUMS = 6;
const DRUM_W = 19;
const DRUM_GAP = 2.4;
const ROW_W = DRUMS * DRUM_W + (DRUMS - 1) * DRUM_GAP;
const WIN = { x0: -ROW_W / 2 - 3, x1: ROW_W / 2 + 3, z0: 51, z1: 75, r: 3, depth: 7 };
const BEZEL = { x0: WIN.x0 - 7, x1: WIN.x1 + 7, z0: WIN.z0 - 7, z1: WIN.z1 + 7, r: 6, depth: 1.6 };
const DRUM_PLANE = FRONT - BEZEL.depth - WIN.depth;
const MID_Z = (WIN.z0 + WIN.z1) / 2;
const PITCH = 30; // one digit step on the drum face, in plane units
const DIGIT_SIZE = 15;
const DIGIT_DROP = 2.5; // the window's top lip hides the top of the drum face; centre the digit in what shows

const KNOB = { x: 56, y: 2, r: 10, h: 9 };
const DIAL = { x: -46, y: 2, r: 19, h: 4 };
const DIAL_TOP = TOP + DIAL.h;
const RATE = { min: 200, max: 3000, from: -0.38, span: 0.76 }; // needle sweep, in turns

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0), ...k.boxCorners(BODY, 0, TOP + KNOB.h + 3)],
  WIDTH,
  HEIGHT,
  { pad: 26, azimuth: 52 },
);

const at = (point) => k.iso(point, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const byDepth = (points) => [...points].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
const planeOf = (y) => k.sideMatrix([0, y], 0, P, "left");
const flat = (x0, z0, x1, z1, r, steps = 6) =>
  k.pathOf(k.roundedPlan({ x: x0, y: z0, w: x1 - x0, d: z1 - z0, r }, steps).map(([u, z]) => [u, -z]), true);
const sideSlot = (y, z0, z1, half = 0.8) =>
  k.pathOf(k.roundedPlan({ x: y - half, y: z0, w: half * 2, d: z1 - z0, r: half }, 4).map(([u, z]) => at([SIDE, u, z])), true);
const f1 = (n) => Number(n.toFixed(2));

// A window cut into the front face: walls drawn by facing, the back plane holds `back`.
let clips = 0;
function recess({ x0, x1, z0, z1, r, depth }, y, back = "", backClass = "hc-well", inside = "") {
  const id = `hc-clip-${clips++}`;
  const ring = k.roundedPlan({ x: x0, y: z0, w: x1 - x0, d: z1 - z0, r }, 6);
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const { sinA } = k.cameraOf(P);
  const tops = [];
  const sides = [[], [], [], []];
  ring.forEach(([ax, az], index) => {
    const [bx, bz] = ring[(index + 1) % ring.length];
    const length = Math.hypot(bx - ax, bz - az) || 1;
    let [nx, nz] = [(bz - az) / length, -(bx - ax) / length];
    if (nx * (cx - (ax + bx) / 2) + nz * (cz - (az + bz) / 2) < 0) [nx, nz] = [-nx, -nz];
    if (nx <= 0 && nz <= 0) return;
    const quad = k.pathOf([at([ax, y, az]), at([bx, y, bz]), at([bx, y - depth, bz]), at([ax, y - depth, az])], true);
    if (nz >= nx) tops.push(quad);
    else sides[Math.min(3, Math.max(0, Math.floor(((nx * -sinA + 1) / 2) * 4)))].push(quad);
  });
  const shape = flat(x0, z0, x1, z1, r);
  return [
    `<clipPath id="${id}"><path transform="${planeOf(y)}" d="${shape}"/></clipPath>`,
    `<g clip-path="url(#${id})">`,
    `<path class="iso-top" d="${tops.join("")}"/>`,
    ...sides.map((d, shade) => (d.length ? `<path class="iso-shade" data-shade="${shade}" d="${d.join("")}"/>` : "")),
    `<g transform="${planeOf(y - depth)}"><path class="${backClass}" d="${shape}"/>${back}<path class="iso-line" data-tone="faint" d="${shape}"/></g>`,
    inside,
    `</g>`,
    `<g transform="${planeOf(y)}"><path class="iso-line" data-tone="lo" d="${shape}"/></g>`,
  ].join("");
}

// ---------- Parts ----------
function plate() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 22))) {
    out.push(S(k.cylinder(x, y, 7, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.4, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 10);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  // A ruler strip along the front edge, ticked every 4 with a major every 5th.
  const strip = { x: -96, y: PLATE.y + PLATE.d - 15, w: 192, d: 7, r: 1 };
  out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.8, 0.6, [2, 3.6], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(D([at([strip.x + 2, strip.y + 3.5, 0.6]), at([strip.x + strip.w - 2, strip.y + 3.5, 0.6])], { size: 0.45 }));
  // A label plate at the back left, with three rule lines standing for its print.
  const label = { x: -104, y: -64, w: 38, d: 12, r: 1.2 };
  out.push(S(k.slabOf(label, 0, 0.8, P, 3), { tone: "lo", crease: "none" }));
  out.push(L([28, 22, 16].map((w, i) => k.lineOnTop([label.x + 4, label.y + 3 + i * 3], [label.x + 4 + w, label.y + 3 + i * 3], 0.8, P)).join(""), { tone: "lo", free: true }));
  return out.join("");
}

function housing() {
  const out = [`<path class="iso-halo" d="${k.haloOf(FLANGE, 0, 6, P)}" style="filter:blur(5px)"/>`];
  // The cast foot, bolted to the plate at its four corners.
  out.push(S(k.slabOf(FLANGE, 0, FLANGE_H, P, 8, 0.8), { tone: "mid" }));
  for (const [x, y] of byDepth(k.corners(FLANGE, 7))) {
    out.push(S(k.cylinder(x, y, 3.4, FLANGE_H, 1.8, P, 20), { tone: "mid" }));
    out.push(L(k.lineOnTop([x - 2, y], [x + 2, y], FLANGE_H + 1.8, P), { tone: "lo" }));
  }
  // The body, with a parting seam round it and a cover outline on top.
  const seam = k.sideSeam(BODY, BODY_Z + 14, P);
  out.push(S(k.slabOf(BODY, BODY_Z, TOP - BODY_Z, P, 10, 1.6), { tone: "mid", inner: L(seam, { tone: "lo" }) }));
  const cover = k.insetPlan(BODY, 5);
  out.push(L(k.planOutline(cover, TOP, P, 8), { tone: "lo" }));
  const coverScrews = k.corners(cover, 6);
  out.push(L(coverScrews.map(([x, y]) => k.ring(x, y, 1.8, TOP, P, 14)).join(""), { tone: "lo" }));
  out.push(D(coverScrews.map(([x, y]) => at([x, y, TOP])), { size: 0.45 }));
  // Vents on the right side face, closed slots.
  const rowOf = (from, to, gap) => Array.from({ length: Math.floor((to - from) / gap + 1e-9) + 1 }, (_, i) => from + i * gap);
  out.push(L(rowOf(BODY.y + 16, BODY.y + BODY.d - 16, 3.4).map((y) => sideSlot(y, TOP - 34, TOP - 14)).join(""), { tone: "faint" }));
  // The front: a raised panel outline, the drum window, a name plate and its screws.
  out.push(`<g transform="${planeOf(FRONT)}"><path class="iso-line" data-tone="faint" d="${flat(BODY.x + 6, BODY_Z + 20, SIDE - 6, TOP - 6, 6)}"/></g>`);
  out.push(recess(BEZEL, FRONT, "", "hc-bezel", recess(WIN, FRONT - BEZEL.depth, drums(), "hc-well")));
  out.push(D([[BEZEL.x0 + 3, BEZEL.z1 - 3], [BEZEL.x1 - 3, BEZEL.z1 - 3], [BEZEL.x0 + 3, BEZEL.z0 + 3], [BEZEL.x1 - 3, BEZEL.z0 + 3]].map(([x, z]) => at([x, FRONT, z])), { size: 0.5, tone: "mid" }));
  const name = { x0: -30, x1: 30, z0: BODY_Z + 25, z1: BODY_Z + 33 };
  out.push(`<g transform="${planeOf(FRONT)}">`);
  out.push(L(flat(name.x0, name.z0, name.x1, name.z1, 1.2), { tone: "lo" }));
  out.push(L([44, 34].map((w, i) => `M${-w / 2} ${-(name.z1 - 3 - i * 3)}H${w / 2}`).join(""), { tone: "lo", free: true }));
  out.push(`</g>`);
  out.push(D([at([name.x0 - 4, FRONT, (name.z0 + name.z1) / 2]), at([name.x1 + 4, FRONT, (name.z0 + name.z1) / 2])], { size: 0.5, tone: "mid" }));
  return out.join("");
}

// Six strips of digits, one per drum. Drum i (from the right) shows 10^i. Each strip carries
// 9 0 1 … 9 0, so a drum between two digits shows both halves.
function drums() {
  const cz = -MID_Z;
  const out = [
    `<defs><linearGradient id="hc-curve" gradientUnits="userSpaceOnUse" x1="0" y1="${f1(-WIN.z1)}" x2="0" y2="${f1(-WIN.z0)}">`,
    `<stop offset="0" class="hc-shadow" stop-opacity="0.45"/><stop offset="0.3" class="hc-shadow" stop-opacity="0"/>`,
    `<stop offset="0.7" class="hc-shadow" stop-opacity="0"/><stop offset="1" class="hc-shadow" stop-opacity="0.45"/>`,
    `</linearGradient></defs>`,
  ];
  for (let i = 0; i < DRUMS; i++) {
    const x0 = -ROW_W / 2 + (DRUMS - 1 - i) * (DRUM_W + DRUM_GAP);
    const cx = x0 + DRUM_W / 2;
    out.push(`<path class="hc-drum" d="${flat(x0, WIN.z0, x0 + DRUM_W, WIN.z1, 0)}"/>`);
    const digits = [];
    for (let d = -1; d <= 10; d++) {
      const value = ((d % 10) + 10) % 10;
      digits.push(`<text x="${f1(cx)}" y="${f1(cz + DIGIT_DROP + d * PITCH + DIGIT_SIZE * 0.36)}">${value}</text>`);
    }
    out.push(`<g class="hc-digits" data-drum="${i}" font-size="${DIGIT_SIZE}" text-anchor="middle">${digits.join("")}</g>`);
    // The drum's roundness: darker toward the top and bottom of the window.
    out.push(`<path class="hc-curve" d="${flat(x0, WIN.z0, x0 + DRUM_W, WIN.z1, 0)}"/>`);
  }
  // The axle's spacer rings between drums.
  for (let i = 1; i < DRUMS; i++) {
    const x = -ROW_W / 2 + i * (DRUM_W + DRUM_GAP) - DRUM_GAP / 2;
    out.push(`<path class="hc-spacer" d="${flat(x - DRUM_GAP / 2, WIN.z0, x + DRUM_GAP / 2, WIN.z1, 0)}"/>`);
  }
  return out.join("");
}

function knob() {
  const out = [];
  const { x, y, r, h } = KNOB;
  out.push(S(k.cylinder(x, y, r + 3, TOP, 1.6, P, 40), { tone: "mid" }));
  out.push(S(k.cylinder(x, y, r, TOP + 1.6, h, P, 40, 0.6), { tone: "mid" }));
  const top = TOP + 1.6 + h;
  out.push(L(k.knurl(x, y, r, top - 6, top, 40, P, 0.3), { tone: "lo" }));
  out.push(L(k.sideArc(x, y, r, top - 6, P, 32), { tone: "faint" }));
  out.push(L(k.ring(x, y, r - 3, top, P, 32), { tone: "lo" }));
  out.push(D([at([x, y, top])], { size: 0.6, tone: "mid" }));
  return out.join("");
}

function dial() {
  const out = [];
  const { x, y, r, h } = DIAL;
  out.push(S(k.cylinder(x, y, r + 2.4, TOP, 1.2, P, 56), { tone: "mid" }));
  out.push(S(k.cylinder(x, y, r, TOP + 1.2, h - 1.2, P, 56, 0.6), { tone: "hi", crease: "lo" }));
  out.push(L(k.ring(x, y, r - 2, DIAL_TOP, P, 56), { tone: "lo" }));
  const from = RATE.from * Math.PI * 2;
  const span = RATE.span * Math.PI * 2;
  const ticks = k.radialTicks(x, y, r - 2.6, 28, 7, DIAL_TOP, [1.4, 3], P, from, span);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(k.faceTextSvg(k.topMatrix([x - 6, y + 9], DIAL_TOP, P, "x"), "₹/H", { size: 3.2, tone: "lo" }));
  return out.join("");
}

// The needle, from the model: the hourly rate sweeps it from the first tick to the last (in turns).
function rateTurn(rate) {
  const share = Math.min(1, Math.max(0, (rate - RATE.min) / (RATE.max - RATE.min)));
  return RATE.from + share * RATE.span;
}

const body = [
  plate(),
  housing(),
  dial(),
  `<g transform="${k.topMatrix([DIAL.x, DIAL.y], DIAL_TOP + 0.2, P, "x")}"><path data-part="needle" class="iso-line" data-tone="hi" data-free="start" d="M0 3V${-(DIAL.r - 4)}" transform="rotate(${f1(rateTurn(600) * 360)})" style="stroke-width:1.1"/></g>`,
  `<g data-part="hub">${L(k.ring(DIAL.x, DIAL.y, 1.6, DIAL_TOP + 0.2, P, 16), { tone: "mid" })}${D([at([DIAL.x, DIAL.y, DIAL_TOP + 0.2])], { size: 0.6, tone: "hi" })}</g>`,
  knob(),
];

const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  className: "hc-svg",
  label:
    "A mechanical hour counter on a bench plate: a cast housing with six number drums behind a window on its front, a knurled reset knob and a small dial for the cost of an hour on top. The drums show the working hours freed each year.",
  body,
});


const art = `// Generated by figure/counter/build.mjs. Do not edit by hand.
export const COUNTER_SVG = ${JSON.stringify(svg)};
export const COUNTER = ${JSON.stringify({ drums: DRUMS, pitch: PITCH, rate: RATE })} as const;
`;
writeFileSync(join(SITE, "src", "figures", "counter-art.ts"), art);
console.log("wrote src/figures/counter-art.ts");

if (process.argv.includes("--page")) {
  const css = ["src/styles/tokens.css", "src/figures/counter.css"].map((f) => readFileSync(join(SITE, f), "utf8")).join("\n");
  const PAGE_EXTRA = `<style>${css}</style>`;
  const plateBody = k.plateHtml({
    fig: "Fig. 6",
    title: "Hour counter",
    hint: "Move the sliders",
    readout: "₹13,80,000",
    body: `<div class="iso-stage hc">${svg}</div>`,
  });
  for (const theme of ["light"]) {
    const html = k.pageHtml({ title: "Hour counter", theme, body: PAGE_EXTRA + plateBody });
    writeFileSync(join(HERE, `counter-${theme}.html`), html);
    console.log(`wrote figure/counter/counter-${theme}.html`);
  }
}
