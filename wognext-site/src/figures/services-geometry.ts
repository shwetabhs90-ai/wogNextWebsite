// The Services figures (FIG. 2 to 4): the typewriter, the balance and the gear train. Their worlds,
// the one camera they share with every drawing on the page, and the parts that change shape as they
// move (the balance's beam and pointer, the gears' bodies). The build (figure/services/build.mjs)
// draws the static machines from these numbers and calls these builders for the rest pose; the page
// (services-live.ts) calls the same builders each frame, so the two can't drift apart.
// World units are about 1 px of the real thing: x across, y toward the viewer, z up.
import * as k from "./workline-kit.ts";
// @ts-expect-error: the kit's turned-part module is plain JavaScript
import * as G from "../../figure/kit/lathe.mjs";
import { CAMERA } from "./camera.ts";

export const WIDTH = 500;
export const HEIGHT = 400;
const PAD = 16;

type Plan = { x: number; y: number; w: number; d: number; r: number };
type Pt = [number, number];
type P3 = [number, number, number];
export type Projection = k.Projection;

export const f2 = (n: number) => Math.round(n * 100) / 100;
const DEG = Math.PI / 180;

// ---------------------------------------------------------------------------------------------
// FIG. 3, the balance: a beam on a knife edge over a cast pillar. The left pan holds a ream of
// paper (the hours of work), the right pan a fan of licence cards (the cost). Tilt is the beam's
// turn about its knife edge, positive when the left (paper) end goes down.
export const BAL = {
  plate: { x: -118, y: -50, w: 236, d: 100, r: 9 } as Plan,
  plateH: 8,
  footH: 5,
  pivot: [0, 0, 112] as P3, // the centre knife's edge, along y
  arm: 84, // pivot to the end pins
  pinZ: 5.6, // the end pins' height above the pivot, in the beam
  // The beam's outline about the pivot (x along it, z up), extruded across y.
  beam: [[-88, 3.2], [0, 2], [88, 3.2], [88, 8], [0, 13], [-88, 8]] as Pt[],
  beamY: 2.5,
  knife: [[-2.4, 2.2], [2.4, 2.2], [0, 0]] as Pt[],
  knifeY: 4.5,
  boss: { x: 4, z0: 3, z1: 11, y0: 2.5, y1: 9.5 },
  pointer: { w: 0.8, z0: -71, z1: 6, y0: 9.5, y1: 11 },
  tip: [[-2.2, -71], [2.2, -71], [0, -80]] as Pt[],
  scale: { r0: 66, r1: 84, span: 16, y0: 7.6, y1: 8.8 },
  rest: 4 * DEG, // where it settles: the paper outweighs the cards
  stop: -7 * DEG, // against the right stop pin, where it starts
  stopX: 40,
  pan: { r: 30, drop: 72.4 }, // the pan rim's depth below its end pin
};

/** A point of the beam (pivot frame, x along, z up) turned by `tilt`, in the world. */
export function beamPoint([x, z]: Pt, tilt: number): P3 {
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  // Positive tilt drops the left (negative x) end.
  return [BAL.pivot[0] + x * c - z * s, BAL.pivot[1], BAL.pivot[2] + x * s + z * c];
}

/** How far an end pin has moved from its rest place at `tilt`, in the world (the pans follow it). */
export function panShift(side: -1 | 1, tilt: number): P3 {
  const now = beamPoint([side * BAL.arm, BAL.pinZ], tilt);
  const rest = beamPoint([side * BAL.arm, BAL.pinZ], BAL.rest);
  return [now[0] - rest[0], 0, now[2] - rest[2]];
}

const along = (y0: number) => G.frameOf([BAL.pivot[0], y0, BAL.pivot[2]], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
const turnedPoly = (poly: Pt[], tilt: number): Pt[] =>
  poly.map(([x, z]) => {
    const [wx, , wz] = beamPoint([x, z], tilt);
    return [wx - BAL.pivot[0], wz - BAL.pivot[2]];
  });
const rect = (x0: number, z0: number, x1: number, z1: number): Pt[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** The beam's moving pieces at `tilt`: each a prism across y, back to front, with its true shape. */
export function beamPieces(tilt: number) {
  const { boss, pointer } = BAL;
  const pin = (side: number) => {
    const out: Pt[] = [];
    for (let i = 0; i < 16; i++) out.push([side * BAL.arm + 1.5 * Math.cos((i / 16) * Math.PI * 2), BAL.pinZ + 1.5 * Math.sin((i / 16) * Math.PI * 2)]);
    return out;
  };
  return [
    { name: "beam.knife", poly: turnedPoly(BAL.knife, tilt), y0: -BAL.knifeY, y1: BAL.knifeY, tone: "mid" as k.Tone },
    { name: "beam.pinL", poly: turnedPoly(pin(-1), tilt), y0: -6.5, y1: 6.5, tone: "mid" },
    { name: "beam.pinR", poly: turnedPoly(pin(1), tilt), y0: -6.5, y1: 6.5, tone: "mid" },
    { name: "beam.body", poly: turnedPoly(BAL.beam, tilt), y0: -BAL.beamY, y1: BAL.beamY, tone: "mid" },
    { name: "beam.boss", poly: turnedPoly(rect(-boss.x, boss.z0, boss.x, boss.z1), tilt), y0: boss.y0, y1: boss.y1, tone: "mid" },
    { name: "beam.pointer", poly: turnedPoly(rect(-pointer.w, pointer.z0, pointer.w, pointer.z1), tilt), y0: pointer.y0, y1: pointer.y1, tone: "mid" },
    { name: "beam.tip", poly: turnedPoly(BAL.tip, tilt), y0: pointer.y0, y1: pointer.y1, tone: "hi", lit: true },
  ];
}

/** The beam's markup at `tilt`. */
export function beamSvg(P: Projection, tilt: number) {
  const out: string[] = [];
  for (const piece of beamPieces(tilt)) {
    const F = along(piece.y0);
    const paths = G.prismOf(F, piece.poly, 0, piece.y1 - piece.y0, P);
    let inner = "";
    if (piece.name === "beam.body") {
      // A groove along the beam's front face, and the two screws holding the boss on.
      const front = (x: number, z: number) => k.iso(G.add3(beamPoint([x, z], tilt), [0, BAL.beamY, 0]) as P3, P);
      inner = k.lineSvg(k.pathOf([front(-80, 6.4), front(-6, 9.9)]) + k.pathOf([front(6, 9.9), front(80, 6.4)]), { tone: "faint" });
      // The rider scale: notches down from the top edge of each arm, every 8, a longer one every 4th.
      const top = (x: number) => 13 - (Math.abs(x) / 88) * 5;
      const notches: string[] = [];
      for (let x = 8; x <= 80; x += 8) for (const side of [-1, 1]) notches.push(k.pathOf([front(side * x, top(x)), front(side * x, top(x) - (x % 32 === 0 ? 2.6 : 1.4))]));
      inner += k.lineSvg(notches.join(""), { tone: "lo" });
    }
    if (piece.name === "beam.boss") {
      const face = (x: number, z: number) => k.iso(G.add3(beamPoint([x, z], tilt), [0, BAL.boss.y1, 0]) as P3, P);
      inner = k.dotsSvg([face(-2.4, 9.2), face(2.4, 9.2)], { size: 0.45 });
    }
    out.push(k.solidSvg(paths, { tone: piece.tone as k.Tone, inner, className: piece.lit ? "sv-lit-part" : undefined }));
  }
  return out.join("");
}

// ---------------------------------------------------------------------------------------------
// FIG. 4, the gear train: five spur gears on arbors over a cast bed, from a small pilot gear to the
// largest, stepping from the plate's front-left corner to its back-right. Module 2.4: a gear's pitch
// radius is 1.2 times its tooth count.
export const GEAR = {
  plate: { x: 0, y: 0, w: 0, d: 0, r: 9 } as Plan, // fitted round the train below
  plateH: 8,
  footH: 5,
  teeth: [7, 11, 16, 24, 34],
  module: 2.4,
  /** Each mesh's direction from the smaller gear to the next, in degrees from +x. */
  turns: [-35, -30, -5, 0],
  z: 16, // the gears' underside, on their pedestals
  h: 3.6,
  lift: 14, // how far a gear sits up its arbor before it engages
  addendum: 2.4,
  dedendum: 3,
};

/** The controller's place from the pilot's centre: the plate's corner behind the pilot. */
export const CONTROLLER = { x0: -12, x1: 20, y0: -72, y1: -46 };

export const GEARS = (() => {
  const out: { c: Pt; r: number; n: number; hub: number; holes: number }[] = [];
  let c: Pt = [0, 0];
  const radius = (n: number) => (n * GEAR.module) / 2;
  GEAR.teeth.forEach((n, i) => {
    if (i > 0) {
      const d = radius(GEAR.teeth[i - 1]) + radius(n);
      const a = GEAR.turns[i - 1] * DEG;
      c = [c[0] + d * Math.cos(a), c[1] + d * Math.sin(a)];
    }
    const r = radius(n);
    out.push({ c, r, n, hub: i === 0 ? 4.6 : Math.min(10, 4 + r * 0.13), holes: r >= 20 ? Math.min(6, Math.round(r / 8)) : 0 });
  });
  // Centre the train on the plate, with the controller in the corner behind the pilot (CONTROLLER).
  const tip = GEAR.addendum + 1;
  const xs = [...out.flatMap((g) => [g.c[0] - g.r - tip, g.c[0] + g.r + tip]), CONTROLLER.x0];
  const ys = [...out.flatMap((g) => [g.c[1] - g.r - tip, g.c[1] + g.r + tip]), CONTROLLER.y0];
  const dx = -(Math.min(...xs) + Math.max(...xs)) / 2;
  const dy = -(Math.min(...ys) + Math.max(...ys)) / 2;
  out.forEach((g) => (g.c = [g.c[0] + dx, g.c[1] + dy]));
  GEAR.plate = { x: Math.min(...xs) + dx - 12, y: Math.min(...ys) + dy - 10, w: Math.max(...xs) - Math.min(...xs) + 24, d: Math.max(...ys) - Math.min(...ys) + 18, r: 9 };
  return out;
})();

/**
 * Gear i's angle as a + b * (the pilot's angle). Each mesh is phased so a tooth of the smaller gear
 * sits in a gap of the larger along the line between their centres, and the larger turns back at
 * the ratio of their radii.
 */
export const PHASE = (() => {
  const out = [{ a: 0, b: 1 }];
  for (let i = 1; i < GEARS.length; i++) {
    const prev = GEARS[i - 1];
    const gear = GEARS[i];
    const alpha = Math.atan2(gear.c[1] - prev.c[1], gear.c[0] - prev.c[0]);
    const ratio = prev.r / gear.r;
    const { a, b } = out[i - 1];
    out.push({ a: alpha + Math.PI - Math.PI / gear.n - ratio * (a - alpha), b: -ratio * b });
  }
  return out;
})();

/** A gear's outline in plan, turned by `angle`: trapezoid teeth on a root circle. */
export function gearRing(i: number, angle: number): Pt[] {
  const { c, r, n } = GEARS[i];
  const tip = r + GEAR.addendum;
  const root = r - GEAR.dedendum;
  const pitch = (Math.PI * 2) / n;
  const out: Pt[] = [];
  const at = (rad: number, a: number): Pt => [c[0] + rad * Math.cos(a), c[1] + rad * Math.sin(a)];
  for (let t = 0; t < n; t++) {
    const m = angle + t * pitch; // the tooth's centre line
    // Tooth: 0.40 of the pitch wide at the pitch circle, narrower at the tip; the gap is wider (backlash).
    const halfRoot = pitch * 0.27;
    const halfTip = pitch * 0.13;
    out.push(at(root, m - pitch / 2));
    const arc = 1; // the root between two teeth is a straight run at this size
    for (let j = 1; j < arc; j++) out.push(at(root, m - pitch / 2 + ((pitch / 2 - halfRoot) * j) / arc));
    out.push(at(root, m - halfRoot));
    out.push(at(tip, m - halfTip));
    out.push(at(tip, m + halfTip));
    out.push(at(root, m + halfRoot));
    for (let j = 1; j < arc; j++) out.push(at(root, m + halfRoot + ((pitch / 2 - halfRoot) * j) / arc));
  }
  return out;
}

/** The lightening holes of gear i at `angle`: [x, y, radius] in plan. */
export function gearHoles(i: number, angle: number): [number, number, number][] {
  const { c, r, holes, hub } = GEARS[i];
  if (!holes) return [];
  const mid = (hub + 3 + r - GEAR.dedendum - 4) / 2;
  const size = Math.min(((r - GEAR.dedendum - 4 - hub - 3) / 2) * 0.82, ((Math.PI * mid) / holes) * 0.62);
  return Array.from({ length: holes }, (_, j) => {
    const a = angle + Math.PI / holes + (j * Math.PI * 2) / holes;
    return [c[0] + mid * Math.cos(a), c[1] + mid * Math.sin(a), size] as [number, number, number];
  });
}

/** Gear i's markup at `angle`, lifted `lift` up its arbor. */
export function gearSvg(P: Projection, i: number, angle: number, lift = 0) {
  const { c, r, hub } = GEARS[i];
  const z0 = GEAR.z + lift;
  const z1 = z0 + GEAR.h;
  const ring = gearRing(i, angle);
  const paths = k.extrude(ring, z0, GEAR.h, P, { convex: false });
  const inner: string[] = [];
  // A turned groove just inside the roots, and the holes, recessed into the web.
  inner.push(k.lineSvg(k.ring(c[0], c[1], r - GEAR.dedendum - 1.6, z1, P, 32), { tone: "faint" }));
  // The holes go through the web: the far side of each hole's wall in shade, and the bench seen
  // through where the top and bottom openings overlap.
  const holes = gearHoles(i, angle);
  if (holes.length) {
    const cam = k.cameraOf(P);
    const drop = GEAR.h * cam.cosE * cam.k;
    const walls: string[] = [];
    const through: string[] = [];
    for (const [x, y, s] of holes) {
      const [cx, cy] = k.iso([x, y, z1], P);
      const a = s * cam.k;
      const b = a * cam.sinE;
      walls.push(k.pathOf(k.circleRing(x, y, s, 18).map(([px, py]: Pt) => k.iso([px, py, z1], P)), true));
      const low: Pt[] = [];
      const high: Pt[] = [];
      for (let j = 0; j <= 10; j++) {
        const u = -1 + (2 * j) / 10;
        const h = b * Math.sqrt(Math.max(0, 1 - u * u));
        const lower = cy + h;
        const upper = cy + drop - h;
        if (upper <= lower) {
          low.push([cx + u * a, lower]);
          high.push([cx + u * a, upper]);
        }
      }
      if (low.length > 1) through.push(k.pathOf([...low, ...high.reverse()], true));
    }
    inner.push(`<path class="iso-shade" data-shade="1" d="${walls.join("")}"/>`, `<path class="sv-through" d="${through.join("")}"/>`, k.lineSvg(walls.join(""), { tone: "lo" }));
  }
  // A punch mark on the web, so the turn reads on the smallest gear too.
  const mark = (rad: number) => k.iso([c[0] + rad * Math.cos(angle), c[1] + rad * Math.sin(angle), z1], P);
  inner.push(k.dotsSvg([mark(Math.max(hub + 1.6, r - GEAR.dedendum - 3.4))], { size: 0.55, tone: "mid" }));
  return k.solidSvg(paths, { tone: "mid", inner: inner.join("") });
}

/** The arbor each gear turns on: a post from its pedestal to a retaining nut. */
export const ARBOR = { r: 2, head: 6, hubH: 2.8, nut: 37.4, nutH: 1.6, top: 39.8 };

/** The part of gear i's arbor that shows under it when it is lifted (none at rest). */
export function lowPostSvg(P: Projection, i: number, lift: number) {
  if (lift < 0.05) return "";
  const { c } = GEARS[i];
  return k.solidSvg(k.cylinder(c[0], c[1], ARBOR.r, GEAR.z, lift, P, 16), { tone: "mid" });
}

/** Gear i's hub boss, lifted with it, and the arbor from its top up to the nut. */
export function hubSvg(P: Projection, i: number, lift: number) {
  const { c, hub } = GEARS[i];
  const z = GEAR.z + GEAR.h + lift;
  const top = z + ARBOR.hubH;
  const ring = k.lineSvg(k.ring(c[0], c[1], hub - 1.4, top, P, 28), { tone: "faint" });
  const boss = k.solidSvg(k.cylinder(c[0], c[1], hub, z, ARBOR.hubH, P, 32), { tone: "mid", inner: ring, className: i === 0 ? "sv-lit-part" : undefined });
  const post = ARBOR.nut - top > 0.05 ? k.solidSvg(k.cylinder(c[0], c[1], ARBOR.r, top, ARBOR.nut - top, P, 16), { tone: "mid" }) : "";
  return boss + post;
}

// ---------------------------------------------------------------------------------------------
// FIG. 2, the typewriter: a desk machine with four rows of keys, a carriage that steps one letter
// pitch at each stroke and returns at each line's end, and a sheet that rises a line at each return.
// An AI module is clipped to its right side, its cable into the carriage rail's end socket.
export const TW = {
  plate: { x: -104, y: -70, w: 222, d: 142, r: 9 } as Plan,
  plateH: 8,
  footH: 5,
  body: { x: -90, y: -56, w: 180, d: 116, r: 10 } as Plan, // the lower body, z 3 to 22
  housing: { x: -86, y: -56, w: 172, d: 52, r: 8 } as Plan, // the upper housing, z 22 to 40
  deck: 22,
  top: 40,
  rows: [
    { y: 48, n: 8, z: 24 },
    { y: 37, n: 9, z: 27 },
    { y: 26, n: 9, z: 30 },
    { y: 15, n: 8, z: 33 },
  ],
  pitchX: 13,
  key: { r: 4.4, h: 2, gap: 5.2, travel: 2.6, stem: 1.1 },
  // The carriage: its plate slides on the housing's rails; the platen's axis is along x.
  carriage: { half: 72, y0: -52, y1: -20, z0: 41.5, z1: 44.5 },
  platen: { y: -36, z: 55, r: 10, half: 64 },
  sheet: { half: 40, z0: 46, z1: 110, margin: 6 },
  pitch: 2.4, // one letter
  line: 5.2, // one line feed, along the sheet
  first: 70, // the height on the table plane where the line being typed sits
  print: [0, -26, 55] as P3, // where the type strikes the platen
  rest: 7, // the letter the carriage rests at (reduced motion and the build)
};
const TABLE = { y0: -46, z0: 44.5, y1: -64, z1: 96 };
/** The paper table's front face: y at a height z. */
export const tableY = (z: number) => TABLE.y0 + ((TABLE.y1 - TABLE.y0) * (z - TABLE.z0)) / (TABLE.z1 - TABLE.z0);
/** Where the carriage stands for the k-th letter of a line: that letter's place is at the print point. */
export const carriageAt = (letter: number) => TW.sheet.half - TW.sheet.margin - TW.pitch * letter;
/** The sheet's plane: a point (u along the line from the sheet's left edge, w up the table) in the world, with the carriage at c. */
export function sheetPoint(c: number, u: number, w: number): P3 {
  const z = TW.sheet.z0 + w * Math.cos(SHEET_TILT);
  return [c - TW.sheet.half + u, tableY(z) + 0.6, z];
}
export const SHEET_TILT = Math.atan2(TABLE.y0 - TABLE.y1, TABLE.z1 - TABLE.z0);
/** The SVG matrix that draws sheet coordinates (u right, w up the sheet) in place, carriage at c. */
export function sheetMatrix(P: Projection, c: number) {
  const o = k.iso(sheetPoint(c, 0, 0), P);
  const u = k.iso(sheetPoint(c, 1, 0), P);
  const w = k.iso(sheetPoint(c, 0, 1), P);
  // Sheet y runs down the sheet, as SVG's does: a stroke at y = -w sits w up from the bottom edge.
  return `matrix(${f2(u[0] - o[0])} ${f2(u[1] - o[1])} ${f2(o[0] - w[0])} ${f2(o[1] - w[1])} ${f2(o[0])} ${f2(o[1])})`;
}
/** What it types: lines of words, drawn as inked strokes (no letters at this size). */
export const TEXT = [
  "Weekly report: sales up nine",
  "per cent, two new accounts and",
  "the Pune office opens in May.",
  "Draft the client letter, then",
  "summarise the board minutes",
  "and file the expense claims.",
  "Book the March workshop room",
  "and send the agenda to all.",
];
export const lineOf = (i: number) => TEXT[((i % TEXT.length) + TEXT.length) % TEXT.length];
/** Up the sheet from its bottom edge to the line being typed, and between lines. */
export const LINE_W = (TW.first - TW.sheet.z0) / Math.cos(Math.atan2(18, 51.5));
/** A line's strokes in sheet coordinates: its first `upto` letters, at height w on the sheet. */
export function lineD(text: string, upto: number, w: number) {
  const out: string[] = [];
  let start = -1;
  const n = Math.min(upto, text.length);
  for (let i = 0; i <= n; i++) {
    const letter = i < n && text[i] !== " ";
    if (letter && start < 0) start = i;
    if (!letter && start >= 0) {
      const u0 = TW.sheet.margin + start * TW.pitch;
      const u1 = TW.sheet.margin + i * TW.pitch - 0.5;
      out.push(`M${f2(u0)} ${f2(-w)}H${f2(u1)}`);
      start = -1;
    }
  }
  return out.join("");
}

/** The keys' plan places: row r, key j. */
export function keyAt(r: number, j: number): Pt {
  const row = TW.rows[r];
  return [(j - (row.n - 1) / 2) * TW.pitchX + (r % 2 ? 3 : 0), row.y];
}


// ---------------------------------------------------------------------------------------------
// The camera: the page's one azimuth and elevation, each machine centred in its own 5:4 frame. They
// share one scale, except the gear train: its train runs almost level across the screen, so at the
// others' scale it sits short in its frame. It is drawn 1.22 times larger, cropped at the ends of its
// bench plate, so the three carry about the same inked area (docs/EDIT-1.md, item 5). `shift` moves
// a machine down its frame, in drawing units, to centre what is inked (measured from the captures).
const unit: Projection = { origin: [0, 0], scale: 1, azimuth: CAMERA.azimuth, elevation: CAMERA.elevation };
function boxOf(points: P3[]) {
  const flat = points.map((p) => k.iso(p, unit));
  const xs = flat.map(([x]: Pt) => x);
  const ys = flat.map(([, y]: Pt) => y);
  return { left: Math.min(...xs), right: Math.max(...xs), up: Math.min(...ys), down: Math.max(...ys) };
}
const corners = (pl: Plan, z0: number, z1: number) => k.boxCorners(pl, z0, z1) as P3[];
export const BOUNDS: Record<"balance" | "gears" | "typewriter", P3[]> = {
  balance: [...corners(BAL.plate, -BAL.plateH - BAL.footH, 0), [0, 0, 128], [-88, 0, 124], [88, 0, 124]],
  // The train, not its plate: the gears' rims and arbor tops, the motor and the controller. The
  // plate's ends run out of the frame.
  gears: [
    ...GEARS.flatMap(({ c, r }) =>
      [0, 1, 2, 3, 4, 5, 6, 7].flatMap((j) => {
        const a = (j / 8) * Math.PI * 2;
        const x = c[0] + (r + GEAR.addendum) * Math.cos(a);
        const y = c[1] + (r + GEAR.addendum) * Math.sin(a);
        return [[x, y, GEAR.z], [x, y, GEAR.z + GEAR.h]] as P3[];
      }),
    ),
    ...GEARS.map(({ c }) => [c[0], c[1], ARBOR.top] as P3),
    ...GEARS.slice(0, 1).flatMap(({ c }) => corners({ x: c[0] - 11, y: c[1] - 11, w: 22, d: 22, r: 0 }, 0, 16)),
    ...GEARS.slice(0, 1).flatMap(({ c }) => corners({ x: c[0] + CONTROLLER.x0, y: c[1] + CONTROLLER.y0, w: CONTROLLER.x1 - CONTROLLER.x0, d: CONTROLLER.y1 - CONTROLLER.y0, r: 0 }, 0, 16)),
  ],
  typewriter: [...corners(TW.plate, -TW.plateH - TW.footH, 0), [0, -70, 112]],
};
const SCALE = Math.min(
  ...[BOUNDS.typewriter, BOUNDS.balance].map((points) => {
    const b = boxOf(points);
    return Math.min((WIDTH - PAD * 2) / (b.right - b.left), (HEIGHT - PAD * 2) / (b.down - b.up));
  }),
);
const FRAME = { typewriter: { size: 1, shift: 8 }, balance: { size: 1, shift: 0 }, gears: { size: 1.22, shift: -42 } };
function centred(points: P3[], { size, shift }: { size: number; shift: number }): Projection {
  const b = boxOf(points);
  const scale = SCALE * size;
  return {
    origin: [WIDTH / 2 - ((b.left + b.right) / 2) * scale, HEIGHT / 2 + shift - ((b.up + b.down) / 2) * scale],
    scale,
    azimuth: CAMERA.azimuth,
    elevation: CAMERA.elevation,
  };
}
export const PROJ = {
  balance: centred(BOUNDS.balance, FRAME.balance),
  gears: centred(BOUNDS.gears, FRAME.gears),
  typewriter: centred(BOUNDS.typewriter, FRAME.typewriter),
};
