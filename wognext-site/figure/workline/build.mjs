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
import * as G from "./kit/lathe.mjs";
import * as A from "./kit/audit.mjs";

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
  const strip = plan(226, 1040, B.y + B.d - 17, B.y + B.d - 9, 1);
  const ticks = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.8, 0.7, [2, 3.8], P);
  box("bench.ruler", strip, 0, 0.7, { tone: "lo", crease: "none" }, { bevel: 0, extra: L(ticks.minor, { tone: "lo" }) + L(ticks.major, { tone: "mid" }) + D([at([strip.x + 2, strip.y + 4, 0.7]), at([strip.x + strip.w - 2, strip.y + 4, 0.7])], { size: 0.45 }), bias: -4000 });

  // The label plate at the left end, WOGNEXT engraved: the figure's one word.
  const label = plan(112, 204, B.y + B.d - 34, B.y + B.d - 14, 1.4);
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
const LEGS_X = [86, 300, 520, 700, 950];
function conveyor() {
  const { x0, x1, y0, y1 } = W.BELT;
  const F = W.FRAME;
  for (const fy of [F.back, F.front]) {
    for (const lx of LEGS_X) {
      const leg = plan(lx - 6, lx + 6, fy - 1, fy + F.t + 1, 0.6);
      box(`frame.leg.${fy}.${lx}`, leg, 1.4, F.z0 - 1.4, { tone: "mid" }, { bevel: 0.3 });
      const pad = plan(lx - 10, lx + 10, fy - 4, fy + F.t + 4, 1);
      box(`frame.pad.${fy}.${lx}`, pad, 0, 1.4, { tone: "lo", crease: "none" }, { bevel: 0, extra: D([at([lx - 7.5, fy + F.t / 2, 1.4]), at([lx + 7.5, fy + F.t / 2, 1.4])], { size: 0.45 }) });
    }
    const side = plan(x0 - 16, x1 + 16, fy, fy + F.t, 1);
    const holes = [];
    for (let x = x0 + 30; x < x1 - 20; x += 60) holes.push([x, fy + F.t, (F.z0 + F.z1) / 2]);
    const face = fy === F.front ? D(holes.map((p) => at(p)), { size: 0.5, tone: "lo" }) : "";
    box(`frame.side.${fy}`, side, F.z0, F.z1 - F.z0, { tone: "mid" }, { bevel: 0.6, extra: face, inner: L(k.sideSeam(side, F.z0 + 4, P, 3), { tone: "faint" }) });
  }
  // The belt: its top run between the drums, and the drums at each end.
  const beltPlan = plan(x0, x1, y0, y1, 0.4);
  box("belt.top", beltPlan, BT - 2, 2, { tone: "lo", crease: "faint" }, { steps: 2, bevel: 0 });
  for (const [name, x] of [["drum.near", x0], ["drum.far", x1]]) {
    const Fd = ALONG_Y(x, F.back + F.t, W.DRUM_Z);
    const len = F.front - F.back - F.t;
    turned(name, Fd, [[0, W.DRUM_R], [len, W.DRUM_R]], { tone: "mid" }, { inner: L(G.arcOf(Fd, 4, W.DRUM_R, P) + G.arcOf(Fd, len - 4, W.DRUM_R, P), { tone: "faint" }) });
    // Bearing blocks bolted to the outside of both frames, the drum's shaft running in them.
    for (const [side, by] of [["back", F.back - 10], ["front", F.front + F.t]]) {
      const block = plan(x - 9, x + 9, by, by + 10, 1.2);
      box(`${name}.bearing.${side}`, block, 1.4, W.DRUM_Z + 7 - 1.4, { tone: "mid" }, {
        bevel: 0.6,
        extra:
          L(k.ring(x, by + 5, 3.6, W.DRUM_Z + 7, P, 16), { tone: "lo" }) +
          D([at([x, by + 5, W.DRUM_Z + 7])], { size: 0.7, tone: "mid" }) +
          D([at([x - 6, by + 5, W.DRUM_Z + 7]), at([x + 6, by + 5, W.DRUM_Z + 7])], { size: 0.5 }),
      });
      box(`${name}.bearing.${side}.pad`, plan(x - 12, x + 12, by - 1, by + 11, 1), 0, 1.4, { tone: "lo", crease: "none" }, { bevel: 0 });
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
  put("tensioner", [tx + 20, ty, W.DRUM_Z], inner + nut + tSvg[1] + outer + knob, tShapes);
  box("tensioner.pad", plan(tx + 14, tx + 26, ty - 8, ty + 8, 1), 0, 1.4, { tone: "lo", crease: "none" }, { bevel: 0 });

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
  mTurn("motor.knob", [[39.5, 5], [46, 5]], {}, L(G.ribsOf(Fm, 40, 45.6, 5, 22, P), { tone: "lo" }) + L(G.circleOf(Fm, 46, 2.2, P), { tone: "lo" }));
  put("motor", [mx, my + 20, W.DRUM_Z], mSvg.join(""), mShapes);
}

// ---------------------------------------------------------------------------------------------
// The in-feed hood at the near end: a sheet-metal hood over the belt that the week's trays come out
// of. Its back and near panels sit behind the trays; its roof and front panel cover them.
const HOOD = { x0: 80, x1: 162, y0: -46, y1: 54, z1: 100 };
function hood() {
  const { x0, x1, y0, y1, z1 } = HOOD;
  const t = 2.4;
  box("hood.back", plan(x0, x1, y0, y0 + t, 0.4), 0, z1, { tone: "mid" }, { bevel: 0 });
  // The near end panel hangs over the belt, between the two side panels.
  box("hood.end", plan(x0, x0 + t, y0 + t, y1 - t, 0.4), BT + 34, z1 - BT - 34, { tone: "mid" }, { bevel: 0 });
  const roof = plan(x0 - 2, x1 + 2, y0 - 2, y1 + 2, 1.2);
  const louvres = [0.3, 0.42, 0.54, 0.66].map((v) => k.planOutline(plan(x0 + 14, x1 - 14, y0 + v * (y1 - y0) - 1.2, y0 + v * (y1 - y0) + 1.2, 1.2), z1 + 2.4, P, 3)).join("");
  box("hood.roof", roof, z1, 2.4, { tone: "mid" }, { layer: "front", bevel: 0.6, extra: L(louvres, { tone: "lo" }) + D(k.corners(roof, 4).map(([x, y]) => at([x, y, z1 + 2.4])), { size: 0.5 }) });
  const front = plan(x0, x1, y1 - t, y1, 0.4);
  const panel = `<g transform="${k.sideMatrix([0, y1], 0, P, "left")}"><path class="iso-line" data-tone="faint" d="M${x0 + 8} ${-(z1 - 8)}H${x1 - 8}V-30H${x0 + 8}Z"/></g>`;
  const rivets = [];
  for (let x = x0 + 6; x <= x1 - 6; x += 10) rivets.push(at([x, y1, z1 - 4]), at([x, y1, 4]));
  box("hood.front", front, 0, z1, { tone: "mid" }, { layer: "front", bevel: 0, extra: panel + D(rivets, { size: 0.45, tone: "mid" }) });
  // The mouth's lip: a flange round the opening the trays come out of.
  box("hood.lip.top", plan(x1 - 3, x1, y0 + t, y1 - t, 0.3), z1 - 10, 10, { tone: "mid" }, { layer: "front", bevel: 0 });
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
  // The scan carriage and its bar, drawn at the centre; the page sweeps it along x.
  const carriage = [
    S(k.slabOf(plan(x - 6, x + 6, -8, 8, 1), beamZ - 10, 6, P, 3, 0.4), { tone: "mid" }),
    D([at([x - 3, -5, beamZ - 4]), at([x + 3, 5, beamZ - 4])], { size: 0.45 }),
    S(k.slabOf(plan(x - 2.5, x + 2.5, -3, 3, 0.6), beamZ - 26, 16, P, 2), { tone: "mid", crease: "none" }),
    S(k.slabOf(plan(x - 3.6, x + 3.6, -26, 30, 1.2), beamZ - 32, 6, P, 3, 0.4), { tone: "hi", className: "wl-lit-part", lit: true }),
    L(k.planOutline(plan(x - 1.2, x + 1.2, -23, 27, 0.6), beamZ - 32, P, 2), { tone: "lo" }),
  ].join("");
  const carriageShapes = [
    rec(A.slab(plan(x - 6, x + 6, -8, 8, 1), beamZ - 10, 6, { name: "scan.carriage" })),
    rec(A.slab(plan(x - 2.5, x + 2.5, -3, 3, 0.6), beamZ - 26, 16, { name: "scan.stem" })),
    rec(A.slab(plan(x - 3.6, x + 3.6, -26, 30, 1.2), beamZ - 32, 6, { name: "scan.bar" })),
  ];
  put("scan.carriage", [x, 0, beamZ - 20], carriage, carriageShapes, { layer: "front", part: "scan" });
  // The tag magazine on the front of the beam: a box of tag plates over the tray's holder line.
  const mag = plan(x + 6, x + 20, 8, 24, 1);
  box("tags.magazine", mag, beamZ - 30, 30, { tone: "mid" }, {
    layer: "front",
    bevel: 0.5,
    inner: L([beamZ - 22, beamZ - 14, beamZ - 6].map((z) => k.sideSeam(mag, z, P, 3)).join(""), { tone: "faint" }),
    extra: `<g transform="${k.sideMatrix([0, 24], 0, P, "left")}"><path class="iso-line" data-tone="lo" d="M${x + 9} ${-(beamZ - 27)}H${x + 17}V${-(beamZ - 8)}H${x + 9}Z"/></g>`,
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
bench();
conveyor();
hood();
arch();

// Settle the static order, then lay it out: everything behind the trays, the tray slots, then what
// covers them. Keys are rewritten to the drawn order so the audit checks what is on screen.
A.settle(R, P);
R.items.sort((a, b) => a.key - b.key);
const back = R.items.filter((i) => i.layer !== "front");
const front = R.items.filter((i) => i.layer === "front");
R.items.splice(0, R.items.length, ...back, ...front);
R.items.forEach((item, index) => (item.key = index));

const ITEM = (item) => `<g class="it" data-name="${item.name}">${item.svg}</g>`;
const BELT_CLIP = `<clipPath id="wl-belt-clip"><path d="${k.pathOf(k.roundedPlan(plan(W.BELT.x0, W.BELT.x1, W.BELT.y0, W.BELT.y1, 0), 1).map(([x, y]) => at([x, y, BT])), true)}"/></clipPath>`;
// Belt seams: one every SEAM units along the top run, drawn twice over so a shift of one period loops.
const SEAM = 62;
const seams = [];
for (let x = W.BELT.x0 + SEAM / 2; x < W.BELT.x1; x += SEAM) seams.push(k.segment([x, W.BELT.y0, BT], [x, W.BELT.y1, BT], P));
const seamLayer = `${BELT_CLIP}<g clip-path="url(#wl-belt-clip)"><g data-part="seams">${L(seams.join(""), { tone: "faint" })}</g></g>`;
const beltIndex = back.findIndex((i) => i.name === "belt.top");

function layers(trays = "") {
  const out = [`<path class="iso-halo" d="${k.haloOf(W.BENCH, -W.BENCH_H - W.FOOT_H, W.BENCH_H, P)}"/>`];
  back.forEach((item, index) => {
    out.push(ITEM(item));
    if (index === beltIndex) out.push(seamLayer);
  });
  out.push(`<g data-slot="belt">${trays}</g>`);
  front.forEach((item) => out.push(ITEM(item)));
  return out.join("");
}

const LABEL =
  "A machine on a bench that does WogNext's job: a conveyor carries six trays of paperwork, one for each of a finance team's weekly tasks, " +
  "each stack as tall as the hours it takes. An arch scans each tray and a gauge reads its hours; a rack sorts them by hours saved; " +
  "a press fits each with the tool that suits it and the stack presses down; a counter adds up the hours saved.";

const svgOf = (trays) => k.figureSvg({ width: W.WIDTH, height: W.HEIGHT, className: "wl-svg", label: LABEL, body: [layers(trays)] });

const art = `// Generated by figure/workline/build.mjs. Do not edit by hand.
export const WORKLINE_SVG = ${JSON.stringify(svgOf(""))};
export const ARCH = ${JSON.stringify(ARCH)} as const;
export const GAUGE = ${JSON.stringify(GAUGE)} as const;
export const SEAM = ${SEAM};
`;
writeFileSync(join(SITE, "src", "figures", "workline-art.ts"), art);
console.log(`wrote src/figures/workline-art.ts (${R.items.length} items, ${(art.length / 1024).toFixed(0)} KB)`);

// A still at time t for the checks: the trays drawn in their slot, sorted far to near.
if (process.argv.includes("--page")) {
  const t = Number(arg("--at", "6.2"));
  const poses = M.TRAYS.map((tray) => ({ tray, pose: M.trayAt(tray, t) })).filter(({ pose }) => pose.gone < 0.99);
  poses.sort((a, b) => W.depth([a.pose.u, a.pose.v, a.pose.z]) - W.depth([b.pose.u, b.pose.v, b.pose.z]));
  const trays = poses
    .map(({ tray, pose }) => {
      const [dx, dy] = W.shift([pose.u, pose.v, pose.z]);
      const look = { height: pose.height, tag: pose.tag, seated: pose.seated, cartridge: t >= tray.at.press + 0.5 ? 1 : 0 };
      return `<g transform="translate(${W.f2(dx)} ${W.f2(dy)})" opacity="${W.f2(1 - pose.gone)}">${W.traySvg(tray.task, look)}</g>`;
    })
    .join("");
  const css = ["src/styles/tokens.css", "src/figures/workline.css"].map((f) => readFileSync(join(SITE, f), "utf8")).join("\n");
  const station = M.STATIONS[Number(arg("--step", "0"))];
  const tray = M.trayAtStation(station, t);
  const body = `<style>${css} body{background:var(--paper)} .iso-plate{background:var(--plate);box-shadow:0 0 0 1px var(--rule)}</style>` +
    k.plateHtml({ fig: "Fig. 5", title: "The work line", hint: "Pick a step, or let it run", readout: M.READOUT[station](tray.task), body: `<div class="iso-stage wl" data-lit="${station}">${svgOf(trays)}</div>` });
  writeFileSync(join(HERE, "workline-light.html"), k.pageHtml({ title: "The work line", theme: "light", body, width: 1320 }));
  console.log(`wrote figure/workline/workline-light.html at t = ${t}`);
}

A.auditOrExit(R, P, {});
