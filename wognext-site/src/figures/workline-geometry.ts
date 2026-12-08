// FIG. 5, the work line: the world, the camera, and the parts that change shape while it runs (the
// trays, whose paper stacks press down at station 3). The build (figure/workline/build.mjs) draws the
// static machine from the same numbers and calls these builders for the rest pose, so the page and
// the build can't drift apart. World units are about 1 px of the real thing: x runs along the line,
// y across it (+y toward the viewer), z up. Every position a moving part passes through comes from
// workline.model.ts.
import * as k from "./workline-kit.ts";
import { CAMERA } from "./camera.ts";
import { LINE, TRAY, TRAYS, laneU, pushersAt, stackHeight, type Task } from "../workline.model.ts";

export const WIDTH = 1200;
export const HEIGHT = 620;

// ---------- The world ----------
export const BENCH = { x: 22, y: -132, w: 928, d: 234, r: 10 };
export const BENCH_H = 14;
export const FOOT_H = 6;

export const BELT = { x0: 50, x1: 810, y0: -24, y1: 32, z: LINE.beltTop };
export const FRAME = { back: -31, front: 35, t: 4, z0: 8, z1: 22 };
export const DRUM_R = 10.5;
export const DRUM_Z = LINE.beltTop - 2 - DRUM_R; // the belt (2 thick) runs on the drums' tops

/** A tray: a pallet on two runners, paper on its left, a cartridge socket and a tag holder on its right. */
export const TRAY_PLAN = { w: 48, d: 40 };
const RUN = TRAY.runner;
const PALLET = TRAY.height;
export const PAPER = { x0: -21, x1: 8, y0: -15, y1: 13 };
export const SOCKET = { x0: 12, x1: 22, y0: -15, y1: -3, h: 4 };
export const HOLDER = { x0: 12, x1: 22, y0: 10, y1: 16, h: 4 };
export const TAG = { x0: 13.5, x1: 20.5, y: 12.6, t: 0.8, h: 9 };
export const CART = { x0: 12.6, x1: 21.4, y0: -14.4, y1: -3.6, h: 16 };

export const P = k.fitProjection(
  [
    ...k.boxCorners(BENCH, -BENCH_H - FOOT_H, 0),
    [LINE.press + 17, -100, 168], // the press head
    [LINE.scan, -46, 132], // the arch
    [LINE.out, 64, 160], // the output gantry
    [400, -128, 40],
  ],
  WIDTH,
  HEIGHT,
  { pad: 12, azimuth: CAMERA.azimuth, elevation: CAMERA.elevation },
);

export const at = (p: k.Point3) => k.iso(p, P);
export const depth = (p: k.Point3) => k.depthOf(p, P);
export const S = (paths: k.SolidPaths, style?: k.SolidStyle) => k.solidSvg(paths, style);
export const L = (d: string, style?: k.LineStyle) => k.lineSvg(d, style);
export const D = (points: k.Flat[], style?: { size?: number; tone?: k.Tone }) => k.dotsSvg(points, style);
export const plan = (x0: number, x1: number, y0: number, y1: number, r = 0.6) => ({ x: x0, y: y0, w: x1 - x0, d: y1 - y0, r });
export const f2 = (n: number) => Math.round(n * 100) / 100;

/** The screen offset of a world move, for `translate()` on a pre-built group. */
export function shift([dx, dy, dz]: k.Point3): [number, number] {
  const [ax, ay] = at([0, 0, 0]);
  const [bx, by] = at([dx, dy, dz]);
  return [bx - ax, by - ay];
}

// ---------- Trays ----------
type Box = { name: string; plan: k.Plan; z: number; h: number };

/** The parts of a tray standing at the origin (its runners' bottom at z = 0), for the audit. */
export function trayBoxes(task: Task, height = stackHeight(task.now)): Box[] {
  const { w, d } = TRAY_PLAN;
  return [
    { name: "runner.back", plan: plan(-w / 2 + 3, w / 2 - 3, -d / 2 + 4, -d / 2 + 9, 0.5), z: 0, h: RUN },
    { name: "runner.front", plan: plan(-w / 2 + 3, w / 2 - 3, d / 2 - 9, d / 2 - 4, 0.5), z: 0, h: RUN },
    { name: "pallet", plan: plan(-w / 2, w / 2, -d / 2, d / 2, 2.4), z: RUN, h: PALLET },
    { name: "paper", plan: plan(PAPER.x0, PAPER.x1, PAPER.y0, PAPER.y1, 0.8), z: RUN + PALLET, h: Math.max(0.5, height) },
    { name: "socket", plan: plan(SOCKET.x0, SOCKET.x1, SOCKET.y0, SOCKET.y1, 0.8), z: RUN + PALLET, h: SOCKET.h },
    { name: "holder", plan: plan(HOLDER.x0, HOLDER.x1, HOLDER.y0, HOLDER.y1, 0.6), z: RUN + PALLET, h: HOLDER.h },
  ];
}

const SHEET = 2; // one sheet line every 2 units up the stack's sides

/** The paper stack, drawn as the task's object: every one is paper, so every one can press down. */
function paperSvg(task: Task, height: number, z0: number): string {
  const h = Math.max(0.5, height);
  const top = z0 + h;
  const pl = plan(PAPER.x0, PAPER.x1, PAPER.y0, PAPER.y1, 0.8);
  const lines: string[] = [];
  for (let z = z0 + SHEET; z < top - 0.8; z += SHEET) lines.push(k.sideSeam(pl, z, P, 2));
  const out: string[] = [];
  const object = task.object;
  // A board or folder under the stack for the tasks that come on one.
  if (object === "invoices" || object === "policies") {
    const board = object === "invoices" ? plan(PAPER.x0 - 2, PAPER.x1 + 2, PAPER.y0 - 2.5, PAPER.y1 + 2, 1.4) : plan(PAPER.x0 - 2.5, PAPER.x1 + 1.5, PAPER.y0 - 1.5, PAPER.y1 + 2.5, 0.6);
    out.push(S(k.slabOf(board, z0, 1, P, 3), { tone: "mid", crease: "none" }));
    if (object === "policies") {
      // The folder's tab, on its front edge.
      out.push(S(k.slabOf(plan(PAPER.x0 + 4, PAPER.x0 + 13, PAPER.y1 + 2.5, PAPER.y1 + 5, 0.8), z0, 1, P, 3), { tone: "mid", crease: "none" }));
    }
  }
  const zs = object === "invoices" || object === "policies" ? z0 + 1 : z0;
  const paper = k.slabOf(plan(PAPER.x0, PAPER.x1, PAPER.y0, PAPER.y1, 0.8), zs, Math.max(0.5, top - zs), P, 2);
  const sheetLines = lines.length ? L(lines.join(""), { tone: "faint" }) : "";
  out.push(S(paper, { tone: "hi", inner: sheetLines }));
  // What's printed or fixed on the top sheet.
  const X = (u: number) => PAPER.x0 + u * (PAPER.x1 - PAPER.x0);
  const Y = (v: number) => PAPER.y0 + v * (PAPER.y1 - PAPER.y0);
  const onTop = (a: [number, number], b: [number, number]) => k.lineOnTop(a, b, top, P);
  if (object === "envelopes") {
    // The top envelope's flap, and a band round the bundle.
    out.push(L(onTop([X(0), Y(0)], [X(0.5), Y(0.42)]) + onTop([X(0.5), Y(0.42)], [X(1), Y(0)]), { tone: "lo" }));
    const bx0 = X(0.68);
    const bx1 = X(0.8);
    out.push(L(onTop([bx0, PAPER.y0], [bx0, PAPER.y1]) + onTop([bx1, PAPER.y0], [bx1, PAPER.y1]), { tone: "mid" }));
    out.push(L(k.segment([bx0, PAPER.y1, zs], [bx0, PAPER.y1, top], P) + k.segment([bx1, PAPER.y1, zs], [bx1, PAPER.y1, top], P), { tone: "mid" }));
  } else if (object === "invoices") {
    // The board's clip across the back edge, and the invoice's ruled lines.
    out.push(S(k.slabOf(plan(X(0.25), X(0.75), PAPER.y0 - 1.5, PAPER.y0 + 3.5, 0.8), top, 1.6, P, 3), { tone: "mid" }));
    out.push(L([0.3, 0.46, 0.62].map((v) => onTop([X(0.12), Y(v)], [X(0.88), Y(v)])).join(""), { tone: "lo", free: true }));
    out.push(L(onTop([X(0.6), Y(0.8)], [X(0.88), Y(0.8)]), { tone: "mid", free: true }));
  } else if (object === "sheets") {
    // A printed spreadsheet: its grid on the top sheet.
    const rows = [0.18, 0.34, 0.5, 0.66, 0.82].map((v) => onTop([X(0.08), Y(v)], [X(0.92), Y(v)]));
    const cols = [0.08, 0.36, 0.64, 0.92].map((u) => onTop([X(u), Y(0.18)], [X(u), Y(0.82)]));
    out.push(L(rows.join("") + cols.join(""), { tone: "lo" }));
  } else if (object === "notepad") {
    // A spiral along the back edge, and handwriting lines.
    out.push(L([0.22, 0.38, 0.54, 0.7].map((v) => onTop([X(0.16), Y(v)], [X(v < 0.6 ? 0.86 : 0.6), Y(v)])).join(""), { tone: "lo", free: true }));
    const coils = Array.from({ length: 7 }, (_, i) => X(0.1 + i * 0.13));
    out.push(L(coils.map((x) => k.ring(x, PAPER.y0 + 1.6, 1.1, top, P, 10)).join(""), { tone: "mid" }));
  } else if (object === "drafts") {
    // A staple at the corner and the draft's paragraphs.
    out.push(L(onTop([X(0.06), Y(0.14)], [X(0.18), Y(0.06)]), { tone: "hi" }));
    out.push(L([0.3, 0.42, 0.54, 0.7, 0.82].map((v, i) => onTop([X(0.12), Y(v)], [X(i % 2 ? 0.7 : 0.88), Y(v)])).join(""), { tone: "lo", free: true }));
  } else {
    // A policy: a heading rule and numbered clauses.
    out.push(L(onTop([X(0.12), Y(0.16)], [X(0.6), Y(0.16)]), { tone: "mid", free: true }));
    out.push(L([0.34, 0.5, 0.66, 0.82].map((v) => onTop([X(0.22), Y(v)], [X(0.88), Y(v)])).join(""), { tone: "lo", free: true }));
    out.push(D([0.34, 0.5, 0.66, 0.82].map((v) => at([X(0.13), Y(v), top])), { size: 0.45, tone: "mid" }));
  }
  return out.join("");
}

export type TrayLook = { height: number; tag: number; seated: number; cartridge: number; litCartridge?: boolean };

/**
 * A tray at the origin (its runners' bottom at z = 0). `tag` and `seated` run 0..1: the tag plate
 * drops into its holder, and the cartridge sinks into its socket. The tag and the cartridge only
 * show once they leave the station that holds them, so before that they're left out.
 */
export function traySvg(task: Task, look: TrayLook): string {
  const { w, d } = TRAY_PLAN;
  const z1 = RUN + PALLET;
  const out: string[] = [];
  out.push(`<path class="iso-halo wl-tray-halo" d="${k.haloOf(plan(-w / 2, w / 2, -d / 2, d / 2, 3), 0, 2, P)}"/>`);
  for (const y0 of [-d / 2 + 4, d / 2 - 9]) out.push(S(k.slabOf(plan(-w / 2 + 3, w / 2 - 3, y0, y0 + 5, 0.5), 0, RUN, P, 2), { tone: "lo", crease: "none" }));
  const pallet = plan(-w / 2, w / 2, -d / 2, d / 2, 2.4);
  out.push(S(k.slabOf(pallet, RUN, PALLET, P, 4, 0.6), { tone: "mid", inner: L(k.sideSeam(pallet, RUN + 1.6, P, 4), { tone: "faint" }) }));
  // A groove round the pallet top, and four rivets.
  out.push(L(k.planOutline(k.insetPlan(pallet, 2.2), z1, P, 4), { tone: "faint" }));
  out.push(D(k.corners(pallet, 4).map(([x, y]) => at([x, y, z1])), { size: 0.45, tone: "mid" }));
  // Back to front by depth: socket and cartridge, paper, tag holder and tag.
  const socket = () => {
    const parts = [S(k.slabOf(plan(SOCKET.x0, SOCKET.x1, SOCKET.y0, SOCKET.y1, 0.8), z1, SOCKET.h, P, 3), { tone: "mid" })];
    parts.push(L(k.planOutline(plan(CART.x0, CART.x1, CART.y0, CART.y1, 0.4), z1 + SOCKET.h, P, 2), { tone: "lo" }));
    if (look.cartridge > 0) parts.push(cartridgeSvg(task, [0, 0, z1 + SOCKET.h + (1 - look.seated) * 20 - look.seated * 4], look.litCartridge));
    return parts.join("");
  };
  const paper = () => paperSvg(task, look.height, z1);
  const holder = () => {
    const parts = [S(k.slabOf(plan(HOLDER.x0, HOLDER.x1, HOLDER.y0, HOLDER.y1, 0.6), z1, HOLDER.h, P, 2), { tone: "mid" })];
    parts.push(L(k.lineOnTop([TAG.x0 - 0.6, TAG.y], [TAG.x1 + 0.6, TAG.y], z1 + HOLDER.h, P), { tone: "hi" }));
    if (look.tag > 0) parts.push(tagSvg(task, z1 + HOLDER.h - 3 + (1 - look.tag) * 46));
    return parts.join("");
  };
  const parts = [
    { key: depth([17, -9, z1]), svg: socket },
    { key: depth([-6, -1, z1]), svg: paper },
    { key: depth([17, 13, z1]), svg: holder },
  ].sort((a, b) => a.key - b.key);
  for (const p of parts) out.push(p.svg());
  return out.join("");
}

/** The tag plate: a thin plate standing in its holder, its rank as a group of engraved notches. */
export function tagSvg(task: Task, z: number): string {
  const pl = plan(TAG.x0, TAG.x1, TAG.y - TAG.t / 2, TAG.y + TAG.t / 2, 0.2);
  const out = [S(k.slabOf(pl, z, TAG.h, P, 2), { tone: "hi" })];
  // Hours as a row of short rules on its face: one per 5 h, so the tag says what the gauge read.
  const marks = Math.round(task.now / 5);
  const face = TAG.y + TAG.t / 2;
  const step = (TAG.x1 - TAG.x0 - 2) / Math.max(1, marks);
  const rules = Array.from({ length: marks }, (_, i) => k.segment([TAG.x0 + 1 + step * (i + 0.5), face, z + TAG.h - 1.6], [TAG.x0 + 1 + step * (i + 0.5), face, z + TAG.h - 4.2], P));
  out.push(L(rules.join(""), { tone: "lo", free: true }));
  return out.join("");
}

/** The notch profile that tells a tool's cartridge from the others: a code of six steps on its top. */
export const NOTCHES: number[][] = [
  [0, 1, 0, 1, 0, 1],
  [1, 1, 0, 0, 1, 1],
  [0, 0, 1, 1, 0, 0],
  [1, 0, 1, 0, 0, 1],
  [0, 1, 1, 0, 1, 0],
  [1, 0, 0, 1, 1, 0],
];

/** A cartridge whose bottom sits at `o` (relative to its socket's x, y): a block with a notched top. */
export function cartridgeSvg(task: Task, o: k.Point3, lit = false): string {
  const index = Math.max(0, ["Copilot in Outlook", "Power Automate with AI Builder", "Copilot in Excel", "Copilot in Teams", "ChatGPT", "Microsoft 365 Copilot Chat"].indexOf(task.tool));
  return cartridgeAt(index, [CART.x0 + o[0], CART.y0 + o[1], o[2]], lit);
}

/** Cartridge `index` (one per tool) with its back-left-bottom corner at `o`. */
export function cartridgeAt(index: number, o: k.Point3, lit = false): string {
  const w = CART.x1 - CART.x0;
  const dd = CART.y1 - CART.y0;
  const [x0, y0, z0] = o;
  const body = k.slabOf(plan(x0, x0 + w, y0, y0 + dd, 0.6), z0, CART.h - 2, P, 2, 0.4);
  const out = [S(body, { tone: "hi", lit, className: lit ? "wl-lit-part" : undefined, inner: L(k.sideSeam(plan(x0, x0 + w, y0, y0 + dd, 0.6), z0 + 3, P, 2), { tone: "faint" }) })];
  // The key: six teeth along the top, raised where the code says 1.
  const code = NOTCHES[index % NOTCHES.length];
  const tooth = w / code.length;
  code.forEach((bit, i) => {
    if (!bit) return;
    const tx = x0 + i * tooth;
    out.push(S(k.slabOf(plan(tx + 0.15, tx + tooth - 0.15, y0 + 1.2, y0 + dd - 1.2, 0.2), z0 + CART.h - 2, 2, P, 2), { tone: "hi", lit, className: lit ? "wl-lit-part" : undefined }));
  });
  return out.join("");
}

/**
 * Which slot of the painted order a tray belongs in, from where it is: in its rank lane (between that
 * lane's dividers), on the belt, or in one of the output rack's two bays.
 */
export function slotOf(p: { u: number; v: number }): string {
  if (p.v < -14 && p.u < LINE.press) return `lane-${6 - Math.round((p.u - LINE.lane0) / LINE.laneStep)}`;
  if (p.v < -14) return "stack-back";
  if (p.v > 30) return "stack-front";
  return "belt";
}

// ---------- Parts the page moves ----------

/**
 * EE5: the drive motor's knurled knob at the near end (it runs along +y from the motor, toward the
 * viewer): its end face's centre and radius, and the index mark on that face, turned `deg` from
 * straight up, from the boss (r 2.2) to near the rim. The build draws it at 0; the page turns it.
 */
export const KNOB = { x: BELT.x0, y: FRAME.front + FRAME.t + 10 + 46, z: DRUM_Z, r: 5, len: 6.5 };
export function knobMarkD(deg: number): string {
  const a = (deg * Math.PI) / 180;
  const p = (r: number): k.Point3 => [KNOB.x + r * Math.sin(a), KNOB.y, KNOB.z + r * Math.cos(a)];
  return k.segment(p(2.2), p(4.2), P);
}

/** The belt's seams on its top run, `offset` units along (they repeat every SEAM). */
export const SEAM = 62;
export function seamD(offset: number): string {
  const seams: string[] = [];
  const start = BELT.x0 + (((offset % SEAM) + SEAM) % SEAM);
  for (let x = start; x < BELT.x1; x += SEAM) seams.push(k.segment([x, BELT.y0, BELT.z], [x, BELT.y1, BELT.z], P));
  return seams.join("");
}

/** The output gantry: its beam height, and where the guides of its two bays stop. */
export const OUT = { x: LINE.out, guideTop: 64, gantryZ: 150, post: 4 } as const;

/** The gripper under the gantry's carriage: a rod, a head, and two jaws `open` (0..1) on the pallet's ends. */
export function gripperSvg(x: number, y: number, z: number, open: number): string {
  const top = OUT.gantryZ - 6;
  const head = z + 40;
  const jawX = TRAY_PLAN.w / 2 + 1.5 + open * 4;
  return [
    S(k.cylinder(x, y, 1.8, head + 4, top - head - 4, P, 14), { tone: "mid", crease: "none" }),
    S(k.slabOf(plan(x - jawX - 2, x + jawX + 2, y - 5, y + 5, 1), head, 4, P, 3, 0.4), { tone: "mid" }),
    S(k.slabOf(plan(x - jawX - 2, x - jawX, y - 4, y + 4, 0.4), z, head - z, P, 2), { tone: "mid" }),
    S(k.slabOf(plan(x + jawX, x + jawX + 2, y - 4, y + 4, 0.4), z, head - z, P, 2), { tone: "mid" }),
  ].join("");
}

// ---------- Framings ----------

export type Box3 = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };

/** The viewBox that frames a world box, padded, at the figure's own camera (so strokes match). */
export function frameOf(b: Box3, pad = 10, aspect?: number): [number, number, number, number] {
  const pts = k.boxCorners(plan(b.x0, b.x1, b.y0, b.y1, 0), b.z0, b.z1).map(at);
  let x0 = Math.min(...pts.map((p) => p[0])) - pad;
  let x1 = Math.max(...pts.map((p) => p[0])) + pad;
  let y0 = Math.min(...pts.map((p) => p[1])) - pad;
  let y1 = Math.max(...pts.map((p) => p[1])) + pad;
  if (aspect) {
    // Grow the short side about the centre until the box has the card's aspect (width / height).
    const w = x1 - x0;
    const h = y1 - y0;
    if (w / h < aspect) {
      const grow = (h * aspect - w) / 2;
      x0 -= grow;
      x1 += grow;
    } else {
      const grow = (w / aspect - h) / 2;
      y0 -= grow;
      y1 += grow;
    }
  }
  return [f2(x0), f2(y0), f2(x1 - x0), f2(y1 - y0)];
}

/** Each step's station on its own, for phones: the parts of the line that do that step. */
export const STATION_BOX: Record<"discover" | "prioritise" | "build" | "sustain", Box3> = {
  discover: { x0: 140, x1: 236, y0: -56, y1: 72, z0: 0, z1: 132 },
  prioritise: { x0: 228, x1: 570, y0: -132, y1: 90, z0: 0, z1: 84 },
  build: { x0: 566, x1: 666, y0: -110, y1: 30, z0: 20, z1: 154 },
  sustain: { x0: 650, x1: 945, y0: -128, y1: 104, z0: 0, z1: 120 },
};

/** The aspect of every phone framing (width / height). */
export const PHONE_ASPECT = 1.1;

/**
 * A step's framing on phones at loop time t. Step 02 follows its active pusher: a frame about as tight
 * as the press's, on that pusher's lane, so the red plate is in view mid-stroke.
 */
export function phoneFrame(station: keyof typeof STATION_BOX, t: number): [number, number, number, number] {
  if (station !== "prioritise") return frameOf(STATION_BOX[station], 8, PHONE_ASPECT);
  const first = [...TRAYS].sort((a, b) => a.at.pushIn - b.at.pushIn)[0];
  const rank = pushersAt(t).active?.rank ?? first.rank;
  const x = laneU(rank);
  return frameOf({ x0: x - 46, x1: x + 46, y0: -100, y1: 78, z0: 0, z1: 76 }, 8, PHONE_ASPECT);
}
