// The hour counter's geometry, as one function any figure can place: FIG. 6 draws it on its own
// bench plate, and the work line's station 4 places the same counter on its pedestal.
//
//   counterParts(P, { origin, scale, id, withPlate, rate, audit })  returns the counter's SVG markup
//
// P is the caller's projection (the shared camera, src/figures/camera.ts). The counter's own world
// (about 1 unit per px; x, y on the bench, z up; the window faces +y) is placed with its base centre
// at `origin` in the caller's world and scaled by `scale`. `id` keeps clip and gradient ids unique.
// Live parts: [data-drum="i"] (translate(0 -q*PITCH) in the face plane) and [data-part="needle"]
// (a group: the needle and its tip, .hc-needle-tip). [data-part="dial"] and [data-part="knob"] wrap
// the rate dial and the reset knob, for the page's highlights and the knob's press.
// (rotate(deg), from rateTurn). The drums are the one lit part.
//
// What it is: a cast housing bolted down by two foot brackets. Six number drums ride one shaft along
// x; carry pinions on a lay shaft behind them turn the next drum on at each roll-over, and a detent
// spring holds the units drum on a digit. The window on the front shows a digit of each drum; an
// inspection opening cut in the top cover shows the drum stack, the pinions and the spring. The
// drum shaft leaves the right side through a bearing block and a coupling to a drive shaft on a
// pillow block: that is where a machine drives it.
import * as k from "../kit/iso-kit.mjs";
import * as G from "../kit/lathe.mjs";

// ---------- The counter's world ----------
export const PLATE = { x: -132, y: -70, w: 288, d: 166, r: 9 };
export const PLATE_H = 10;
export const FOOT_H = 5;

export const BODY = { x: -86, y: -32, w: 172, d: 74, r: 12 };
const BODY_Z = 0;
export const TOP = 92;
const FRONT = BODY.y + BODY.d; // 42, the face with the window
const SIDE = BODY.x + BODY.w; // 86
const WALL = 4;

export const DRUMS = 6;
const DRUM_W = 19;
const DRUM_GAP = 2.4;
const ROW_W = DRUMS * DRUM_W + (DRUMS - 1) * DRUM_GAP;
const WIN = { x0: -ROW_W / 2 - 3, x1: ROW_W / 2 + 3, z0: 51, z1: 75, r: 3, depth: 7 };
const BEZEL = { x0: WIN.x0 - 7, x1: WIN.x1 + 7, z0: WIN.z0 - 7, z1: WIN.z1 + 7, r: 6, depth: 1.6 };
const MID_Z = (WIN.z0 + WIN.z1) / 2; // 63, the drum axis height
export const PITCH = 13; // one digit step on the drum face, in plane units: the next digits show, foreshortened
const DIGIT_SIZE = 12;
const DIGIT_DROP = 2.2; // the window's top lip hides the top of the drum face; centre the digit in what shows

// The drum stack inside.
const DRUM_R = 14;
const RIM_R = 14.6;
const AXIS_Y = FRONT - BEZEL.depth - WIN.depth - RIM_R - 0.2; // the drums' front clears the window's back
const AXIS_Z = MID_Z;
const SHAFT_R = 2.2;
const LAY = { y: AXIS_Y - 20.6, z: AXIS_Z + 4, r: 1.4, pinion: 5, width: 2.2 };
// The detent: a spring from the back wall presses a pawl down the top of the tens drum, above the
// drums where the notch shows it.
const SPRING = { r: 2.2, turns: 9, pawl: 3 };

// The cutaway: a notch through the top-front edge over the right three drums and the spring, down to
// just above the window's bezel, so the drum stack shows over the front wall.
const OPEN = { x0: 2, x1: SIDE - WALL - 2, y0: LAY.y - 6 };
const FLOOR_Z = BODY_Z + 8;
const CUT_Z = 85; // the notch floor in the front wall: BEZEL.z1 + 3

// The top: rate dial at the left, reset knob and lever between it and the opening.
export const DIAL = { x: -52, y: 4, r: 17, h: 4 };
const DIAL_TOP = TOP + DIAL.h;
export const KNOB = { x: -16, y: -14, r: 8, h: 8 };
const LEVER = { x: -16, y: 6, len: 18 };
export const RATE = { min: 200, max: 3000, from: -0.38, span: 0.76 }; // needle sweep, in turns

// The drive train on the right.
const BEARING = { x0: SIDE, x1: SIDE + 8, half: 10 };
const COUPLING = { x0: SIDE + 18, x1: SIDE + 28, r: 6 };
const PILLOW = { x0: SIDE + 38, x1: SIDE + 50, half: 9 };
const DRIVE_END = SIDE + 56;

const drumX0 = (i) => -ROW_W / 2 + (DRUMS - 1 - i) * (DRUM_W + DRUM_GAP); // drum i shows 10^i, from the right

/** The corners that bound the counter in its own world, for fitting a camera. */
export const counterBounds = (withPlate = true) =>
  withPlate
    ? [...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0), ...k.boxCorners(BODY, 0, TOP + KNOB.h + 4)]
    : [...k.boxCorners({ x: BODY.x - 16, y: BODY.y, w: DRIVE_END - BODY.x + 16, d: BODY.d, r: 0 }, 0, TOP + KNOB.h + 4)];

/** The needle's turn, in turns, for an hourly rate. */
export function rateTurn(rate) {
  const share = Math.min(1, Math.max(0, (rate - RATE.min) / (RATE.max - RATE.min)));
  return RATE.from + share * RATE.span;
}

/** The same camera, moved so the counter's origin lands at `origin` and its units are `scale` of the caller's. */
export function placed(P, origin = [0, 0, 0], scale = 1) {
  return { ...P, origin: k.iso(origin, P), scale: P.scale * scale };
}

// The audit's module (kit/audit.mjs), handed in by a build that runs the audit.
let AUDIT = null;
export function useAudit(module) {
  AUDIT = module;
}

const f1 = (n) => Number(n.toFixed(2));

/**
 * The counter's SVG markup. With `audit` (a recorder from kit/audit.mjs, made with the same placed
 * projection), the turned parts and the blocks they touch go into it with their true shapes, and are
 * drawn in the order it settles.
 */
export function counterParts(Pcaller, { origin = [0, 0, 0], scale = 1, id = "hc", withPlate = false, rate = 600, audit = null } = {}) {
  const P = placed(Pcaller, origin, scale);
  const A = audit ? AUDIT : null;
  const at = (point) => k.iso(point, P);
  const S = (paths, style) => k.solidSvg(paths, style);
  const L = (d, style) => k.lineSvg(d, style);
  const D = (points, style) => k.dotsSvg(points, style);
  const byDepth = (points) => [...points].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
  const planeOf = (y) => k.sideMatrix([0, y], 0, P, "left");
  const flat = (x0, z0, x1, z1, r, steps = 6) =>
    k.pathOf(k.roundedPlan({ x: x0, y: z0, w: x1 - x0, d: z1 - z0, r }, steps).map(([u, z]) => [u, -z]), true);
  const box = (x0, x1, y0, y1, z0, z1, style, r = 1, bevel = 0.4) =>
    S(k.slabOf({ x: x0, y: y0, w: x1 - x0, d: y1 - y0, r }, z0, z1 - z0, P, 3, bevel), style);
  const along = (x, y, z) => G.frameOf([x, y, z], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const acrossY = (x, y, z) => G.frameOf([x, y, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]);

  // Items the audit settles, or a plain painter's list by depth without it. `shapes` is a function so
  // nothing is built when no audit runs.
  const mech = [];
  const drive = [];
  const put = (list, name, centre, svg, shapes) => {
    list.push({ name, centre, svg });
    if (A) audit.put({ piece: "counter", at: centre, svg, name, shapes: shapes(A).map((s) => audit.solid(s)) });
  };
  const ground = (make) => A && audit.solid(make(A));

  // A window cut into the front face: walls drawn by facing; the back plane holds `back`.
  let clips = 0;
  function recess({ x0, x1, z0, z1, r, depth }, y, back = "", backClass = "hc-well", inside = "") {
    const clip = `${id}-clip-${clips++}`;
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
      `<clipPath id="${clip}"><path transform="${planeOf(y)}" d="${shape}"/></clipPath>`,
      `<g clip-path="url(#${clip})">`,
      `<path class="iso-top" d="${tops.join("")}"/>`,
      ...sides.map((d, shade) => (d.length ? `<path class="iso-shade" data-shade="${shade}" d="${d.join("")}"/>` : "")),
      `<g transform="${planeOf(y - depth)}"><path class="${backClass}" d="${shape}"/>${back}<path class="iso-line" data-tone="faint" d="${shape}"/></g>`,
      inside,
      `</g>`,
      `<g transform="${planeOf(y)}"><path class="iso-line" data-tone="lo" d="${shape}"/></g>`,
    ].join("");
  }

  // ---------- Bench plate ----------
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
    const strip = { x: -110, y: PLATE.y + PLATE.d - 15, w: 244, d: 7, r: 1 };
    out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
    const ticks = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.8, 0.6, [2, 3.6], P);
    out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
    out.push(D([at([strip.x + 2, strip.y + 3.5, 0.6]), at([strip.x + strip.w - 2, strip.y + 3.5, 0.6])], { size: 0.45 }));
    return out.join("");
  }

  // ---------- Foot brackets: an L of plate under each end, bolted down and to the housing ----------
  function bracket(side) {
    const out = [];
    const x0 = side < 0 ? BODY.x - 16 : SIDE;
    const x1 = side < 0 ? BODY.x : SIDE + 16;
    const y0 = BODY.y + 10;
    const y1 = FRONT - 10;
    const web = side < 0 ? [BODY.x - 3, BODY.x] : [SIDE, SIDE + 3];
    out.push(box(x0, x1, y0, y1, 0, 3, { tone: "mid" }, 1.4, 0.4));
    out.push(box(web[0], web[1], y0, y1, 3, 26, { tone: "mid" }, 0.8, 0.3));
    const bx = side < 0 ? x0 + 6 : x1 - 6;
    for (const y of [y0 + 7, y1 - 7]) {
      out.push(S(k.cylinder(bx, y, 3, 3, 1.8, P, 20), { tone: "mid" }));
      out.push(L(k.lineOnTop([bx - 2, y], [bx + 2, y], 4.8, P), { tone: "lo" }));
    }
    if (side > 0) out.push(D([at([SIDE + 3, y0 + 8, 18]), at([SIDE + 3, y1 - 8, 18])], { size: 0.5, tone: "mid" }));
    return out.join("");
  }

  // ---------- Housing ----------
  function housing() {
    const out = [`<path class="iso-halo" d="${k.haloOf(BODY, 0, 6, P)}" style="filter:blur(5px)"/>`];
    const seam = k.sideSeam(BODY, BODY_Z + 14, P);
    out.push(S(k.slabOf(BODY, BODY_Z, TOP - BODY_Z, P, 10, 1.6), { tone: "mid", inner: L(seam, { tone: "lo" }) }));
    const cover = k.insetPlan(BODY, 5);
    out.push(L(k.planOutline(cover, TOP, P, 8), { tone: "lo" }));
    const coverScrews = k.corners(cover, 6);
    out.push(L(coverScrews.map(([x, y]) => k.ring(x, y, 1.8, TOP, P, 14)).join(""), { tone: "lo" }));
    out.push(D(coverScrews.map(([x, y]) => at([x, y, TOP])), { size: 0.45 }));
    // Cast ribs on the right side, clear of the bearing block, standing on the parting seam.
    for (const y of [BODY.y + 12, BODY.y + 20, BODY.y + 28]) out.push(box(SIDE, SIDE + 1.6, y - 1.2, y + 1.2, BODY_Z + 14, TOP - 10, { tone: "mid" }, 0.6, 0.2));
    // Corner screws on the right side: a ring and a dot each.
    const sideScrews = [[BODY.y + 7, TOP - 6], [FRONT - 7, TOP - 6], [FRONT - 7, BODY_Z + 20]];
    out.push(L(sideScrews.map(([y, z]) => k.sideRing([SIDE, y, z], 1.8, "x", P, 14)).join(""), { tone: "lo" }));
    out.push(D(sideScrews.map(([y, z]) => at([SIDE, y, z])), { size: 0.45, tone: "mid" }));
    // The front: a raised panel outline, the drum window, a maker's plate and its screws.
    out.push(`<g transform="${planeOf(FRONT)}"><path class="iso-line" data-tone="faint" d="${flat(BODY.x + 6, BODY_Z + 20, SIDE - 6, TOP - 6, 6)}"/></g>`);
    out.push(recess(BEZEL, FRONT, "", "hc-bezel", recess(WIN, FRONT - BEZEL.depth, windowDrums(), "hc-well")));
    out.push(D([[BEZEL.x0 + 3, BEZEL.z1 - 3], [BEZEL.x1 - 3, BEZEL.z1 - 3], [BEZEL.x0 + 3, BEZEL.z0 + 3], [BEZEL.x1 - 3, BEZEL.z0 + 3]].map(([x, z]) => at([x, FRONT, z])), { size: 0.5, tone: "mid" }));
    const name = { x0: -30, x1: 30, z0: BODY_Z + 24, z1: BODY_Z + 36 };
    out.push(`<g transform="${planeOf(FRONT)}">`);
    out.push(L(flat(name.x0, name.z0, name.x1, name.z1, 1.2), { tone: "lo" }));
    out.push(L([48, 40, 28].map((w, i) => `M${-w / 2} ${-(name.z1 - 3 - i * 3)}H${w / 2}`).join(""), { tone: "lo", free: true }));
    out.push(`</g>`);
    out.push(D([at([name.x0 - 4, FRONT, (name.z0 + name.z1) / 2]), at([name.x1 + 4, FRONT, (name.z0 + name.z1) / 2])], { size: 0.5, tone: "mid" }));
    out.push(opening());
    return out.join("");
  }

  // Six strips of digits in the window, one per drum. Each strip carries 8 9 0 1 … 9 0 1, PITCH apart,
  // so the digits above and below the current one show, fading into the drum's turn.
  function windowDrums() {
    const cz = -MID_Z;
    const g = (name) => `${id}-${name}`;
    const out = [
      `<defs><linearGradient id="${g("turn")}" gradientUnits="userSpaceOnUse" x1="0" y1="${f1(-WIN.z1)}" x2="0" y2="${f1(-WIN.z0)}">`,
      `<stop offset="0" class="hc-drum-stop" stop-opacity="1"/><stop offset="0.2" class="hc-drum-stop" stop-opacity="0.5"/><stop offset="0.36" class="hc-drum-stop" stop-opacity="0"/>`,
      `<stop offset="0.64" class="hc-drum-stop" stop-opacity="0"/><stop offset="0.8" class="hc-drum-stop" stop-opacity="0.5"/><stop offset="1" class="hc-drum-stop" stop-opacity="1"/>`,
      `</linearGradient><linearGradient id="${g("curve")}" gradientUnits="userSpaceOnUse" x1="0" y1="${f1(-WIN.z1)}" x2="0" y2="${f1(-WIN.z0)}">`,
      `<stop offset="0" class="hc-shadow" stop-opacity="0.42"/><stop offset="0.3" class="hc-shadow" stop-opacity="0"/>`,
      `<stop offset="0.7" class="hc-shadow" stop-opacity="0"/><stop offset="1" class="hc-shadow" stop-opacity="0.42"/>`,
      `</linearGradient></defs>`,
    ];
    for (let i = 0; i < DRUMS; i++) {
      const x0 = drumX0(i);
      const cx = x0 + DRUM_W / 2;
      const face = flat(x0, WIN.z0, x0 + DRUM_W, WIN.z1, 0);
      out.push(`<path class="hc-drum" d="${face}"/>`);
      const digits = [];
      for (let d = -2; d <= 11; d++) {
        const value = ((d % 10) + 10) % 10;
        digits.push(`<text x="${f1(cx)}" y="${f1(cz + DIGIT_DROP + d * PITCH + DIGIT_SIZE * 0.36)}">${value}</text>`);
      }
      out.push(`<g class="hc-digits" data-drum="${i}" font-size="${DIGIT_SIZE}" text-anchor="middle">${digits.join("")}</g>`);
      out.push(`<path d="${face}" fill="url(#${g("turn")})"/><path d="${face}" fill="url(#${g("curve")})"/>`);
    }
    for (let i = 1; i < DRUMS; i++) {
      const x = -ROW_W / 2 + i * (DRUM_W + DRUM_GAP) - DRUM_GAP / 2;
      out.push(`<path class="hc-spacer" d="${flat(x - DRUM_GAP / 2, WIN.z0, x + DRUM_GAP / 2, WIN.z1, 0)}"/>`);
    }
    return out.join("");
  }

  // ---------- Inside: the drum stack, the carry pinions, the detent ----------
  function mechanism() {
    const inner0 = BODY.x + WALL;
    const innerLen = SIDE - WALL - inner0;
    // The drum shaft, wall to wall: drawn as the pieces that show between the drums.
    const inner1 = inner0 + innerLen;
    const drumEdges = Array.from({ length: DRUMS }, (_, i) => [drumX0(i), drumX0(i) + DRUM_W]).sort((a, b) => a[0] - b[0]);
    const between = (edges, from, to) => {
      const out = [];
      let x = from;
      for (const [a, b] of edges) {
        if (a > x) out.push([x, a]);
        x = b;
      }
      if (to > x) out.push([x, to]);
      return out;
    };
    between(drumEdges, inner0, inner1).forEach(([a, b], n) => {
      const F = along(a, AXIS_Y, AXIS_Z);
      put(mech, `counter.shaft${n}`, [(a + b) / 2, AXIS_Y, AXIS_Z], S(G.disc(0, b - a, SHAFT_R, F, P), { tone: "mid" }), (A) => [A.disc(F, 0, b - a, SHAFT_R, { name: `counter.shaft${n}`, owner: "stack" })]);
    });
    // The drums: a barrel with a toothed carry rim at each side, and a line at each digit's edge.
    for (let i = 0; i < DRUMS; i++) {
      const x0 = drumX0(i);
      const F = along(x0, AXIS_Y, AXIS_Z);
      const profile = [[0, RIM_R], [1, RIM_R], [1, DRUM_R], [DRUM_W - 1, DRUM_R], [DRUM_W - 1, RIM_R], [DRUM_W, RIM_R]];
      const ribs = k.fadedSvg(G.ribsOf(F, 1, DRUM_W - 1, DRUM_R, 10, P, { phase: 0.31, fade: [0.05, 0.4] }), { tone: "faint" });
      const teeth = k.fadedSvg(G.ribsOf(F, DRUM_W - 1, DRUM_W, RIM_R, 20, P, { fade: [0.05, 0.4] }), { tone: "lo" });
      const svg = `<g class="hc-barrel">${S(G.solidOf(profile, F, P), { tone: "hi", crease: "lo" })}${ribs}${teeth}</g>`;
      put(mech, `counter.drum${i}`, [x0 + DRUM_W / 2, AXIS_Y, AXIS_Z], svg, (A) => [A.solid(F, profile, { name: `counter.drum${i}`, owner: "stack" })]);
    }
    // The lay shaft (the pieces between pinions), and a carry pinion in each gap between drums.
    const pinionEdges = Array.from({ length: DRUMS - 1 }, (_, n) => {
      const cx = -ROW_W / 2 + (n + 1) * (DRUM_W + DRUM_GAP) - DRUM_GAP / 2;
      return [cx - LAY.width / 2, cx + LAY.width / 2];
    });
    between(pinionEdges, inner0, inner1).forEach(([a, b], n) => {
      const F = along(a, LAY.y, LAY.z);
      put(mech, `counter.lay${n}`, [(a + b) / 2, LAY.y, LAY.z], S(G.disc(0, b - a, LAY.r, F, P), { tone: "mid" }), (A) => [A.disc(F, 0, b - a, LAY.r, { name: `counter.lay${n}`, owner: "carry" })]);
    });
    for (let i = 1; i < DRUMS; i++) {
      const cx = -ROW_W / 2 + i * (DRUM_W + DRUM_GAP) - DRUM_GAP / 2;
      const F = along(cx - LAY.width / 2, LAY.y, LAY.z);
      const teeth = k.fadedSvg(G.ribsOf(F, 0, LAY.width, LAY.pinion, 8, P, { fade: [0.05, 0.4] }), { tone: "lo" });
      put(mech, `counter.pinion${i}`, [cx, LAY.y, LAY.z], S(G.disc(0, LAY.width, LAY.pinion, F, P), { tone: "mid" }) + teeth, (A) => [A.disc(F, 0, LAY.width, LAY.pinion, { name: `counter.pinion${i}`, owner: "carry" })]);
    }
    // The detent: a boss on the back wall, a spring, and a pawl resting on the top of the tens drum.
    const px = drumX0(1) + DRUM_W / 2;
    const pz0 = AXIS_Z + RIM_R + 0.1;
    const pz = pz0 + SPRING.pawl;
    const pawl = [AXIS_Y - SPRING.pawl, AXIS_Y + SPRING.pawl];
    const wallFace = BODY.y + WALL;
    const bossF = acrossY(px, wallFace, pz);
    put(mech, "counter.boss", [px, wallFace + 1.5, pz], S(G.disc(0, 3, SPRING.r + 1.4, bossF, P), { tone: "mid" }), (A) => [A.disc(bossF, 0, 3, SPRING.r + 1.4, { name: "counter.boss", owner: "detent" })]);
    const coil = k.coil(wallFace + 3, pawl[0], [px, pz], SPRING.r, SPRING.turns, "y", P);
    const springLine = [[px, wallFace + 3, pz], [px, pawl[0], pz]];
    put(mech, "counter.spring", [px, (wallFace + pawl[0]) / 2, pz], L(coil.back, { tone: "lo" }) + L(coil.front, { tone: "mid" }), (A) => [A.tube(springLine, SPRING.r, { name: "counter.spring", owner: "detent" })]);
    put(mech, "counter.pawl", [px, AXIS_Y, pz], box(px - 3, px + 3, pawl[0], pawl[1], pz0, pz + 3, { tone: "mid" }, 0.6, 0.2), (A) => [A.box([px - 3, pawl[0], pz0], [px + 3, pawl[1], pz + 3], { name: "counter.pawl", owner: "detent" })]);
  }

  // The notch: the cut faces of the cover and the front wall, the dark inside, and the mechanism.
  function opening() {
    const clip = `${id}-open`;
    const { x0, x1, y0 } = OPEN;
    const y1 = FRONT;
    const poly = (pts) => k.pathOf(pts.map(at), true);
    const hole = poly([[x0, y0, TOP], [x1, y0, TOP], [x1, y1, TOP], [x1, y1, CUT_Z], [x0, y1, CUT_Z], [x0, y1, TOP]]);
    const backWall = poly([[x0, y0, TOP], [x1, y0, TOP], [x1, y0, FLOOR_Z], [x0, y0, FLOOR_Z]]);
    const leftWall = poly([[x0, y0, TOP], [x0, y1, TOP], [x0, y1, FLOOR_Z], [x0, y0, FLOOR_Z]]);
    const floor = poly([[x0, y0, FLOOR_Z], [x1, y0, FLOOR_Z], [x1, y1, FLOOR_Z], [x0, y1, FLOOR_Z]]);
    // The cut section of the cover (a band WALL deep round the hole) and of the front wall's lip.
    const coverCut = poly([[x0, y0, TOP], [x0, y1 - WALL, TOP], [x0, y1 - WALL, TOP - WALL], [x0, y0, TOP - WALL]]);
    const lip = box(x0, x1, y1 - WALL, y1, CUT_Z - 12, CUT_Z, { tone: "mid", crease: "faint" }, 0, 0);
    const order = (a, b) => (A ? a.key - b.key : k.depthOf(a.centre, P) - k.depthOf(b.centre, P));
    const inside = mech.slice().sort(order).map((it) => it.svg).join("");
    return [
      `<clipPath id="${clip}"><path d="${hole}"/></clipPath>`,
      `<g clip-path="url(#${clip})">`,
      `<path class="hc-inside" data-shade="0" d="${hole}"/>`,
      `<path class="hc-inside" data-shade="0" d="${floor}"/>`,
      `<path class="hc-inside" data-shade="1" d="${backWall}"/>`,
      `<path class="hc-inside" data-shade="2" d="${leftWall}"/>`,
      `<path class="iso-top" d="${coverCut}"/>`,
      inside,
      lip,
      `</g>`,
      L(hole, { tone: "mid" }),
    ].join("");
  }

  // ---------- The drive train on the right ----------
  function driveTrain() {
    const y = AXIS_Y;
    const z = AXIS_Z;
    const bearing = box(BEARING.x0, BEARING.x1, y - BEARING.half, y + BEARING.half, z - BEARING.half, z + BEARING.half, { tone: "mid" }, 1.4, 0.4);
    const face = L(k.sideRing([BEARING.x1, y, z], 6, "x", P, 28) + k.sideRing([BEARING.x1, y, z], 3.2, "x", P, 20), { tone: "lo" });
    const bolts = D([[y - 7, z + 7], [y + 7, z + 7], [y - 7, z - 7], [y + 7, z - 7]].map(([yy, zz]) => at([BEARING.x1, yy, zz])), { size: 0.5, tone: "mid" });
    put(drive, "counter.bearing", [BEARING.x0 + 4, y, z], bearing + face + bolts, (A) => [A.box([BEARING.x0, y - BEARING.half, z - BEARING.half], [BEARING.x1, y + BEARING.half, z + BEARING.half], { name: "counter.bearing", owner: "drive" })]);
    const sF = along(BEARING.x1, y, z);
    const sLen = COUPLING.x0 - BEARING.x1;
    put(drive, "counter.out-shaft", [(BEARING.x1 + COUPLING.x0) / 2, y, z], S(G.disc(0, sLen, SHAFT_R, sF, P), { tone: "mid" }), (A) => [A.disc(sF, 0, sLen, SHAFT_R, { name: "counter.out-shaft", owner: "drive" })]);
    const cF = along(COUPLING.x0, y, z);
    const cLen = COUPLING.x1 - COUPLING.x0;
    const seamArc = L(G.arcOf(cF, cLen / 2, COUPLING.r, P), { tone: "lo" });
    const bolt = D(G.dotsOf(cF, cLen / 2 - 2.4, COUPLING.r, 6, P, { phase: 0.4 }), { size: 0.45, tone: "mid" });
    put(drive, "counter.coupling", [COUPLING.x0 + cLen / 2, y, z], S(G.disc(0, cLen, COUPLING.r, cF, P, { bevel: 0.5 }), { tone: "mid" }) + seamArc + bolt, (A) => [A.disc(cF, 0, cLen, COUPLING.r, { name: "counter.coupling", owner: "drive" })]);
    // The drive shaft: from the coupling into the pillow block, and out of its far side to the end.
    for (const [a, b, name] of [[COUPLING.x1, PILLOW.x0, "counter.drive-shaft"], [PILLOW.x1, DRIVE_END, "counter.drive-end"]]) {
      const F = along(a, y, z);
      const end = name.endsWith("end") ? L(G.circleOf(F, b - a, SHAFT_R * 0.45, P, 12), { tone: "faint" }) : "";
      put(drive, name, [(a + b) / 2, y, z], S(G.disc(0, b - a, SHAFT_R, F, P), { tone: "mid" }) + end, (A) => [A.disc(F, 0, b - a, SHAFT_R, { name, owner: "drive" })]);
    }
    // The pillow block that carries the drive shaft, bolted to the bench.
    const pz = z + PILLOW.half;
    const foot = box(PILLOW.x0 - 4, PILLOW.x1 + 4, y - PILLOW.half - 4, y + PILLOW.half + 4, 0, 3, { tone: "mid" });
    const block = box(PILLOW.x0, PILLOW.x1, y - PILLOW.half, y + PILLOW.half, 3, pz, { tone: "mid" }, 1.2, 0.4);
    const pface = L(k.sideRing([PILLOW.x1, y, z], 4.6, "x", P, 24), { tone: "lo" });
    const pbolts = D([at([PILLOW.x0 - 2, y + PILLOW.half + 2, 3]), at([PILLOW.x1 + 2, y + PILLOW.half + 2, 3])], { size: 0.5, tone: "mid" });
    put(drive, "counter.pillow", [(PILLOW.x0 + PILLOW.x1) / 2, y, pz / 2], foot + block + pface + pbolts, (A) => [A.box([PILLOW.x0 - 4, y - PILLOW.half - 4, 0], [PILLOW.x1 + 4, y + PILLOW.half + 4, 3], { name: "counter.pillow-foot", owner: "drive" }), A.box([PILLOW.x0, y - PILLOW.half, 3], [PILLOW.x1, y + PILLOW.half, pz], { name: "counter.pillow", owner: "drive" })]);
  }

  // ---------- On top: the rate dial, the reset knob and lever ----------
  function knob() {
    const out = [];
    const { x, y, r, h } = KNOB;
    const top = TOP + 1.6 + h;
    out.push(S(k.cylinder(x, y, r + 3, TOP, 1.6, P, 40), { tone: "mid" }));
    out.push(S(k.cylinder(x, y, r, TOP + 1.6, h, P, 40, 0.6), { tone: "mid" }));
    out.push(L(k.knurl(x, y, r, top - 5, top, 36, P, 0.3), { tone: "lo" }));
    out.push(L(k.sideArc(x, y, r, top - 5, P, 32), { tone: "faint" }));
    out.push(L(k.ring(x, y, r - 3, top, P, 32), { tone: "lo" }));
    out.push(D([at([x, y, top])], { size: 0.6, tone: "mid" }));
    // The reset lever on its pivot boss, pointing toward the window.
    out.push(S(k.cylinder(LEVER.x, LEVER.y, 3.4, TOP, 2.4, P, 24), { tone: "mid" }));
    out.push(box(LEVER.x - 1.6, LEVER.x + 1.6, LEVER.y, LEVER.y + LEVER.len, TOP + 2.4, TOP + 4, { tone: "mid" }, 0.6, 0.2));
    out.push(S(k.cylinder(LEVER.x, LEVER.y + LEVER.len, 2.6, TOP + 2.4, 3.6, P, 20, 0.4), { tone: "mid" }));
    out.push(D([at([LEVER.x, LEVER.y, TOP + 4])], { size: 0.55, tone: "mid" }));
    return `<g data-part="knob">${out.join("")}</g>`;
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
    out.push(k.faceTextSvg(k.topMatrix([x - 5, y + 8], DIAL_TOP, P, "x"), "₹/H", { size: 3, tone: "lo" }));
    // The needle turns as one group; its last 3 units are the tip, which lights while the rate is moved.
    out.push(
      `<g transform="${k.topMatrix([x, y], DIAL_TOP + 0.2, P, "x")}"><g data-part="needle" transform="rotate(${f1(rateTurn(rate) * 360)})">` +
        `<path class="iso-line" data-tone="hi" data-free="start" d="M0 3V${-(r - 4)}" style="stroke-width:1.1"/>` +
        `<path class="iso-line hc-needle-tip" data-tone="hi" data-free="end" d="M0 ${-(r - 7)}V${-(r - 4)}" style="stroke-width:1.1"/></g></g>`,
    );
    out.push(L(k.ring(x, y, 1.6, DIAL_TOP + 0.2, P, 16), { tone: "mid" }));
    out.push(D([at([x, y, DIAL_TOP + 0.2])], { size: 0.6, tone: "hi" }));
    return `<g data-part="dial">${out.join("")}</g>`;
  }

  // The housing's walls and the bench, as fixed ground for the audit.
  const wall = (min, max, name) => ground((A) => A.box(min, max, { name, ground: true, owner: "housing" }));
  wall([BODY.x, BODY.y, BODY_Z], [SIDE, BODY.y + WALL, TOP], "stand.back-wall");
  wall([BODY.x, BODY.y, BODY_Z], [BODY.x + WALL, FRONT, TOP], "stand.left-wall");
  wall([SIDE - WALL, BODY.y, BODY_Z], [SIDE, FRONT, TOP], "stand.right-wall");
  wall([BODY.x, BODY.y, BODY_Z], [SIDE, FRONT, FLOOR_Z], "stand.floor");
  wall([PLATE.x, PLATE.y, -PLATE_H], [PLATE.x + PLATE.w, PLATE.y + PLATE.d, 0], "stand.plate");

  mechanism();
  driveTrain();
  if (A) {
    A.settle(audit, P);
    const keys = new Map(audit.items.map((it) => [it.name, it.key]));
    for (const list of [mech, drive]) for (const it of list) it.key = keys.get(it.name) ?? 0;
  }
  const order = (a, b) => (A ? a.key - b.key : k.depthOf(a.centre, P) - k.depthOf(b.centre, P));
  const driveSvg = drive.slice().sort(order).map((it) => it.svg).join("");

  return [withPlate ? plate() : "", bracket(-1), housing(), dial(), knob(), bracket(1), driveSvg].join("");
}
