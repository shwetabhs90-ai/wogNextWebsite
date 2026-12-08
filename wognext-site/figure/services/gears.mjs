// FIG. 4, the gear train (Transformation: "From the first pilot team to the whole company"). Five
// spur gears on arbors over a bench plate, from a small pilot gear on its motor to the largest. The
// page starts the pilot, and each larger gear drops down its arbor into mesh in turn, with a jolt,
// until the whole train turns (services-live.ts). The pilot's hub is the one lit part.
import * as SG from "../../src/figures/services-geometry.ts";
import { k, G, A, kitFor, emit } from "./common.mjs";
import { tubePieces, tubeSvg } from "../kit/tube.mjs";

const { GEAR, GEARS, PHASE, ARBOR } = SG;
const DEG = Math.PI / 180;

/** Each gear's angle and lift: at rest every gear is down and in mesh. */
export function build({ pilot = 0, lifts = [0, 0, 0, 0, 0] } = {}) {
  const P = SG.PROJ.gears;
  const T = kitFor(P);
  const { at, S, L, D, plan, put, box, post, turned, rec } = T;
  const zFrame = (x, y, z) => G.frameOf([x, y, z], [0, 0, 1], [1, 0, 0], [0, 1, 0]);

  // ---------- The bench plate ----------
  const PL = GEAR.plate;
  T.bench(PL, GEAR.plateH, GEAR.footH, { ruler: plan(PL.x + 14, PL.x + 86, PL.y + PL.d - 11, PL.y + PL.d - 4, 1), label: plan(PL.x + PL.w - 62, PL.x + PL.w - 14, PL.y + PL.d - 15, PL.y + PL.d - 4, 1) });

  // ---------- The pilot's motor: a can on a flange, its shaft up into the pilot gear ----------
  const [mx, my] = GEARS[0].c;
  const flange = plan(mx - 10.8, mx + 10.8, my - 10.8, my + 10.8, 2);
  const flangeScrews = k.corners(flange, 2.4);
  box("motor.flange", flange, 0, 1.6, {}, { bevel: 0.3, extra: L(flangeScrews.map(([x, y]) => k.ring(x, y, 1.2, 1.6, P, 12)).join(""), { tone: "lo" }) + D(flangeScrews.map(([x, y]) => at([x, y, 1.6])), { size: 0.45 }) });
  const Fm = zFrame(mx, my, 0);
  turned("motor.can", Fm, [[1.6, 9], [11, 9]], {}, { extra: L(G.arcOf(Fm, 8.6, 9, P), { tone: "faint" }) });
  turned("motor.cap", Fm, [[11, 9.6], [13, 9.6]], {}, { extra: L(k.ring(mx, my, 6.4, 13, P, 32), { tone: "faint" }) + D([at([mx - 6.4 * 0.7, my - 6.4 * 0.7, 13]), at([mx + 6.4 * 0.7, my - 6.4 * 0.7, 13])], { size: 0.45 }) });
  turned("motor.collar", Fm, [[13, 3.6], [GEAR.z, 3.6]], {});
  // Two terminal tabs on the can's side, and the leads from them to a terminal block on the plate.
  // The controller the leads run to: a cast box with a start switch, a speed knob and its scale.
  const [knx, kny] = [mx + 11, my + 46];
  const ticks = k.radialTicks(knx, kny, 7.2, 11, 5, 12, [1.2, 2.2], P, Math.PI * 0.75, Math.PI * 1.5);
  const ctl = plan(mx - 16, mx + 22, my + 32, my + 60, 3);
  const CZ = 12;
  const panel = plan(ctl.x + 3, ctl.x + ctl.w - 3, ctl.y + 3, ctl.y + ctl.d - 3, 2);
  const ctlScrews = k.corners(ctl, 3.4);
  box("ctl.box", ctl, 0, CZ, {}, {
    steps: 4,
    bevel: 0.8,
    inner: L(k.sideSeam(ctl, 3, P, 4), { tone: "faint" }),
    extra:
      L(k.planOutline(panel, CZ, P, 3), { tone: "faint" }) +
      L(ctlScrews.map(([x, y]) => k.ring(x, y, 1.1, CZ, P, 12)).join(""), { tone: "lo" }) +
      D(ctlScrews.map(([x, y]) => at([x, y, CZ])), { size: 0.4 }) +
      L(ticks.minor, { tone: "lo", free: true }) +
      L(ticks.major, { tone: "mid", free: true }),
  });
  // The speed knob, its pointer line on top.
  // The start switch: a hex bush, a nut and a lever thrown toward the motor (on).
  const [swx, swy] = [mx - 5, my + 46];
  post("ctl.switch.nut", swx, swy, 3.6, CZ, 1.4, {}, { steps: 6 });
  post("ctl.switch.bush", swx, swy, 2.2, CZ + 1.4, 2.4, {});
  // The lever pivots on a ball in the bush and ends in a ball knob.
  const pivot = [swx, swy, CZ + 3.8 + 1.3];
  const knob = [swx + 1.2, swy - 5.6, CZ + 10.4];
  const dir = G.unit3(G.sub3(knob, pivot));
  // Each end sits where its rim meets the ball.
  const lever = [G.add3(pivot, G.mul3(dir, Math.sqrt(1.3 ** 2 - 0.7 ** 2))), G.add3(knob, G.mul3(dir, -Math.sqrt(1.5 ** 2 - 0.7 ** 2)))];
  const leverTube = T.R.route("ctl.switch.lever", lever, 0.7, {});
  put("ctl.switch.pivot", pivot, S(G.sphereOf(pivot, 1.3, P), { tone: "mid" }), [rec(A.ball(pivot, 1.3, { name: "ctl.switch.pivot" }))]);
  put("ctl.switch.lever", knob, tubePieces(lever, 0.7, P, { maxLength: 400 }).map((piece) => tubeSvg(piece, { tone: "mid" })).join("") + S(G.sphereOf(knob, 1.5, P), { tone: "mid" }), [...leverTube, rec(A.ball(knob, 1.5, { name: "ctl.switch.ball" }))]);
  post("ctl.knob", knx, kny, 4.6, CZ, 4, {}, { extra: L(k.knurl(knx, kny, 4.6, CZ + 0.4, CZ + 3.6, 26, P), { tone: "lo" }) + L(k.lineOnTop([knx, kny], [knx + 3.4 * Math.cos(0.6), kny - 3.4 * Math.sin(0.6)], CZ + 4, P), { tone: "mid" }) });
  // A status window on its front face.
  const win = plan(mx + 6, mx + 16, ctl.y + ctl.d, ctl.y + ctl.d + 0.6, 0.4);
  box("ctl.window", win, 4, 4, { tone: "lo" }, { bevel: 0, steps: 2 });

  for (const [i, a] of [62, 98].entries()) {
    const c = Math.cos(a * DEG);
    const s = Math.sin(a * DEG);
    // A terminal boss out of the can's side, and a lead straight out of it, down to the plate and
    // along it to the block.
    const Ft = G.frameOf([mx + 9 * c, my + 9 * s, 6], [c, s, 0], [-s, c, 0], [0, 0, 1]);
    turned(`motor.tab${i}`, Ft, [[-0.2, 1.7], [2.2, 1.7]], { tone: "lo" });
    const bx = mx + (i ? -4.5 : 4.5);
    const out = (r, z) => [mx + r * c, my + r * s, z];
    const route = G.fillet([out(11.2, 6), out(15, 6), out(19, 3), [bx, my + 26, 3], [bx, my + 32, 3]], 3, 7, { P, tube: 0.9 });
    const tubes = T.R.route(`motor.lead${i}`, route, 0.9, {});
    const svg = tubePieces(route, 0.9, P, { maxLength: 400 }).map((piece) => tubeSvg(piece, { tone: "mid" })).join("");
    put(`motor.lead${i}`, route[Math.floor(route.length / 2)], svg, tubes, {});
  }

  // ---------- Pedestals, gears, hubs, arbors and nuts ----------
  GEARS.forEach((gear, i) => {
    const [cx, cy] = gear.c;
    if (i > 0) {
      const Fp = zFrame(cx, cy, 0);
      const screws = [0, 120, 240].map((a) => [cx + 6.8 * Math.cos((a + 30) * DEG), cy + 6.8 * Math.sin((a + 30) * DEG)]);
      turned(`ped${i}.foot`, Fp, [[0, 8.6], [1.6, 8.6]], {}, { extra: D(screws.map(([x, y]) => at([x, y, 1.6])), { size: 0.45 }) });
      turned(`ped${i}.shaft`, Fp, [[1.6, 4.4], [GEAR.z - 6, 4.4]], {});
      turned(`ped${i}.head`, Fp, [[GEAR.z - 6, ARBOR.head], [GEAR.z, ARBOR.head]], {}, { extra: L(G.arcOf(Fp, GEAR.z - 3, ARBOR.head, P), { tone: "faint" }) });
    }
    const lift = lifts[i];
    const angle = PHASE[i].a + PHASE[i].b * pilot;
    const ring = SG.gearRing(i, angle);
    const body = rec(A.extruded(ring, GEAR.z + lift, GEAR.h, { name: `gear${i}` }));
    const shapes = [body];
    if (lift > 0.05) shapes.push(rec(A.cylinder(cx, cy, ARBOR.r, GEAR.z, lift, { name: `gear${i}.lowpost` })));
    put(`gear${i}`, [cx, cy, GEAR.z + lift + GEAR.h / 2], SG.lowPostSvg(P, i, lift) + SG.gearSvg(P, i, angle, lift), shapes, { part: `gear${i}` });
    const hz = GEAR.z + GEAR.h + lift;
    const hubShapes = [rec(A.cylinder(cx, cy, gear.hub, hz, ARBOR.hubH, { name: `hub${i}` }))];
    if (ARBOR.nut - hz - ARBOR.hubH > 0.05) hubShapes.push(rec(A.cylinder(cx, cy, ARBOR.r, hz + ARBOR.hubH, ARBOR.nut - hz - ARBOR.hubH, { name: `arbor${i}` })));
    put(`hub${i}`, [cx, cy, hz + 2], SG.hubSvg(P, i, lift), hubShapes, { part: `hub${i}` });
    post(`nut${i}`, cx, cy, 3.2, ARBOR.nut, ARBOR.nutH, {}, { steps: 6 });
    post(`cap${i}`, cx, cy, ARBOR.r, ARBOR.nut + ARBOR.nutH, ARBOR.top - ARBOR.nut - ARBOR.nutH, {}, { steps: 16, extra: D([at([cx, cy, ARBOR.top])], { size: 0.5, tone: "mid" }) });
  });

  return emit(T, {
    className: "sv-svg",
    // Meshing teeth interleave: along the line of centres each gear's teeth stand in front of the
    // other's, a few px² that no single order can draw. The rest of every pair is in order.
    audit: { allow: GEARS.slice(1).map((_, i) => [`gear${i}`, `gear${i + 1}`]) },
    label:
      "A gear train on a bench plate: a small pilot gear on its motor, then four gears, each larger than the last, on arbors standing on the plate. Each drops into mesh in turn until the whole train turns.",
  });
}

