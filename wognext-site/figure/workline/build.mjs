// FIG. 5, the work line. A machine on a bench that does WogNext's job: a conveyor carries six work
// trays (one per task of the example team) through four stations. Built with the anatomy kit (MIT,
// figure/workline/kit and src/figures/workline-kit.ts).
//
//   node figure/workline/build.mjs           writes src/figures/workline-art.ts (the site's art)
//   node figure/workline/build.mjs --page    also writes figure/workline/workline-light.html, a still
//                                            of the machine at --at <seconds> for the kit's checks
//   node figure/workline/build.mjs --audit   proves the geometry (kit/audit.mjs)
//
// The static machine is drawn here. The parts that move are drawn by src/figures/workline-geometry.ts
// (trays) or here inside a `data-part` group the page moves; every position they pass through comes
// from src/workline.model.ts.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../src/figures/workline-kit.ts";
import * as W from "../../src/figures/workline-geometry.ts";
import * as M from "../../src/workline.model.ts";
import * as SC from "../../src/figures/workline-scene.ts";
import * as HC from "../counter/geometry.mjs";
import * as G from "./kit/lathe.mjs";
import * as A from "./kit/audit.mjs";
import { tubePieces, tubeSvg } from "./kit/tube.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE = join(HERE, "..", "..");
const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : fallback;
};

const { P, at, S, L, D, plan } = W;
const { LINE } = M;
const BT = LINE.beltTop;
const R = A.recorder(P);

/** Draw an item: `layer` says whether it sits behind the trays ("back") or covers them ("front"). */
function put(name, ref, svg, shapes = [], { layer = "back", bias = 0, part } = {}) {
  const body = part ? `<g data-part="${part}">${svg}</g>` : svg;
  return R.put({ name, at: ref, bias, svg: body, shapes, layer });
}
const rec = (shape) => R.solid(shape);
function box(name, pl, z, h, style = {}, { steps = 3, bevel = 0.5, inner = "", extra = "", layer, bias, part, ground = false, owner } = {}) {
  const shape = rec(A.slab(pl, z, h, { name, ground, owner }, steps));
  return put(name, [pl.x + pl.w / 2, pl.y + pl.d / 2, z + h / 2], S(k.slabOf(pl, z, h, P, steps, bevel), { tone: "mid", ...style, inner }) + extra, [shape], { layer, bias, part });
}
function post(name, cx, cy, r, z, h, style = {}, { extra = "", inner = "", layer, bias, part, ground = false, steps = 28, owner } = {}) {
  const shape = rec(A.cylinder(cx, cy, r, z, h, { name, ground, owner }));
  return put(name, [cx, cy, z + h / 2], S(k.cylinder(cx, cy, r, z, h, P, steps), { tone: "mid", ...style, inner }) + extra, [shape], { layer, bias, part });
}
/** A turned part along +y (drums, shafts, the motor, pushers), its profile [[s, r]] from y0. */
const ALONG_Y = (x, y0, z) => G.frameOf([x, y0, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
function turned(name, F, profile, style = {}, { extra = "", inner = "", layer, bias, part, opts = {}, owner } = {}) {
  const shape = rec(A.solid(F, profile, { name, owner }));
  const mid = (profile[0][0] + profile[profile.length - 1][0]) / 2;
  return put(name, G.add3(F.o, G.mul3(F.a, mid)), S(G.solidOf(profile, F, P, opts), { tone: "mid", ...style, inner }) + extra, [shape], { layer, bias, part });
}
const byDepth = (points) => [...points].sort((a, b) => W.depth([a[0], a[1], 0]) - W.depth([b[0], b[1], 0]));

// ---------------------------------------------------------------------------------------------
// The bench: a long cast base on six feet, a groove, corner screws, a label plate and a ruler.
function bench() {
  const B = W.BENCH;
  const z0 = -W.BENCH_H;
  const feet = byDepth([
    [B.x + 26, B.y + 26],
    [B.x + B.w / 2, B.y + 26],
    [B.x + B.w - 26, B.y + 26],
    [B.x + 26, B.y + B.d - 26],
    [B.x + B.w / 2, B.y + B.d - 26],
    [B.x + B.w - 26, B.y + B.d - 26],
  ]);
  feet.forEach(([x, y], i) => {
    const flange = rec(A.cylinder(x, y, 9, z0 - W.FOOT_H, 1.8, { name: `stand.foot${i}`, ground: true }));
    const foot = rec(A.cylinder(x, y, 7, z0 - W.FOOT_H + 1.8, W.FOOT_H - 1.8, { name: `stand.footpost${i}`, ground: true }));
    put(`stand.foot${i}`, [x, y, z0 - 3], S(k.cylinder(x, y, 9, z0 - W.FOOT_H, 1.8, P, 32), { tone: "lo" }) + S(k.cylinder(x, y, 7, z0 - W.FOOT_H + 1.8, W.FOOT_H - 1.8, P, 32), { tone: "mid" }), [flange, foot], { bias: -1e4 + 1 });
  });
  const seam = k.sideSeam(B, z0 + 5, P, 10);
  const slab = rec(A.slab(B, z0, W.BENCH_H, { name: "stand.bench", ground: true }, 10));
  const top = [];
  top.push(L(k.planOutline(k.insetPlan(B, 6), 0, P, 10), { tone: "faint" }));
  const screws = k.corners(B, 13);
  top.push(L(screws.map(([x, y]) => k.ring(x, y, 2.6, 0, P, 16)).join(""), { tone: "lo" }));
  top.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.55 }));
  put("stand.bench", [B.x + B.w / 2, B.y + B.d / 2, z0], S(k.slabOf(B, z0, W.BENCH_H, P, 10, 1.6), { tone: "mid", inner: L(seam, { tone: "faint" }) }) + top.join(""), [slab], { bias: -5000 });

  // The ruler strip along the front edge, ticked every 4 with a major every 5th.
  const strip = plan(196, 688, B.y + B.d - 17, B.y + B.d - 9, 1);
  const ticks = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.8, 0.7, [2, 3.8], P);
  box("bench.ruler", strip, 0, 0.7, { tone: "lo", crease: "none" }, { bevel: 0, extra: L(ticks.minor, { tone: "lo" }) + L(ticks.major, { tone: "mid" }) + D([at([strip.x + 2, strip.y + 4, 0.7]), at([strip.x + strip.w - 2, strip.y + 4, 0.7])], { size: 0.45 }), bias: -4000 });

  // The label plate at the left end, WOGNEXT engraved: the figure's one word.
  const label = plan(78, 170, B.y + B.d - 34, B.y + B.d - 14, 1.4);
  const lz = 1;
  const engraved = k.faceTextSvg(k.topMatrix([label.x + 9, label.y + 13.6], lz, P, "x"), "WOGNEXT", { size: 9.5, tone: "mid" });
  const labelScrews = [[label.x + 4, label.y + label.d / 2], [label.x + label.w - 4, label.y + label.d / 2]];
  box("bench.label", label, 0, lz, { tone: "lo", crease: "none" }, {
    bevel: 0,
    bias: -4000,
    extra:
      L(k.planOutline(k.insetPlan(label, 1.8), lz, P, 3), { tone: "faint" }) +
      engraved +
      L(labelScrews.map(([x, y]) => k.ring(x, y, 1.4, lz, P, 12)).join(""), { tone: "lo" }) +
      D(labelScrews.map(([x, y]) => at([x, y, lz])), { size: 0.45 }),
  });
}

// ---------------------------------------------------------------------------------------------
// The conveyor: two side frames on leg brackets, end drums on bearing blocks, a flat belt with
// seams that run, a tensioner at the far end and a drive motor with a knurled knob at the near end.
const LEGS_X = [92, 250, 420, 590, 720];
function conveyor() {
  const { x0, x1, y0, y1 } = W.BELT;
  const F = W.FRAME;
  for (const fy of [F.back, F.front]) {
    for (const lx of LEGS_X) {
      const leg = plan(lx - 6, lx + 6, fy - 1, fy + F.t + 1, 0.6);
      box(`frame.leg.${fy}.${lx}`, leg, 1.4, F.z0 - 1.4, { tone: "mid" }, { bevel: 0.3, layer: "conveyor" });
      const pad = plan(lx - 10, lx + 10, fy - 4, fy + F.t + 4, 1);
      box(`frame.pad.${fy}.${lx}`, pad, 0, 1.4, { tone: "lo", crease: "none" }, { bevel: 0, layer: "conveyor", extra: D([at([lx - 7.5, fy + F.t / 2, 1.4]), at([lx + 7.5, fy + F.t / 2, 1.4])], { size: 0.45 }) });
    }
    const side = plan(x0 - 16, x1 + 16, fy, fy + F.t, 1);
    const holes = [];
    for (let x = x0 + 30; x < x1 - 20; x += 60) holes.push([x, fy + F.t, (F.z0 + F.z1) / 2]);
    const face = fy === F.front ? D(holes.map((p) => at(p)), { size: 0.5, tone: "lo" }) : "";
    box(`frame.side.${fy}`, side, F.z0, F.z1 - F.z0, { tone: "mid" }, { bevel: 0.6, layer: "conveyor", extra: face, inner: L(k.sideSeam(side, F.z0 + 4, P, 3), { tone: "faint" }) });
  }
  // The belt: its top run between the drums, and the drums at each end.
  const beltPlan = plan(x0, x1, y0, y1, 0.4);
  box("belt.top", beltPlan, BT - 2, 2, { tone: "lo", crease: "faint" }, { steps: 2, bevel: 0, layer: "conveyor" });
  for (const [name, x] of [["drum.near", x0], ["drum.far", x1]]) {
    const Fd = ALONG_Y(x, F.back + F.t, W.DRUM_Z);
    const len = F.front - F.back - F.t;
    turned(name, Fd, [[0, W.DRUM_R], [len, W.DRUM_R]], { tone: "mid" }, { layer: "conveyor", inner: L(G.arcOf(Fd, 4, W.DRUM_R, P) + G.arcOf(Fd, len - 4, W.DRUM_R, P), { tone: "faint" }) });
    // Bearing blocks bolted to the outside of both frames, the drum's shaft running in them.
    for (const [side, by] of [["back", F.back - 10], ["front", F.front + F.t]]) {
      const block = plan(x - 9, x + 9, by, by + 10, 1.2);
      box(`${name}.bearing.${side}`, block, 1.4, W.DRUM_Z + 7 - 1.4, { tone: "mid" }, {
        bevel: 0.6,
        layer: "conveyor",
        extra:
          L(k.ring(x, by + 5, 3.6, W.DRUM_Z + 7, P, 16), { tone: "lo" }) +
          D([at([x, by + 5, W.DRUM_Z + 7])], { size: 0.7, tone: "mid" }) +
          D([at([x - 6, by + 5, W.DRUM_Z + 7]), at([x + 6, by + 5, W.DRUM_Z + 7])], { size: 0.5 }),
      });
      box(`${name}.bearing.${side}.pad`, plan(x - 12, x + 12, by - 1, by + 11, 1), 0, 1.4, { tone: "lo", crease: "none" }, { bevel: 0, layer: "conveyor" });
    }
  }
  // The tensioner at the far end: a take-up screw from a bracket into the front bearing block. One
  // item, painted along x (away from the block toward the viewer), since its parts thread together.
  const tx = x1;
  const ty = F.front + F.t + 5;
  const Fx = G.frameOf([tx + 9, ty, W.DRUM_Z], [1, 0, 0], [0, 1, 0], [0, 0, 1]); // from the bearing block's face out
  const tShapes = [];
  const tSvg = [];
  const tPart = (name, profile, style, extra = "") => {
    tShapes.push(rec(A.solid(Fx, profile, { name, owner: "tensioner" })));
    tSvg.push(S(G.solidOf(profile, Fx, P), { tone: "mid", ...style }) + extra);
  };
  tPart("tensioner.screw.in", [[0, 1.6], [8, 1.6]], {}, "");
  const bracket = plan(tx + 17, tx + 23, ty - 6, ty + 6, 0.8);
  tShapes.push(rec(A.slab(bracket, 1.4, W.DRUM_Z + 6 - 1.4, { name: "tensioner.bracket", owner: "tensioner" }, 3)));
  tSvg.push(S(k.slabOf(bracket, 1.4, W.DRUM_Z + 6 - 1.4, P, 3, 0.4), { tone: "mid" }));
  tPart("tensioner.nut", [[14, 3.4], [17, 3.4]], {}, "");
  tPart("tensioner.screw.out", [[14, 1.6], [24, 1.6]], {}, "");
  tPart("tensioner.knob", [[24, 4.6], [30, 4.6]], {}, L(G.ribsOf(Fx, 24.4, 29.6, 4.6, 18, P), { tone: "lo" }));
  // Order inside the item: the inner screw, then the nut on the bracket's far face, the bracket, the outer screw and the knob.
  const [inner, , nut, outer, knob] = [tSvg[0], null, tSvg[2], tSvg[3], tSvg[4]];
  put("tensioner", [tx + 20, ty, W.DRUM_Z], inner + nut + tSvg[1] + outer + knob, tShapes, { layer: "conveyor" });
  box("tensioner.pad", plan(tx + 14, tx + 26, ty - 8, ty + 8, 1), 0, 1.4, { tone: "lo", crease: "none" }, { bevel: 0, layer: "conveyor" });

  // The drive motor at the near end, on the front side, coaxial with the near drum: one item.
  const mx = x0;
  const my = F.front + F.t + 10; // the motor starts on the near drum's front bearing block
  const Fm = ALONG_Y(mx, my, W.DRUM_Z);
  const mr = 8.6;
  const mShapes = [];
  const mSvg = [];
  const mBox = (name, pl, z, h, style, extra = "") => {
    mShapes.push(rec(A.slab(pl, z, h, { name, owner: "motor" }, 3)));
    mSvg.push(S(k.slabOf(pl, z, h, P, 3, 0.4), { tone: "mid", ...style }) + extra);
  };
  const mTurn = (name, profile, style, extra = "", inner = "") => {
    mShapes.push(rec(A.solid(Fm, profile, { name, owner: "motor" })));
    mSvg.push(S(G.solidOf(profile, Fm, P), { tone: "mid", ...style, inner }) + extra);
  };
  mBox("motor.mount", plan(mx - 13, mx + 13, my + 2, my + 40, 2), 0, 1.6, { tone: "lo", crease: "none" }, D([[mx - 10, my + 5], [mx + 10, my + 5], [mx - 10, my + 37], [mx + 10, my + 37]].map(([x, y]) => at([x, y, 1.6])), { size: 0.5 }));
  mBox("motor.cradle", plan(mx - 6, mx + 6, my + 10, my + 30, 1), 1.6, W.DRUM_Z - mr - 1.6, { tone: "mid" });
  mTurn("motor.gearbox", [[0, 6.4], [8, 6.4]], {}, "", L(G.arcOf(Fm, 4, 6.4, P), { tone: "faint" }));
  mTurn("motor.can", [[8, mr], [34, mr]], {}, L(G.ribsOf(Fm, 11, 31, mr, 26, P, { seams: true }), { tone: "lo" }));
  mBox("motor.terminal", plan(mx - 4, mx + 4, my + 16, my + 26, 1), W.DRUM_Z + mr, 5, {}, D([at([mx - 2, my + 18, W.DRUM_Z + mr + 5]), at([mx + 2, my + 24, W.DRUM_Z + mr + 5])], { size: 0.45 }));
  mTurn("motor.cap", [[34, mr - 1], [38, mr - 1], [39.5, mr - 2.5, 1]], {});
  // The knob's end face carries an index mark from its boss toward the rim, which the page turns a
  // detent (45°) for each speed (EE5); W.KNOB is this knob's end face.
  if (W.KNOB.x !== mx || W.KNOB.y !== my + 46 || W.KNOB.z !== W.DRUM_Z) throw new Error("W.KNOB is off the drawn knob");
  const mark = `<path class="iso-line" data-tone="hi" data-free="end" data-part="drive-knob" style="stroke-width:1.1" d="${W.knobMarkD(0)}"/>`;
  mTurn("motor.knob", [[39.5, 5], [46, 5]], {}, L(G.ribsOf(Fm, 40, 45.6, 5, 22, P), { tone: "lo" }) + L(G.circleOf(Fm, 46, 2.2, P), { tone: "lo" }) + mark);
  put("motor", [mx, my + 20, W.DRUM_Z], mSvg.join(""), mShapes, { layer: "conveyor" });
}

// ---------------------------------------------------------------------------------------------
// The in-feed hood at the near end: a sheet-metal hood over the belt that the week's trays come out
// of. Its back and near panels sit behind the trays; its roof and front panel cover them.
const HOOD = { x0: 66, x1: 140, y0: -46, y1: 54, z1: 100 };
function hood() {
  const { x0, x1, y0, y1, z1 } = HOOD;
  const t = 2.4;
  box("hood.back", plan(x0, x1, y0, y0 + t, 0.4), 0, z1, { tone: "mid" }, { bevel: 0, layer: "conveyor" });
  // The near end panel hangs over the belt, between the two side panels.
  box("hood.end", plan(x0, x0 + t, y0 + t, y1 - t, 0.4), BT + 34, z1 - BT - 34, { tone: "mid" }, { bevel: 0, layer: "conveyor" });
  const roof = plan(x0 - 2, x1 + 2, y0 - 2, y1 + 2, 1.2);
  const louvres = [0.3, 0.42, 0.54, 0.66].map((v) => k.planOutline(plan(x0 + 14, x1 - 14, y0 + v * (y1 - y0) - 1.2, y0 + v * (y1 - y0) + 1.2, 1.2), z1 + 2.4, P, 3)).join("");
  box("hood.roof", roof, z1, 2.4, { tone: "mid" }, { layer: "front", bevel: 0.6, extra: L(louvres, { tone: "lo" }) + D(k.corners(roof, 4).map(([x, y]) => at([x, y, z1 + 2.4])), { size: 0.5 }) });
  const front = plan(x0, x1, y1 - t, y1, 0.4);
  const panel = `<g transform="${k.sideMatrix([0, y1], 0, P, "left")}"><path class="iso-line" data-tone="faint" d="M${x0 + 8} ${-(z1 - 8)}H${x1 - 8}V-30H${x0 + 8}Z"/></g>`;
  const rivets = [];
  for (let x = x0 + 6; x <= x1 - 6; x += 10) rivets.push(at([x, y1, z1 - 4]), at([x, y1, 4]));
  box("hood.front", front, 0, z1, { tone: "mid" }, { layer: "front", bevel: 0, extra: panel + D(rivets, { size: 0.45, tone: "mid" }) });
  // An access door on the front panel: raised, on two hinges at its near edge, a latch at its far
  // edge and a vent slot near its top, so the in-feed can be opened to load the week's trays.
  const door = plan(x0 + 12, x1 - 12, y1, y1 + 1, 0.4);
  const dz0 = 14;
  const dz1 = z1 - 14;
  const vent = `<g transform="${k.sideMatrix([0, y1 + 1], 0, P, "left")}">` +
    L(`M${x0 + 22} ${-(dz1 - 10)}H${x1 - 22}V${-(dz1 - 14)}H${x0 + 22}Z`, { tone: "lo" }) +
    L(`M${x0 + 22} ${-(dz1 - 18)}H${x1 - 22}V${-(dz1 - 22)}H${x0 + 22}Z`, { tone: "lo" }) +
    `</g>`;
  box("hood.door", door, dz0, dz1 - dz0, { tone: "mid" }, {
    layer: "front",
    bevel: 0,
    inner: L(k.sideSeam(door, dz0 + 6, P, 2), { tone: "faint" }),
    extra: vent + D([at([x0 + 15, y1 + 1, dz1 - 3]), at([x1 - 15, y1 + 1, dz1 - 3]), at([x0 + 15, y1 + 1, dz0 + 3]), at([x1 - 15, y1 + 1, dz0 + 3])], { size: 0.45, tone: "mid" }),
  });
  for (const hz of [dz0 + 10, dz1 - 22]) post(`hood.hinge.${hz}`, x0 + 12, y1 + 1.4, 1.4, hz, 12, { tone: "mid", crease: "none" }, { layer: "front", owner: "hood.door" });
  for (const lz of [dz0 + 12, dz1 - 22]) box(`hood.latch.${lz}`, plan(x1 - 18, x1 - 14, y1 + 1, y1 + 4, 0.6), lz, 10, { tone: "mid" }, { layer: "front", bevel: 0.3, owner: "hood.door", extra: D([at([x1 - 16, y1 + 4, lz + 5])], { size: 0.45, tone: "mid" }) });
  // A status lamp on the roof's back corner: a base and a lens.
  post("hood.lamp.base", x1 - 12, y0 + 12, 4, z1 + 2.4, 3, { tone: "mid" }, { layer: "front", owner: "hood.lamp" });
  post("hood.lamp.lens", x1 - 12, y0 + 12, 2.8, z1 + 5.4, 4, { tone: "hi" }, { layer: "front", owner: "hood.lamp", inner: L(k.sideArc(x1 - 12, y0 + 12, 2.8, z1 + 7.4, P, 20), { tone: "faint" }) });

  // The feed slot's brush strip: bristles hanging from the lip's bottom edge, fading out at their
  // tips, well above the tallest stack so the trays pass under them.
  const bristles = [];
  for (let y = y0 + 6; y <= y1 - 6; y += 2.2) bristles.push(k.fadeLineSvg([at([x1, y, z1 - 10]), at([x1, y, z1 - 17])], { fade: [0, 4], tone: "lo" }));
  put("hood.brush", [x1, (y0 + y1) / 2, z1 - 13], bristles.join(""), [rec(A.box([x1 - 0.4, y0 + 6, z1 - 17], [x1, y1 - 6, z1 - 10], { name: "hood.brush", owner: "hood" }))], { layer: "front" });

  // The mouth's lip: a flange round the opening the trays come out of.
  box("hood.lip.top", plan(x1 - 3, x1, y0 + t, y1 - t, 0.3), z1 - 10, 10, { tone: "mid" }, { layer: "front", bevel: 0, owner: "hood" });
}

// ---------------------------------------------------------------------------------------------
// Station 1, Discover: an arch gantry over the belt. A scan bar hangs from a carriage that sweeps
// along the arch's rail over each tray (the lit part), a dial gauge on the front post reads the
// task's hours a week, and a magazine on the beam drops a tag plate into the tray's holder.
export const ARCH = { x: LINE.scan, yBack: -46, yFront: 52, r: 5.5, beamZ: 122, beam: 9 };
export const GAUGE = { x: LINE.scan, y: ARCH.yFront + ARCH.r + 6, z: 70, r: 13, max: 30, from: -135, span: 270 };
function arch() {
  const { x, yBack, yFront, r, beamZ, beam } = ARCH;
  for (const [side, y] of [["back", yBack], ["front", yFront]]) {
    const layer = side === "front" ? "front" : "back";
    box(`arch.${side}.base`, plan(x - 12, x + 12, y - 10, y + 10, 2), 0, 4, { tone: "mid" }, { layer, bevel: 0.5, extra: D(k.corners(plan(x - 12, x + 12, y - 10, y + 10, 2), 3.5).map(([px, py]) => at([px, py, 4])), { size: 0.5 }) });
    post(`arch.${side}.collar`, x, y, r + 2.2, 4, 6, { tone: "mid" }, { layer, inner: L(k.sideArc(x, y, r + 2.2, 7, P, 24), { tone: "faint" }) });
    post(`arch.${side}.post`, x, y, r, 10, beamZ - 10, { tone: "mid", crease: "none" }, { layer, owner: `arch.${side}`, inner: L([30, 60].map((z) => k.sideArc(x, y, r, z, P, 20)).join(""), { tone: "faint" }) });
  }
  const beamPlan = plan(x - 7, x + 7, yBack - 9, yFront + 9, 1.6);
  box("arch.beam", beamPlan, beamZ, beam, { tone: "mid" }, {
    layer: "front",
    bevel: 0.6,
    inner: L(k.sideSeam(beamPlan, beamZ + 4, P, 3), { tone: "faint" }),
    extra: D([yBack, yFront].flatMap((y) => [at([x - 3.5, y, beamZ + beam]), at([x + 3.5, y, beamZ + beam])]), { size: 0.5, tone: "mid" }),
  });
  // The rail the scan carriage runs on, under the beam along x.
  box("arch.rail", plan(x - 32, x + 32, -6, 6, 0.8), beamZ - 4, 4, { tone: "mid" }, { layer: "front", bevel: 0.3, extra: D([at([x - 29, 0, beamZ]), at([x + 29, 0, beamZ])], { size: 0.45 }) });
  box("arch.rail.stop.near", plan(x - 34, x - 31, -7, 7, 0.4), beamZ - 7, 3, { tone: "mid" }, { layer: "front", bevel: 0 });
  box("arch.rail.stop.far", plan(x + 31, x + 34, -7, 7, 0.4), beamZ - 7, 3, { tone: "mid" }, { layer: "front", bevel: 0 });
  // The scan carriage on the rail, and the scan bar it carries: a slim bar spanning the arch between
  // its posts, with a thin emitter strip along its underside (the lit part). Drawn at the centre; the
  // page sweeps it along x over the tray.
  const barZ = beamZ - 28; // well above the tallest stack (30 h is 48 + 8 on a 24 belt)
  const bar = plan(x - 1.8, x + 1.8, yBack + r + 2, yFront - r - 2, 0.8);
  const carriage = [
    S(k.slabOf(plan(x - 5, x + 5, -6, 6, 1), beamZ - 9, 5, P, 3, 0.4), { tone: "mid" }),
    D([at([x - 2.5, -4, beamZ - 4]), at([x + 2.5, 4, beamZ - 4])], { size: 0.45 }),
    S(k.slabOf(plan(x - 1.2, x + 1.2, -1.2, 1.2, 0.5), barZ + 3, beamZ - 9 - barZ - 3, P, 2), { tone: "mid", crease: "none" }),
    S(k.slabOf(bar, barZ, 3, P, 3, 0.3), { tone: "hi" }),
    // The scan curtain: light falling from the emitter through the paper to the pallet, fading out.
    // It shows only while Discover is selected (workline.css).
    `<defs><linearGradient id="wl-scan-fade" gradientUnits="userSpaceOnUse" x1="${W.f2(at([x, 0, barZ])[0])}" y1="${W.f2(at([x, 0, barZ])[1])}" x2="${W.f2(at([x, 0, BT + 8])[0])}" y2="${W.f2(at([x, 0, BT + 8])[1])}"><stop offset="0" class="wl-scan-stop" stop-opacity="0.34"/><stop offset="1" class="wl-scan-stop" stop-opacity="0"/></linearGradient></defs>`,
    `<path class="wl-scan" fill="url(#wl-scan-fade)" d="${k.pathOf([at([x + 1.8, bar.y + 1, barZ]), at([x + 1.8, bar.y + bar.d - 1, barZ]), at([x + 1.8, bar.y + bar.d - 1, BT + 8]), at([x + 1.8, bar.y + 1, BT + 8])], true)}"/>`,
    // The emitter: a line along the bar's lower front edge, end to end.
    L(k.segment([x + 1.8, bar.y + 0.8, barZ + 0.15], [x + 1.8, bar.y + bar.d - 0.8, barZ + 0.15], P), { tone: "hi", className: "wl-emitter" }),
    D([yBack + r + 6, 0, yFront - r - 6].map((y) => at([x, y, barZ + 3])), { size: 0.4, tone: "mid" }),
  ].join("");
  const carriageShapes = [
    rec(A.slab(plan(x - 5, x + 5, -6, 6, 1), beamZ - 9, 5, { name: "scan.carriage", owner: "scan" })),
    rec(A.slab(plan(x - 1.2, x + 1.2, -1.2, 1.2, 0.5), barZ + 3, beamZ - 9 - barZ - 3, { name: "scan.stem", owner: "scan" })),
    rec(A.slab(bar, barZ, 3, { name: "scan.bar", owner: "scan" })),
  ];
  put("scan.carriage", [x, 0, beamZ - 20], carriage, carriageShapes, { layer: "front", part: "scan" });
  // The tag magazine on the front of the beam: a box of tag plates over the tray's holder line.
  const mag = plan(x + 11, x + 21, 9, 21, 0.8);
  // A bracket off the beam's side carries the magazine over the tray's tag holder.
  box("tags.bracket", plan(x + 7, x + 11, 11, 19, 0.4), beamZ - 8, 8, { tone: "mid" }, { layer: "front", bevel: 0.2, owner: "tags", extra: D([at([x + 9, 15, beamZ])], { size: 0.4 }) });
  box("tags.magazine", mag, beamZ - 30, 30, { tone: "mid" }, {
    owner: "tags",
    layer: "front",
    bevel: 0.5,
    inner: L([beamZ - 22, beamZ - 14, beamZ - 6].map((z) => k.sideSeam(mag, z, P, 3)).join(""), { tone: "faint" }),
    extra: `<g transform="${k.sideMatrix([0, 21], 0, P, "left")}"><path class="iso-line" data-tone="lo" d="M${x + 13} ${-(beamZ - 27)}H${x + 19}V${-(beamZ - 8)}H${x + 13}Z"/></g>`,
  });
  // The dial gauge on the front post: a puck on a lug, its face toward the viewer.
  const g = GAUGE;
  box("gauge.lug", plan(g.x - 3, g.x + 3, yFront + r - 1, g.y - 3, 0.6), g.z - 3, 6, { tone: "mid" }, { layer: "front", bevel: 0.3, owner: "arch.front" });
  const Fg = ALONG_Y(g.x, g.y - 3, g.z);
  turned("gauge.case", Fg, [[0, g.r], [5, g.r]], { tone: "mid" }, { layer: "front", inner: L(G.arcOf(Fg, 2, g.r, P), { tone: "faint" }) });
  turned("gauge.bezel", Fg, [[5, g.r + 0.6], [7, g.r + 0.6]], { tone: "mid" }, { layer: "front", extra: L(G.ribsOf(Fg, 5.2, 6.8, g.r + 0.6, 60, P), { tone: "lo" }) });
  // The face, in the plane of the bezel's front: ticks for 0 to 30 h, a major every 5.
  const face = g.y + 4;
  const ticks = [];
  for (let h = 0; h <= g.max; h++) {
    const a = ((g.from + (h / g.max) * g.span) * Math.PI) / 180;
    const r0 = g.r - 2;
    const r1 = r0 - (h % 5 === 0 ? 2.6 : 1.3);
    ticks.push({ major: h % 5 === 0, d: `M${W.f2(g.x + Math.sin(a) * r0)} ${W.f2(-g.z - Math.cos(a) * r0)}L${W.f2(g.x + Math.sin(a) * r1)} ${W.f2(-g.z - Math.cos(a) * r1)}` });
  }
  const zero = ((g.from * Math.PI) / 180);
  const faceSvg = [
    `<g transform="${k.sideMatrix([0, face], 0, P, "left")}">`,
    `<circle class="iso-line" data-tone="lo" cx="${g.x}" cy="${-g.z}" r="${g.r - 1.6}"/>`,
    L(ticks.filter((t) => !t.major).map((t) => t.d).join(""), { tone: "lo" }),
    L(ticks.filter((t) => t.major).map((t) => t.d).join(""), { tone: "mid" }),
    `<g data-part="gauge-needle" style="transform-origin:${g.x}px ${-g.z}px;transform-box:view-box"><path class="iso-line" data-tone="hi" data-free="start" style="stroke-width:1.2" d="M${g.x} ${W.f2(-g.z + 2.4)}L${g.x} ${W.f2(-g.z - g.r + 4)}" transform="rotate(${g.from} ${g.x} ${-g.z})"/></g>`,
    `<circle class="iso-line" data-tone="hi" cx="${g.x}" cy="${-g.z}" r="1.2"/>`,
    `</g>`,
  ].join("");
  void zero;
  put("gauge.face", [g.x, face, g.z], faceSvg, [rec(A.disc(G.frameOf([g.x, face - 0.2, g.z], [0, 1, 0], [1, 0, 0], [0, 0, 1]), 0, 0.2, g.r - 1, { name: "gauge.face", owner: "gauge" }))], { layer: "front", bias: 2 });
}

// ---------------------------------------------------------------------------------------------
// Station 2, Prioritise: six rank lanes behind the belt, marked 1 to 6 by engraved tick groups. A
// pusher in front of the belt strokes each tray into the lane for its rank; a pusher behind each lane
// puts the trays back on the belt, rank 1 first. Lane k (from the near end) holds rank 6 − k.
const LANES = { x0: M.laneU(6) - M.LINE.laneStep / 2, x1: M.laneU(1) + M.LINE.laneStep / 2, y0: -98, y1: W.FRAME.back, z: BT - 6 };
const DIV = { t: 2.4, y0: LANES.y0 + 2, y1: LANES.y1 - 2, h: 9 };
const PUSH = { z: 31, r: 3.4, cap: 0.9, rod: 1.4, plate: { w: 12, t: 3, z0: 25.5, z1: 36.5 }, frontBody: [48, 76], backBody: [-128, -100], rail: { z0: 16, z1: 24 } };
const laneItems = []; // painted in order after the back layer: divider, back pusher, lane slot, …
function lanes() {
  const { x0, x1, y0, y1, z } = LANES;
  const deck = plan(x0, x1, y0, y1, 1.2);
  // Each lane's rank plate at its mouth: its rank engraved as a group of ticks rooted on the plate's back edge.
  const ticks = [];
  const plates = [];
  const PZ = 0.6;
  for (let rank = 1; rank <= 6; rank++) {
    const cx = M.laneU(rank);
    const rp = plan(cx - 11, cx + 11, y1 - 9, y1 - 2.5, 0.6);
    plates.push(S(k.slabOf(rp, BT, PZ, P, 2), { tone: "lo", crease: "none" }) + D([at([rp.x + 2, rp.y + rp.d / 2, BT + PZ]), at([rp.x + rp.w - 2, rp.y + rp.d / 2, BT + PZ])], { size: 0.4 }));
    for (let i = 0; i < rank; i++) {
      const tx = cx + (i - (rank - 1) / 2) * 2.6;
      ticks.push(k.lineOnTop([tx, rp.y], [tx, rp.y + 4], BT + PZ, P));
    }
  }
  const strips = [];
  for (let rank = 1; rank <= 6; rank++) for (const dx of [-14, 14]) strips.push(k.lineOnTop([M.laneU(rank) + dx, y0], [M.laneU(rank) + dx, y1], BT, P));
  box("lanes.deck", deck, z, 6, { tone: "mid" }, {
    bevel: 0.6,
    inner: L(k.sideSeam(deck, z + 2.5, P, 3), { tone: "faint" }),
    extra: L(strips.join(""), { tone: "faint" }) + plates.join("") + L(ticks.join(""), { tone: "hi" }),
  });
  for (const [px, py] of [[x0 + 5, y0 + 5], [x1 - 5, y0 + 5], [x0 + 5, y1 - 12], [x1 - 5, y1 - 12], [(x0 + x1) / 2, y0 + 5]]) post(`lanes.leg.${px}.${py}`, px, py, 3, 0, z, { tone: "mid", crease: "none" });
  // The dividers, from the near end: each is drawn just before the lane on its far side.
  for (let i = 0; i <= 6; i++) {
    const dx = x0 + i * M.LINE.laneStep;
    const wall = plan(dx - DIV.t / 2, dx + DIV.t / 2, DIV.y0, DIV.y1, 0.8);
    const shape = rec(A.slab(wall, BT, DIV.h, { name: `lanes.divider${i}` }, 3));
    laneItems.push({ name: `lanes.divider${i}`, svg: S(k.slabOf(wall, BT, DIV.h, P, 3, 0.3), { tone: "mid" }) + D([at([dx, DIV.y0 + 3, BT + DIV.h]), at([dx, DIV.y1 - 3, BT + DIV.h])], { size: 0.45 }), shapes: [shape] });
    if (i < 6) {
      const rank = 6 - i;
      laneItems.push(backPusher(rank));
      laneItems.push({ slot: `lane-${rank}` });
    }
  }
  for (let rank = 1; rank <= 6; rank++) frontPusher(rank);
  pusherRail("front");
  pusherRail("back");
}

const clipOf = (id, x0, x1, y0, y1, z0, z1, hold = false) =>
  `<clipPath id="${id}"><path${hold ? ' data-hold=""' : ""} d="${k.pathOf(G.hullOf(k.boxCorners(plan(x0, x1, y0, y1, 0), z0, z1).map(at)), true)}"/></clipPath>`;

/**
 * A pneumatic pusher: a slim barrel with end caps, clamped on its row's shared rail, a rod with a
 * push plate the page moves along y, and an air line from a fitting on the barrel to a clip on the rail.
 */
function pusher(rank, side) {
  const x = M.laneU(rank);
  const { z, r, cap, rod, plate } = PUSH;
  const front = side === "front";
  const [b0, b1] = front ? PUSH.frontBody : PUSH.backBody;
  const owner = `pusher.${side}.${rank}`;
  const shapes = [];
  // The clamp that holds the barrel on the rail.
  const mid = (b0 + b1) / 2;
  const clamp = plan(x - 4.5, x + 4.5, mid - 4, mid + 4, 0.8);
  shapes.push(rec(A.slab(clamp, PUSH.rail.z1, z - r - PUSH.rail.z1, { name: `${owner}.clamp`, owner }, 3)));
  const clampSvg = S(k.slabOf(clamp, PUSH.rail.z1, z - r - PUSH.rail.z1, P, 3, 0.3), { tone: "mid" }) + D([at([x - 3, mid, PUSH.rail.z1 + 1.8]), at([x + 3, mid + 4, PUSH.rail.z1 + 1.8])], { size: 0.4 });
  // The barrel and its two end caps.
  const Fb = ALONG_Y(x, b0, z);
  const len = b1 - b0;
  const body = [[0, r + cap], [2.4, r + cap], [2.4, r], [len - 2.4, r], [len - 2.4, r + cap], [len, r + cap]];
  shapes.push(rec(A.solid(Fb, body, { name: `${owner}.body`, owner })));
  const bodySvg = S(G.solidOf(body, Fb, P, { steps: 28 }), { tone: "mid" }) + D([0.9, len - 0.9].flatMap((s) => [at([x - r, b0 + s, z + 1.6]), at([x + r, b0 + s, z + 1.6])]), { size: 0.35 });
  // The air fitting on the barrel's far end, and its line down to a clip on the rail.
  const fy = front ? b1 - 5 : b0 + 5;
  const fz = z + r - 0.3;
  shapes.push(rec(A.cylinder(x, fy, 1.1, fz, 2.4, { name: `${owner}.fitting`, owner })));
  const fittingSvg = S(k.cylinder(x, fy, 1.1, fz, 2.4, P, 14), { tone: "mid" });
  const railY = front ? mid + 6 : mid - 6;
  const clip = plan(x + 7, x + 10, railY - 1.5, railY + 1.5, 0.4);
  shapes.push(rec(A.slab(clip, PUSH.rail.z1, 2, { name: `${owner}.clip`, owner }, 2)));
  const clipSvg = S(k.slabOf(clip, PUSH.rail.z1, 2, P, 2), { tone: "mid" });
  const route = G.fillet([[x, fy, fz + 2.4], [x, fy, fz + 6], [x + 8.5, railY, fz + 6], [x + 8.5, railY, PUSH.rail.z1 + 2]], 2.4, 7, { P, tube: 0.7 });
  R.route(`${owner}.air`, route, 0.7, {});
  const airSvg = tubePieces(route, 0.7, P, { maxLength: 400 }).map((piece) => tubeSvg(piece, { tone: "mid" })).join("");
  // The rod and its plate at rest, the rod clipped where it goes into the barrel.
  const rest = front ? M.PUSHER.front : M.PUSHER.back; // the plate's working face
  const p0 = front ? rest : rest - plate.t;
  const p1 = p0 + plate.t;
  const plateSvg = S(k.slabOf(plan(x - plate.w, x + plate.w, p0, p1, 0.6), plate.z0, plate.z1 - plate.z0, P, 2, 0.3), { tone: "hi", lit: true, className: "wl-lit-part" }) +
    D([at([x - plate.w + 3, front ? p0 : p1, z]), at([x + plate.w - 3, front ? p0 : p1, z])], { size: 0.4, tone: "mid" });
  shapes.push(rec(A.slab(plan(x - plate.w, x + plate.w, p0, p1, 0.6), plate.z0, plate.z1 - plate.z0, { name: `${owner}.plate`, owner }, 2)));
  const rodFrom = front ? p1 : p0 - 90;
  const Fr = ALONG_Y(x, rodFrom, z);
  const rodPaths = G.solidOf([[0, rod], [90, rod]], Fr, P, { steps: 12 });
  shapes.push(rec(A.solid(ALONG_Y(x, front ? p1 : b1, z), [[0, rod], [front ? b0 - p1 + 4 : p0 - b1, rod]], { name: `${owner}.rod`, owner })));
  const clipId = `wl-rod-${side}-${rank}`;
  // The clip stays where the gland is while the rod moves: the page holds its path still.
  const rodClip = front ? clipOf(clipId, x - 10, x + 10, -140, b1 - 1, z - 6, z + 6, true) : clipOf(clipId, x - 10, x + 10, b1 + 0.5, 140, z - 6, z + 6, true);
  const rodSvg = `${rodClip}<g clip-path="url(#${clipId})">${S(rodPaths, { tone: "mid", lit: true, className: "wl-lit-part" })}</g>`;
  const moving = `<g data-part="push-${side}-${rank}">${front ? plateSvg + rodSvg : rodSvg + plateSvg}</g>`;
  const fixed = clampSvg + bodySvg + fittingSvg + clipSvg + airSvg;
  // Painted: (front) the plate and rod behind the barrel, then the barrel and its parts; (back) the
  // barrel behind the lane deck, its rod and plate in its lane, on the deck.
  if (front) return { name: owner, svg: moving + fixed, shapes, at: [x, mid, z] };
  const movingShapes = shapes.filter((sh) => /plate|rod/.test(sh.name));
  const baseShapes = shapes.filter((sh) => !/plate|rod/.test(sh.name));
  put(`${owner}.base`, [x, mid, z], fixed, baseShapes);
  return { name: owner, svg: moving, shapes: movingShapes, at: [x, M.PUSHER.back, z] };
}

/** A row's shared rail: a beam on three posts, the clamps of its six cylinders bolted along it. */
function pusherRail(side) {
  const front = side === "front";
  const [b0, b1] = front ? PUSH.frontBody : PUSH.backBody;
  const mid = (b0 + b1) / 2;
  const x0 = M.laneU(6) - 22;
  const x1 = M.laneU(1) + 22;
  const rail = plan(x0, x1, mid - 7, mid + 7, 1.2);
  const { z0, z1 } = PUSH.rail;
  const bolts = [];
  for (let rank = 1; rank <= 6; rank++) bolts.push(at([M.laneU(rank) - 7, front ? mid + 7 : mid + 7, z1 - 2]), at([M.laneU(rank) + 13, front ? mid + 7 : mid + 7, z1 - 2]));
  box(`${side}.rail`, rail, z0, z1 - z0, { tone: "mid" }, { bevel: 0.6, layer: front ? "front" : "back", inner: L(k.sideSeam(rail, z0 + 3, P, 3), { tone: "faint" }), extra: D(bolts, { size: 0.4, tone: "mid" }) });
  for (const px of [x0 + 14, (x0 + x1) / 2, x1 - 14]) {
    box(`${side}.rail.post.${px}`, plan(px - 3, px + 3, mid - 4, mid + 4, 0.6), 1.6, z0 - 1.6, { tone: "mid" }, { bevel: 0.3, layer: front ? "front" : "back" });
    const foot = plan(px - 6, px + 6, mid - 6, mid + 6, 1);
    box(`${side}.rail.foot.${px}`, foot, 0, 1.6, { tone: "lo", crease: "none" }, { bevel: 0, layer: front ? "front" : "back", extra: D(k.corners(foot, 2).map(([fx, fy]) => at([fx, fy, 1.6])), { size: 0.4 }) });
  }
}

const frontPusher = (rank) => {
  const p = pusher(rank, "front");
  put(p.name, p.at, p.svg, p.shapes, { layer: "front" });
};
const backPusher = (rank) => pusher(rank, "back");

// ---------------------------------------------------------------------------------------------
// Station 3, Train and build: a C-frame press behind the belt. Its arm reaches over the belt and
// carries a magazine of six cartridges (one per tool, told apart by their notch codes) on a shuttle
// that slides the matching one over the ram; the ram seats it in the tray's socket (the lit part)
// and the paper presses down to its "after" height.
export const PRESS = { ...SC.PRESS_AT, armZ: 140, arm: 12, mag: 20 };
function press() {
  const { x, y, armZ, arm, magZ, mag, pitch } = PRESS;
  const col = plan(x - 13, x + 13, -104, -80, 2);
  box("press.base", plan(x - 22, x + 22, -116, -66, 2), 0, 6, { tone: "mid" }, { layer: "mid", bevel: 0.8, extra: D(k.corners(plan(x - 22, x + 22, -116, -66, 2), 4).map(([px, py]) => at([px, py, 6])), { size: 0.55 }) });
  box("press.column", col, 6, armZ - 6, { tone: "mid" }, { layer: "mid", bevel: 0.8, inner: L([30, 70, 110].map((z) => k.sideSeam(col, z, P, 3)).join(""), { tone: "faint" }) });
  const armPlan = plan(x - 11, x + 11, -104, y + 14, 2);
  box("press.arm", armPlan, armZ, arm, { tone: "mid" }, {
    layer: "front",
    bevel: 0.8,
    inner: L(k.sideSeam(armPlan, armZ + 4, P, 3), { tone: "faint" }),
    extra: D([-96, -88, y + 6].map((py) => at([x, py, armZ + arm])), { size: 0.55 }) + L(k.planOutline(plan(x - 6, x + 6, -70, y + 4, 1.2), armZ + arm, P, 3), { tone: "faint" }),
  });
  // The ram's guide hanging from the arm, and the ram, which the page drives down.
  post("press.guide", x, y, 5.2, magZ + mag + 4, armZ - magZ - mag - 4, { tone: "mid" }, { layer: "front", owner: "press.guide", inner: L(k.sideArc(x, y, 5.2, armZ - 8, P, 24), { tone: "faint" }), extra: L(k.knurl(x, y, 5.2, magZ + mag + 6, magZ + mag + 12, 22, P), { tone: "lo" }) });
  // The magazine rail under the arm, and the shuttle on it.
  const rail = plan(x - 46, x + 46, y - 14, y - 10, 0.8);
  box("press.rail", rail, magZ + mag + 1, 3, { tone: "mid" }, { layer: "front", bevel: 0.3 });
  // A cross plate under the arm carries the rail on two hangers.
  const cross = plan(x - 46, x + 46, y - 16, y - 8, 1);
  box("press.rail.plate", cross, armZ - 3, 3, { tone: "mid" }, { layer: "front", bevel: 0.3, extra: D([at([x - 42, y - 12, armZ]), at([x + 42, y - 12, armZ])], { size: 0.45 }) });
  // A pair of guide rods carries the rail, each with a collar under the cross plate.
  for (const gx of [x - 42, x + 42]) {
    post(`press.guiderod.${gx}`, gx, y - 12, 1.5, magZ + mag + 4, armZ - 3 - magZ - mag - 4 - 3, { tone: "mid", crease: "none" }, { layer: "front", owner: "press.rail" });
    post(`press.guiderod.collar.${gx}`, gx, y - 12, 2.6, armZ - 6, 3, { tone: "mid" }, { layer: "front", owner: "press.rail" });
  }
  // Two tie rods in front of the column, nutted to the base and under the arm.
  for (const tx of [x - 9, x + 9]) {
    post(`press.tierod.${tx}`, tx, -77, 1.8, 8.5, armZ - 2.5 - 8.5, { tone: "mid", crease: "none" }, { layer: "mid", owner: "press.tierods" });
    for (const nz of [6, armZ - 2.5]) post(`press.tierod.nut.${tx}.${nz}`, tx, -77, 3, nz, 2.5, { tone: "mid" }, { layer: "mid", owner: "press.tierods", steps: 6 });
  }
  const shuttle = [];
  const n = M.TOOLS.length;
  const sx0 = x - (n * pitch) / 2;
  const frame = plan(sx0 - 2, sx0 + n * pitch + 2, y - 8, y + 8, 1);
  // The shuttle's carrier, riding the rail behind the magazine.
  shuttle.push(S(k.slabOf(plan(sx0 + 4, sx0 + n * pitch - 4, y - 10, y - 8, 0.4), magZ, mag + 7, P, 2), { tone: "mid", crease: "none" }));
  shuttle.push(S(k.slabOf(frame, magZ, 2, P, 3), { tone: "mid" }));
  for (let i = 0; i <= n; i++) {
    const px = sx0 + i * pitch;
    shuttle.push(S(k.slabOf(plan(px - 0.6, px + 0.6, y - 8, y - 5, 0.2), magZ + 2, mag - 4, P, 2), { tone: "mid", crease: "none" }));
  }
  const pockets = [];
  for (let i = 0; i < n; i++) {
    const cx = sx0 + (i + 0.5) * pitch;
    pockets.push(`<g data-cart="${i}">${W.cartridgeAt(i, [cx - (W.CART.x1 - W.CART.x0) / 2, y - (W.CART.y1 - W.CART.y0) / 2, magZ + 2])}</g>`);
  }
  shuttle.push(pockets.join(""));
  shuttle.push(S(k.slabOf(plan(sx0 - 2, sx0 + n * pitch + 2, y - 8, y + 8, 1), magZ + mag - 2, 2, P, 3, 0.3), { tone: "mid" }));
  // The pockets are open at the front, so the six cartridges show; their dividers stand at the back.
  shuttle.push(D(Array.from({ length: n + 1 }, (_, i) => at([sx0 + i * pitch, y + 8, magZ + mag])), { size: 0.4 }));
  const shuttleShapes = [
    rec(A.slab(plan(sx0 + 4, sx0 + n * pitch - 4, y - 10, y - 8, 0.4), magZ, mag + 7, { name: "press.shuttle.carrier", owner: "press.shuttle" }, 2)),
    rec(A.slab(frame, magZ, 2, { name: "press.shuttle.floor", owner: "press.shuttle" }, 3)),
    rec(A.slab(frame, magZ + mag - 2, 2, { name: "press.shuttle.roof", owner: "press.shuttle" }, 3)),
  ];
  put("press.shuttle", [x, y, magZ + mag / 2], shuttle.join(""), shuttleShapes, { layer: "front", part: "shuttle" });
  // The ram: a rod out of the guide with a chuck that carries the cartridge down.
  const guideFoot = magZ + mag + 4;
  const chuck = PRESS.chuckRest;
  const ram = [
    S(k.cylinder(x, y, 2.2, chuck + 5, 70, P, 16), { tone: "mid", crease: "none" }),
    S(k.cylinder(x, y, 4.4, chuck, 5, P, 24), { tone: "hi", lit: true, className: "wl-lit-part" }),
    `<g data-part="ram-cart"></g>`,
  ].join("");
  const ramClip = clipOf("wl-ram-clip", x - 30, x + 30, y - 30, y + 30, 0, guideFoot);
  put("press.ram", [x, y, magZ], `${ramClip}<g clip-path="url(#wl-ram-clip)"><g data-part="ram">${ram}</g></g>`, [rec(A.cylinder(x, y, 4.4, chuck, guideFoot - chuck, { name: "press.ram.chuck", owner: "press.guide" }))], { layer: "front", bias: 1 });
}

// ---------------------------------------------------------------------------------------------
// Station 4, Sustain: a light gate that counts each fitted tray, a small adoption gauge whose needle
// rises tray by tray, and the plinth the hour counter (FIG. 6's geometry) stands on.
export const ADOPT = { x: 708, y: 82, z: 38, r: 11, from: -90, span: 180 };
export const COUNTER_MOUNT = { x0: 800, x1: 938, y0: -128, y1: -56 }; // past the gantry, so nothing stands in front of it
/** The hour counter (FIG. 6's own geometry) stands on the plinth at this scale, its window to the front. */
export const COUNTER_AT = { scale: 0.55, z: 10 };
function sustain() {
  const ex = LINE.eye;
  for (const [side, y, layer] of [["back", -44, "mid"], ["front", 48, "front"]]) {
    const foot = plan(ex - 8, ex + 8, y - 6, y + 6, 1.4);
    box(`gate.${side}.foot`, foot, 0, 2, { tone: "lo" }, { layer, bevel: 0, extra: D(k.corners(foot, 2.6).map(([px, py]) => at([px, py, 2])), { size: 0.45 }) });
    const col = plan(ex - 3.5, ex + 3.5, y - 3.5, y + 3.5, 1);
    box(`gate.${side}.column`, col, 2, 34, { tone: "mid" }, { layer, bevel: 0.4 });
    const head = plan(ex - 6, ex + 6, y - 5, y + 5, 1.4);
    const lensY = side === "back" ? y + 5 : y - 5;
    box(`gate.${side}.head`, head, 36, 12, { tone: "mid" }, {
      layer,
      bevel: 0.5,
      inner: L(k.sideSeam(head, 40, P, 3), { tone: "faint" }),
      extra: side === "front" ? D([at([ex, y + 5, 44])], { size: 0.8, tone: "hi" }) : D([at([ex, lensY, 42])], { size: 0.8, tone: "hi" }),
    });
  }
  // The adoption gauge: a dial on a short post, its face toward the viewer; 0 to 100 % of the trays fitted.
  const g = ADOPT;
  const base = plan(g.x - 9, g.x + 9, g.y - 9, g.y + 4, 1.4);
  box("adopt.base", base, 0, 3, { tone: "mid" }, { layer: "front", bevel: 0.5, extra: D([at([g.x - 6, g.y - 6, 3]), at([g.x + 6, g.y - 6, 3])], { size: 0.45 }) });
  post("adopt.post", g.x, g.y - 3, 2.6, 3, g.z - g.r - 3, { tone: "mid", crease: "none" }, { layer: "front" });
  const Fa = ALONG_Y(g.x, g.y - 5, g.z);
  turned("adopt.case", Fa, [[0, g.r], [5, g.r], [5, g.r + 0.5], [6.5, g.r + 0.5]], { tone: "mid" }, { layer: "front", extra: L(G.ribsOf(Fa, 5.1, 6.4, g.r + 0.5, 48, P), { tone: "lo" }) });
  const face = g.y + 1.5;
  const ticks = [];
  for (let i = 0; i <= 6; i++) {
    const a = ((g.from + (i / 6) * g.span) * Math.PI) / 180;
    const r0 = g.r - 1.8;
    const r1 = r0 - (i % 3 === 0 ? 2.6 : 1.5);
    ticks.push({ major: i % 3 === 0, d: `M${W.f2(g.x + Math.sin(a) * r0)} ${W.f2(-g.z - Math.cos(a) * r0)}L${W.f2(g.x + Math.sin(a) * r1)} ${W.f2(-g.z - Math.cos(a) * r1)}` });
  }
  const arc = (r) => `M${W.f2(g.x - r)} ${-g.z}A${r} ${r} 0 0 1 ${W.f2(g.x + r)} ${-g.z}`;
  const faceSvg = [
    `<g transform="${k.sideMatrix([0, face], 0, P, "left")}">`,
    `<circle class="iso-line" data-tone="lo" cx="${g.x}" cy="${-g.z}" r="${g.r - 1.2}"/>`,
    L(arc(g.r - 1.8), { tone: "lo" }),
    L(ticks.filter((t) => !t.major).map((t) => t.d).join(""), { tone: "lo" }),
    L(ticks.filter((t) => t.major).map((t) => t.d).join(""), { tone: "mid" }),
    `<g data-part="adopt-needle"><path class="iso-line" data-tone="hi" data-free="start" style="stroke-width:1.2" d="M${g.x} ${W.f2(-g.z + 2)}L${g.x} ${W.f2(-g.z - g.r + 3.6)}" transform="rotate(${g.from} ${g.x} ${-g.z})"/></g>`,
    `<circle class="iso-line" data-tone="hi" cx="${g.x}" cy="${-g.z}" r="1.1"/>`,
    `</g>`,
  ].join("");
  put("adopt.face", [g.x, face, g.z], faceSvg, [rec(A.disc(G.frameOf([g.x, face - 0.2, g.z], [0, 1, 0], [1, 0, 0], [0, 0, 1]), 0, 0.2, g.r - 1, { name: "adopt.face", owner: "adopt" }))], { layer: "front", bias: 2 });
  // The counter's plinth: a machined plate on four feet with its four mounting bolts.
  const m = COUNTER_MOUNT;
  const pl = plan(m.x0, m.x1, m.y0, m.y1, 3);
  for (const [px, py] of byDepth(k.corners(pl, 9))) box(`counter.foot.${px}.${py}`, plan(px - 5, px + 5, py - 5, py + 5, 1.6), 0, 4, { tone: "lo" }, { layer: "mid", bevel: 0.3 });
  box("counter.plinth", pl, 4, 6, { tone: "mid" }, {
    layer: "mid",
    bevel: 0.8,
    inner: L(k.sideSeam(pl, 6.5, P, 3), { tone: "faint" }),
    extra: L(k.planOutline(k.insetPlan(pl, 5), 10, P, 3), { tone: "faint" }) + L(k.corners(pl, 13).map(([px, py]) => k.ring(px, py, 2.2, 10, P, 14)).join(""), { tone: "lo" }) + D(k.corners(pl, 13).map(([px, py]) => at([px, py, 10])), { size: 0.55 }),
  });
  // The hour counter itself, placed by its own module in this camera: one item here, recorded as
  // the box its parts fill. Its drums roll to the hours saved so far this week.
  const bounds = HC.counterBounds(false);
  const xs = bounds.map((p) => p[0]);
  const ys = bounds.map((p) => p[1]);
  const zs = bounds.map((p) => p[2]);
  const s = COUNTER_AT.scale;
  const mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const origin = [(m.x0 + m.x1) / 2 - mid[0] * s, (m.y0 + m.y1) / 2 - mid[1] * s, COUNTER_AT.z];
  const world = (x, y, z) => [origin[0] + x * s, origin[1] + y * s, origin[2] + z * s];
  const lo = world(Math.min(...xs), Math.min(...ys), Math.min(...zs));
  const hi = world(Math.max(...xs), Math.max(...ys), Math.max(...zs));
  const counter = HC.counterParts(P, { origin, scale: s, id: "wl-hc" });
  put("counter", [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2], `<g class="wl-counter">${counter}</g>`, [rec(A.box(lo, hi, { name: "counter", owner: "counter" }))], { layer: "mid" });
  drive(world(142, 18.6, 63));
}

/**
 * The belt drives the counter: a right-angle gearbox on the far drum's back end turns its drive along
 * the line, a line shaft on two pillow blocks carries it past the counter's plinth, and a chain climbs
 * from a sprocket on its end to one on the counter's own drive shaft. The chain runs with the belt.
 */
function drive([xe, yc, zc]) {
  const F = W.FRAME;
  const x = W.BELT.x1;
  const y = -48;
  const z = W.DRUM_Z;
  const gear = plan(x - 7, x + 7, F.back - 10 - 14, F.back - 10, 1.2);
  box("drive.gearbox", gear, 1.4, z + 10 - 1.4, { tone: "mid" }, {
    layer: "mid",
    bevel: 0.5,
    owner: "drive",
    inner: L(k.sideSeam(gear, z + 2, P, 3), { tone: "faint" }),
    extra: D([at([x - 4, gear.y + 3, z + 10]), at([x + 4, gear.y + gear.d - 3, z + 10])], { size: 0.45 }) + D([at([x + 7, y, z])], { size: 0.7, tone: "mid" }),
  });
  const Fx = G.frameOf([x + 7, y, z], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const len = xe - 2 - (x + 7);
  turned("drive.shaft", Fx, [[0, 1.8], [len, 1.8]], { tone: "mid" }, { layer: "mid", owner: "drive" });
  for (const px of [x + 40, xe - 16]) {
    const block = plan(px - 5, px + 5, y - 5, y + 5, 1);
    box(`drive.pillow.${Math.round(px)}`, block, 0, z - 1.8, { tone: "mid" }, { layer: "mid", bevel: 0.4, owner: "drive", extra: D([at([px - 3.5, y + 5, 2]), at([px + 3.5, y + 5, 2])], { size: 0.4 }) });
  }
  // The two sprockets, on the line shaft's end and on the counter's shaft end, and the chain between.
  const R0 = 5;
  for (const [name, sy, sz, owner] of [["drive.sprocket.low", y, z, "drive"], ["drive.sprocket.high", yc, zc, "counter"]]) {
    const Fs = G.frameOf([xe - 2, sy, sz], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
    turned(name, Fs, [[0, R0], [1.6, R0]], { tone: "mid" }, { layer: "mid", owner, extra: D(G.dotsOf(Fs, 1.6, R0 - 1.2, 10, P, { all: true }), { size: 0.35, tone: "mid" }) });
  }
  const cx = xe + 0.8; // just in front of the sprockets' faces
  const [ay, az, by, bz] = [y, z, yc, zc];
  const len2 = Math.hypot(by - ay, bz - az);
  const [dy, dz] = [(by - ay) / len2, (bz - az) / len2];
  const [ny, nz] = [-dz, dy];
  const rr = R0 - 0.6; // on the sprockets' teeth
  const pts = [];
  const arc = (oy, oz, from, to) => {
    for (let i = 0; i <= 12; i++) {
      const a = from + ((to - from) * i) / 12;
      pts.push([cx, oy + rr * Math.cos(a), oz + rr * Math.sin(a)]);
    }
  };
  const base = Math.atan2(nz, ny);
  arc(by, bz, base, base - Math.PI); // round the top sprocket, from the +n side to the −n side
  arc(ay, az, base - Math.PI, base - 2 * Math.PI); // and round the bottom one, back to +n
  const chain = k.pathOf(pts.map(at), true);
  const links = R.route("drive.chain", pts, 0.5, { closed: true, owner: "counter", limp: true });
  put("drive.chain", [cx, (ay + by) / 2, (az + bz) / 2], L(chain, { tone: "mid" }) + `<path class="iso-line" data-tone="lo" data-part="chain" style="stroke-dasharray:0.6 2.2;stroke-width:2.2" d="${chain}"/>`, links, { layer: "mid", bias: 2 });
}

// ---------------------------------------------------------------------------------------------
// The end of the line: an output rack of two bays, one in front of the belt and one behind, each
// stacking three fitted trays between four corner guides, filled by a gantry whose gripper picks each
// tray off the belt end.
const OUT = W.OUT;
function output() {
  const x = OUT.x;
  const { w, d } = W.TRAY_PLAN;
  M.LINE.outV.forEach((by, bay) => {
    const layer = bay === 0 ? "front" : "mid";
    const floor = plan(x - w / 2 - 6, x + w / 2 + 6, by - d / 2 - 4, by + d / 2 + 4, 2);
    box(`rack${bay}.floor`, floor, BT - 4, 4, { tone: "mid" }, { layer, bevel: 0.6, extra: L(k.planOutline(k.insetPlan(floor, 3.5), BT, P, 3), { tone: "faint" }) });
    for (const [px, py] of byDepth(k.corners(floor, 5))) post(`rack${bay}.leg.${px}.${py}`, px, py, 2.6, 0, BT - 4, { tone: "mid", crease: "none" }, { layer });
    // Corner guides: angle irons standing at the floor's corners. The near ones cover the stack.
    const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    for (const [sx, sy] of corners) {
      const gx = x + sx * (w / 2 + 2);
      const gy = by + sy * (d / 2 + 2);
      const near = sx * 0.57 + sy * 0.82 > 0;
      const g = plan(gx - 2, gx + 2, gy - 2, gy + 2, 0.4);
      box(`rack${bay}.guide.${sx}.${sy}`, g, BT, OUT.guideTop - BT, { tone: "mid" }, { layer: near ? (bay === 0 ? "top" : "mid2") : layer, bevel: 0, extra: D([at([gx, gy, OUT.guideTop])], { size: 0.45 }) });
    }
  });
  // The gantry: two posts on the bench, a beam across the line above both bays.
  const [yF, yB] = [M.LINE.outV[0] + 30, M.LINE.outV[1] - 36];
  for (const [side, py, layer] of [["back", yB, "mid"], ["front", yF, "top"]]) {
    const foot = plan(x - 9, x + 9, py - 7, py + 7, 1.4);
    box(`gantry.${side}.foot`, foot, 0, 2.4, { tone: "lo" }, { layer, bevel: 0, extra: D(k.corners(foot, 2.6).map(([px, pp]) => at([px, pp, 2.4])), { size: 0.45 }) });
    box(`gantry.${side}.post`, plan(x - OUT.post, x + OUT.post, py - OUT.post, py + OUT.post, 0.8), 2.4, OUT.gantryZ - 2.4, { tone: "mid" }, { layer, bevel: 0.4, inner: L(k.sideSeam(plan(x - OUT.post, x + OUT.post, py - OUT.post, py + OUT.post, 0.8), 60, P, 3), { tone: "faint" }) });
  }
  const beam = plan(x - 6, x + 6, yB - 6, yF + 6, 1.4);
  box("gantry.beam", beam, OUT.gantryZ, 8, { tone: "mid" }, { layer: "top", bevel: 0.6, inner: L(k.sideSeam(beam, OUT.gantryZ + 3, P, 3), { tone: "faint" }), extra: D([yB, yF].map((py) => at([x, py, OUT.gantryZ + 8])), { size: 0.55 }) });
  // The carriage on the beam and the gripper under it, drawn at home over the belt end.
  const g = M.gantryAt(0);
  const carriage = plan(x - 9, x + 9, g.y - 8, g.y + 8, 1.4);
  const parts = [S(k.slabOf(carriage, OUT.gantryZ - 6, 6, P, 3, 0.4), { tone: "mid" }), D([at([x - 5, g.y - 5, OUT.gantryZ]), at([x + 5, g.y + 5, OUT.gantryZ])], { size: 0.45 })];
  const head = g.z + 40;
  const jawX = W.TRAY_PLAN.w / 2 + 1.5 + 4;
  const gripShapes = [
    rec(A.slab(carriage, OUT.gantryZ - 6, 6, { name: "gantry.carriage", owner: "gantry.carriage" }, 3)),
    rec(A.cylinder(x, g.y, 1.8, head + 4, OUT.gantryZ - 6 - head - 4, { name: "gantry.rod", owner: "gantry.carriage" })),
    rec(A.slab(plan(x - jawX - 2, x + jawX + 2, g.y - 5, g.y + 5, 1), head, 4, { name: "gantry.head", owner: "gantry.carriage" }, 3)),
    rec(A.slab(plan(x - jawX - 2, x - jawX, g.y - 4, g.y + 4, 0.4), g.z, head - g.z, { name: "gantry.jaw.far", owner: "gantry.carriage" }, 2)),
    rec(A.slab(plan(x + jawX, x + jawX + 2, g.y - 4, g.y + 4, 0.4), g.z, head - g.z, { name: "gantry.jaw.near", owner: "gantry.carriage" }, 2)),
  ];
  put("gantry.carriage", [x, g.y, OUT.gantryZ - 3], `<g data-part="carriage">${parts.join("")}<g data-part="gripper">${W.gripperSvg(x, g.y, g.z, 1)}</g></g>`, gripShapes, { layer: "top", bias: 2 });
}

// ---------------------------------------------------------------------------------------------
bench();
conveyor();
hood();
arch();
lanes();
press();
sustain();
output();

// Settle the static order, then lay it out in layers with the live slots between them:
//   back · mid · back bay slot · mid2 · conveyor · lanes (divider, back pusher, lane slot …) · the press's
//   frame · belt slot · front · front bay slot · top
// The lanes come after the conveyor: a tray crossing between the belt and its lane stands on the belt's
// top, so the belt is under it all the way, and so is the back pusher's plate as it reaches over the
// belt. The press stands beside lane 1, nearer than its tray, so its frame (not its base plate) comes after the lanes. The
// depth-order audit checks every pair of fixed parts in this order; the trays are checked by eye.
// Keys are rewritten to the drawn order so the audit checks what is on screen.
for (const item of laneItems) if (item.shapes) R.put({ name: item.name, at: item.at ?? [0, 0, 0], svg: item.svg, shapes: item.shapes, layer: "lanes" });
A.settle(R, P);
R.items.sort((a, b) => a.key - b.key);
const ORDER = ["back", "lanes", "mid", "mid2", "conveyor", "front", "top"];
const byLayer = Object.fromEntries(ORDER.map((name) => [name, R.items.filter((i) => (i.layer ?? "back") === name)]));
// The lanes keep their own order: divider, back pusher, slot, from the near end.
const laneByName = new Map(byLayer.lanes.map((i) => [i.name, i]));
// Its base plate lies low behind the light gate and keeps its place.
const isPress = (i) => i.name.startsWith("press.") && i.name !== "press.base";
const sequence = [
  ...byLayer.back,
  ...byLayer.mid.filter((i) => !isPress(i)),
  { slot: "stack-back" },
  ...byLayer.mid2.filter((i) => !isPress(i)),
  ...byLayer.conveyor,
  ...laneItems.map((i) => (i.slot ? { slot: i.slot } : laneByName.get(i.name))),
  ...byLayer.mid.filter(isPress),
  ...byLayer.mid2.filter(isPress),
  { slot: "belt" },
  ...byLayer.front,
  { slot: "stack-front" },
  ...byLayer.top,
];
const drawn = sequence.filter((i) => !i.slot);
R.items.splice(0, R.items.length, ...drawn);
R.items.forEach((item, index) => (item.key = index));

const ITEM = (item) => `<g class="it" data-name="${item.name}">${item.svg}</g>`;
const BELT_CLIP = `<clipPath id="wl-belt-clip"><path d="${k.pathOf(k.roundedPlan(plan(W.BELT.x0, W.BELT.x1, W.BELT.y0, W.BELT.y1, 0), 1).map(([x, y]) => at([x, y, BT])), true)}"/></clipPath>`;
const seamLayer = `${BELT_CLIP}<g clip-path="url(#wl-belt-clip)"><path class="iso-line" data-tone="faint" data-part="seams" d="${W.seamD(W.SEAM / 2)}"/></g>`;

function layers(slots = {}) {
  const out = [`<path class="iso-halo" d="${k.haloOf(W.BENCH, -W.BENCH_H - W.FOOT_H, W.BENCH_H, P)}"/>`];
  for (const item of sequence) {
    if (item.slot) out.push(`<g data-slot="${item.slot}">${slots[item.slot] ?? ""}</g>`);
    else out.push(ITEM(item));
    if (item.name === "belt.top") out.push(seamLayer);
  }
  return out.join("");
}

const LABEL =
  "A machine on a bench that does WogNext's job: a conveyor carries six trays of paperwork, one for each of a finance team's weekly tasks, " +
  "each stack as tall as the hours it takes. An arch scans each tray and a gauge reads its hours; a rack sorts them by hours saved; " +
  "a press fits each with the tool that suits it and the stack presses down; a counter adds up the hours saved.";

/**
 * Shorter path data: drop repeated points (the kit emits zero-length steps along curves) and write
 * each step relative to the last, to 0.1. Only plain M/L/Z paths are touched; anything with other
 * commands is left as it is.
 */
const num = (n) => {
  const v = Math.round(n * 10) / 10;
  const t = String(v === 0 ? 0 : v);
  return t.replace(/^(-?)0\./, "$1.");
};
function minifyD(d) {
  if (!/^[MLZ\d.\s-]+$/.test(d)) return d;
  const out = [];
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  let last = "";
  for (const [, cmd, args] of d.matchAll(/([MLZ])([^MLZ]*)/g)) {
    if (cmd === "Z") {
      out.push("z");
      [x, y] = [sx, sy];
      last = "z";
      continue;
    }
    const n = args.trim().split(/[\s,]+/).filter(Boolean).map(Number);
    for (let i = 0; i + 1 < n.length; i += 2) {
      const [ax, ay] = [Math.round(n[i] * 10) / 10, Math.round(n[i + 1] * 10) / 10];
      const move = cmd === "M" && i === 0;
      if (!move && ax === x && ay === y) continue;
      const c = move ? "m" : "l";
      const pair = num(ax - x) + (ay - y < 0 ? "" : " ") + num(ay - y);
      out.push((c === last && !move ? (ax - x < 0 ? "" : " ") : c) + pair);
      last = c === "m" ? "l" : c; // after a moveto, further pairs are linetos
      if (move) [sx, sy] = [ax, ay];
      [x, y] = [ax, ay];
    }
  }
  return out.join("");
}
const minify = (svg) => svg.replace(/ d="([^"]*)"/g, (_, d) => ` d="${minifyD(d)}"`);

const svgOf = (slots) => k.figureSvg({ width: W.WIDTH, height: W.HEIGHT, className: "wl-svg", label: LABEL, body: [layers(slots)] });

// ---------------------------------------------------------------------------------------------
// The Services close-ups (FIG. 2 to 4): the same drawing posed at one moment, cropped to a 5:4 frame,
// keeping only the items whose recorded shapes reach into it.
const boundsOnScreen = (item) => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const shape of item.shapes ?? []) {
    const b = A.boundsOf(shape);
    for (const p of [[b.min[0], b.min[1], b.min[2]], [b.max[0], b.min[1], b.min[2]], [b.min[0], b.max[1], b.min[2]], [b.max[0], b.max[1], b.min[2]], [b.min[0], b.min[1], b.max[2]], [b.max[0], b.min[1], b.max[2]], [b.min[0], b.max[1], b.max[2]], [b.max[0], b.max[1], b.max[2]]]) {
      const [sx, sy] = at(p);
      x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy);
    }
  }
  return [x0, y0, x1, y1];
};
const SCREEN = new Map(R.items.map((item) => [item, boundsOnScreen(item)]));

/** The moving parts at time t, written into the drawing's markup (the page does the same live). */
function posed(svg, t) {
  const sc = SC.scene(t);
  const st = M.stationsAt(t);
  const push = M.pushersAt(t);
  const g = M.gantryAt(t);
  const tr = (by) => {
    const [dx, dy] = W.shift(by);
    return `translate(${W.f2(dx)} ${W.f2(dy)})`;
  };
  let out = svg;
  const attr = (part, value) => (out = out.replace(`data-part="${part}"`, `data-part="${part}" transform="${value}"`));
  attr("scan", tr([sc.sweep, 0, 0]));
  out = out.replace(/(<g data-part="gauge-needle"[^>]*><path[^>]*transform=")rotate\([^)]*\)/, `$1rotate(${W.f2(GAUGE.from + (GAUGE.span * sc.reading) / GAUGE.max)} ${GAUGE.x} ${-GAUGE.z})`);
  out = out.replace(/(<g data-part="adopt-needle"><path[^>]*transform=")rotate\([^)]*\)/, `$1rotate(${W.f2(ADOPT.from + ADOPT.span * st.adoption)} ${ADOPT.x} ${-ADOPT.z})`);
  attr("shuttle", tr([sc.shuttle, 0, 0]));
  M.TOOLS.forEach((_, i) => {
    const owner = M.TRAYS.find((tray) => SC.toolIndex(tray) === i);
    if (t >= owner.at.press + 0.6 && t < M.RESET_AT + 1.2) out = out.replace(`data-cart="${i}"`, `data-cart="${i}" style="opacity:0"`);
  });
  attr("ram", tr([0, 0, sc.ram]));
  if (sc.carrying) {
    const w = W.CART.x1 - W.CART.x0;
    const d = W.CART.y1 - W.CART.y0;
    const cart = W.cartridgeAt(SC.toolIndex(sc.carrying), [PRESS.x - w / 2, PRESS.y - d / 2, PRESS.magZ + 2], true);
    out = out.replace('<g data-part="ram-cart"></g>', `<g data-part="ram-cart" data-cartridge-lit="" transform="${tr([0, 0, SC.CARRY_GAP])}">${cart}</g>`);
  }
  for (const [side, faces, rest] of [["front", push.front, M.PUSHER.front], ["back", push.back, M.PUSHER.back]]) {
    faces.forEach((face, i) => {
      const [dx, dy] = W.shift([0, face - rest, 0]);
      const lit = push.active?.rank === i + 1 && push.active.side === side ? ' data-pusher-lit=""' : "";
      out = out.replace(`data-part="push-${side}-${i + 1}"`, `data-part="push-${side}-${i + 1}"${lit} transform="translate(${W.f2(dx)} ${W.f2(dy)})"`);
      out = out.replace(`<clipPath id="wl-rod-${side}-${i + 1}"><path data-hold=""`, `<clipPath id="wl-rod-${side}-${i + 1}"><path data-hold="" transform="translate(${W.f2(-dx)} ${W.f2(-dy)})"`);
    });
  }
  attr("carriage", tr([0, g.y - LINE.beltV, 0]));
  out = out.replace(/(<g data-part="gripper">)[\s\S]*?(<\/g><\/g><\/g>)/, (_, open, close) => `${open}${W.gripperSvg(OUT.x, LINE.beltV, g.z, g.open)}${close}`);
  out = out.replace(/data-part="seams" d="[^"]*"/, `data-part="seams" d="${W.seamD(LINE.beltV + t * LINE.speed)}"`);
  // The counter's drums, at the hours saved so far (whole hours: a still never shows a drum mid-roll).
  const counted = Math.round(st.counted);
  for (let i = 0; i < 6; i++) out = out.replace(`data-drum="${i}"`, `data-drum="${i}" transform="translate(0 ${W.f2(-(Math.floor(counted / 10 ** i) % 10) * HC.PITCH)})"`);
  return out;
}

/** The close-ups' idle belt: one more seam before the first (the clip hides it), and the vector of one period. */
function idleSeams(svg, t) {
  const offset = LINE.beltV + t * LINE.speed;
  const first = W.BELT.x0 + (((offset % W.SEAM) + W.SEAM) % W.SEAM) - W.SEAM;
  const extra = k.segment([first, W.BELT.y0, BT], [first, W.BELT.y1, BT], P);
  const [dx, dy] = W.shift([W.SEAM, 0, 0]);
  return svg.replace(/data-part="seams" d="([^"]*)"/, `data-part="seams" style="--seam-dx:${W.f2(dx)}px;--seam-dy:${W.f2(dy)}px" d="${extra}$1"`);
}

/** The trays at time t, each in its slot, far to near. */
function traysAt(t, litCartridge = false, keep = () => true) {
  const slots = {};
  const poses = [...M.TRAYS.map((tray) => ({ tray, pose: M.trayAt(tray, t), last: false })), ...M.TRAYS.map((tray) => ({ tray, pose: M.lastWeekAt(tray, t), last: true }))].filter(({ pose }) => pose.gone < 0.99 && keep(pose));
  poses.sort((a, b) => W.depth([a.pose.u, a.pose.v, a.pose.z]) - W.depth([b.pose.u, b.pose.v, b.pose.z]));
  const last = SC.byPress.filter((tray) => t >= tray.at.seat).pop();
  for (const { tray, pose, last: before } of poses) {
    const [dx, dy] = W.shift([pose.u, pose.v, pose.z]);
    const lit = litCartridge && !before && last === tray;
    const fitted = before || t >= tray.at.seat ? 1 : 0;
    const look = { height: pose.height, tag: pose.tag, seated: fitted, cartridge: fitted, litCartridge: lit };
    const slot = W.slotOf(pose);
    slots[slot] = (slots[slot] ?? "") + `<g transform="translate(${W.f2(dx)} ${W.f2(dy)})"${lit ? ' data-cartridge-lit=""' : ""} opacity="${W.f2(1 - pose.gone)}">${W.traySvg(tray.task, look)}</g>`;
  }
  return slots;
}

const email = M.TRAYS.find((tray) => tray.rank === 1);
const CROPS = {
  // FIG. 3: the scan arch's dial reading the email tray's 30 h, its tag just dropped into the holder.
  scan: { box: { x0: 170, x1: 218, y0: -4, y1: 70, z0: 26, z1: 118 }, t: email.at.scan + 1.35, lit: "discover" },
  // FIG. 2: the press seating Copilot in Outlook's cartridge in the email tray.
  fit: { box: { x0: 580, x1: 660, y0: -36, y1: 30, z0: 22, z1: 128 }, t: email.at.press + 0.85, lit: "build" },
  // FIG. 4: the output rack with all six fitted trays stacked in its two bays, and the counter at 50.
  output: { box: { x0: 726, x1: 938, y0: -128, y1: 92, z0: 0, z1: 120 }, t: M.RESET_AT - 0.2, lit: "sustain" },
};

function cropSvg(name, { box, t, lit }) {
  const view = W.frameOf(box, 6, 5 / 4);
  const [vx, vy, vw, vh] = view;
  const near = ([x0, y0, x1, y1]) => x1 >= vx - 4 && x0 <= vx + vw + 4 && y1 >= vy - 4 && y0 <= vy + vh + 4;
  // A tray is kept if its footprint, up to its paper's top, reaches into the frame.
  const inFrame = (pose) => {
    const pts = k.boxCorners(plan(pose.u - 24, pose.u + 24, pose.v - 20, pose.v + 20, 0), pose.z, pose.z + 8 + pose.height).map(at);
    return near([Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))]);
  };
  const slots = traysAt(t, lit === "build", inFrame);
  const out = [];
  for (const item of sequence) {
    if (item.slot) out.push(`<g data-slot="${item.slot}">${slots[item.slot] ?? ""}</g>`);
    else if (!item.shapes?.length || near(SCREEN.get(item))) out.push(ITEM(item));
    if (item.name === "belt.top") out.push(seamLayer);
  }
  let svg = k.figureSvg({ width: W.WIDTH, height: W.HEIGHT, className: "wl-svg", label: LABEL, body: [out.join("")] });
  svg = idleSeams(posed(svg, t), t).replace(`viewBox="0 0 ${W.WIDTH} ${W.HEIGHT}"`, `viewBox="${view.join(" ")}"`);
  // Its own ids, so its clips never pick up the live figure's.
  svg = svg.replaceAll('id="wl-', `id="wl-${name}-`).replaceAll("url(#wl-", `url(#wl-${name}-`);
  return minify(svg);
}
const STATION_SVGS = Object.fromEntries(Object.entries(CROPS).map(([name, crop]) => [name, cropSvg(name, crop)]));
const STATION_LIT = Object.fromEntries(Object.entries(CROPS).map(([name, crop]) => [name, crop.lit]));

const art = `// Generated by figure/workline/build.mjs. Do not edit by hand.
export const WORKLINE_SVG = ${JSON.stringify(minify(svgOf({})))};
`;
// The few numbers the engine needs from the build, apart from the drawings, so a close-up that runs
// the engine doesn't carry the whole line's art.
const parts = `// Generated by figure/workline/build.mjs. Do not edit by hand.
export const ARCH = ${JSON.stringify(ARCH)} as const;
export const GAUGE = ${JSON.stringify(GAUGE)} as const;
export const PRESS = ${JSON.stringify(PRESS)} as const;
export const ADOPT = ${JSON.stringify(ADOPT)} as const;
export const OUT = ${JSON.stringify(OUT)} as const;
export const PUSH = ${JSON.stringify(PUSH)} as const;
export const COUNTER_MOUNT = ${JSON.stringify(COUNTER_MOUNT)} as const;
/** One digit step on the counter's drums, in its face plane (from FIG. 6's geometry). */
export const COUNTER_PITCH = ${HC.PITCH};
`;
const stationsArt = `// Generated by figure/workline/build.mjs. Do not edit by hand.
// The Services close-ups (FIG. 2 to 4), cropped from the work line's drawing; loaded as they near view.
export const STATION_SVG = ${JSON.stringify(STATION_SVGS)} as const;
export const STATION_LIT = ${JSON.stringify(STATION_LIT)} as const;
/** One belt period (a seam) on screen in these frames, for the idle creep. */
export const STATION_SEAM = { length: ${W.SEAM}, screen: ${JSON.stringify(W.shift([W.SEAM, 0, 0]).map(W.f2))} } as const;
`;
writeFileSync(join(SITE, "src", "figures", "workline-stations-art.ts"), stationsArt);
writeFileSync(join(SITE, "src", "figures", "workline-parts.ts"), parts);
writeFileSync(join(SITE, "src", "figures", "workline-art.ts"), art);
console.log(`wrote src/figures/workline-art.ts (${R.items.length} items, ${(art.length / 1024).toFixed(0)} KB)`);

// A still at time t for the checks: the trays drawn in their slot, sorted far to near.
if (process.argv.includes("--page")) {
  const t = Number(arg("--at", "6.2"));
  const station = M.STATIONS[Number(arg("--step", "0"))];
  const trays = traysAt(t, station === "build");
  // --frame shows one station as a phone does: the same drawing in that station's own viewBox.
  const frame = arg("--frame", "");
  const framed = (svg) => (frame ? svg.replace(`viewBox="0 0 ${W.WIDTH} ${W.HEIGHT}"`, `viewBox="${W.phoneFrame(frame, t).join(" ")}"`) : svg);
  const css = ["src/styles/tokens.css", "src/figures/workline.css"].map((f) => readFileSync(join(SITE, f), "utf8")).join("\n");
  const tray = M.trayAtStation(station, t);
  const body = `<style>${css} body{background:var(--paper)} .iso-plate{background:var(--plate);box-shadow:0 0 0 1px var(--rule)}</style>` +
    k.plateHtml({ fig: "Fig. 5", title: "The work line", hint: "Pick a step, or let it run", readout: M.READOUT[station](tray.task), body: `<div class="iso-stage wl" data-lit="${station}">${framed(minify(posed(svgOf(trays), t)))}</div>` });
  writeFileSync(join(HERE, "workline-light.html"), k.pageHtml({ title: "The work line", theme: "light", body, width: 1320 }));
  console.log(`wrote figure/workline/workline-light.html at t = ${t}`);
}

// The ram's rod runs up inside its guide, clipped there; what shows of it at rest is its chuck. The
// scan carriage draws its curtain of light below the bar, which is light, not a solid.
A.auditOrExit(R, P, { cover: ["press.ram", "scan.carriage"] });
