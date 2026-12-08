// FIG. 3, the balance (Consulting: "Advice on where AI is worth paying for, and where it isn't"). A
// beam balance on a cast pillar: the left pan carries a ream of paper (the hours of work), the right
// a fan of licence cards (the cost). The beam rocks on a knife edge; its pointer reads the tilt on
// an arc scale, and its tip is the one lit part. The page swings the beam from the right stop and
// lets it settle toward the paper (services-live.ts).
import * as SG from "../../src/figures/services-geometry.ts";
import { k, G, A, kitFor, emit } from "./common.mjs";

const { BAL } = SG;
const DEG = Math.PI / 180;

/** The stop pins stand where the beam's underside reaches at the stop tilt. */
export function stopTop(side) {
  const tilt = side > 0 ? BAL.stop : -BAL.stop;
  let low = Infinity;
  for (let x = 0; x <= 88; x += 0.25) {
    const [wx, , wz] = SG.beamPoint([side * x, 2 + (1.2 * x) / 88], tilt);
    if (Math.abs(wx - side * BAL.stopX) < 1.6) low = Math.min(low, wz);
  }
  return low;
}

export function build({ tilt = BAL.rest } = {}) {
  const P = SG.PROJ.balance;
  const T = kitFor(P);
  const { at, S, L, D, plan, put, box, post, turned, prism, rec } = T;
  const zFrame = (x, y, z) => G.frameOf([x, y, z], [0, 0, 1], [1, 0, 0], [0, 1, 0]);

  // ---------- The bench plate ----------
  const PL = BAL.plate;
  T.bench(PL, BAL.plateH, BAL.footH, { ruler: plan(-104, 8, PL.y + PL.d - 15, PL.y + PL.d - 8, 1), label: plan(52, 104, PL.y + PL.d - 21, PL.y + PL.d - 8, 1) });

  // ---------- The cast foot, its levelling screws and spirit level ----------
  const lower = plan(-46, 46, -28, 28, 8);
  box("foot.lower", lower, 0, 7, {}, { steps: 8, bevel: 1, inner: L(k.sideSeam(lower, 2.4, P, 8), { tone: "faint" }) });
  const upper = plan(-30, 30, -20, 20, 6);
  box("foot.upper", upper, 7, 6, {}, { steps: 8, bevel: 0.8 });
  for (const x of [-38, 38]) {
    post(`foot.bolt${x}`, x, -21, 2.6, 7, 1.6, {}, { steps: 6, extra: L(k.lineOnTop([x - 1.6, -21], [x + 1.6, -21], 8.6, P), { tone: "lo" }) });
    post(`foot.level${x}`, x, 21, 3.4, 7, 4.4, {}, { extra: L(k.knurl(x, 21, 3.4, 7.4, 11, 22, P), { tone: "lo" }) + D([at([x, 21, 11.4])], { size: 0.5 }) });
  }
  const holder = plan(-11, 11, 15, 20, 1);
  box("level.holder", holder, 13, 1.6, { tone: "mid" }, { bevel: 0.3 });
  const Fv = G.frameOf([-8, 17.5, 16.6], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  turned("level.vial", Fv, [[1.6, 1.6], [14.4, 1.6]], { tone: "hi" }, { extra: L(G.arcOf(Fv, 6.4, 1.6, P) + G.arcOf(Fv, 9.6, 1.6, P), { tone: "lo" }) + D([at([0, 17.5, 18.2])], { size: 0.6, tone: "mid" }) });
  turned("level.capL", Fv, [[0, 2], [1.6, 2]], {});
  turned("level.capR", Fv, [[14.4, 2], [16, 2]], {});

  // ---------- The pillar, its crosshead with the stop pins, and the bearing ----------
  const Fc = zFrame(0, 0, 13);
  turned("pillar.flange", Fc, [[0, 13], [3, 13]], {}, { extra: L(k.ring(0, 0, 10.6, 16, P, 40), { tone: "faint" }) });
  turned("pillar.fillet", Fc, [[3, 10], [4.2, 8.2, 1], [5.6, 7], [7, 6.5]], {});
  turned("pillar.shaft", Fc, [[7, 6.5], [73, 6.5]], {});
  turned("pillar.collar", Fc, [[73, 8], [81, 8]], {}, { extra: L(G.arcOf(Fc, 77, 8, P), { tone: "faint" }) + D([at([0, 8, 90])], { size: 0.5 }) });
  // The arrest: a knurled knob on the foot's front lifts the beam off its knife edge for loading.
  const Fk = G.frameOf([22, 28, 3.6], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  turned("arrest.stem", Fk, [[0, 1.4], [2, 1.4]], {});
  turned("arrest.knob", Fk, [[2, 3.2], [6, 3.2]], {}, { extra: L(G.ribsOf(Fk, 2.3, 5.7, 3.2, 20, P), { tone: "lo" }) + D([at([22, 34, 3.6])], { size: 0.5 }) });
  const cross = plan(-44, 44, -5, 5, 2);
  box("crosshead", cross, 94, 4, {}, { extra: D([at([-30, 0, 98]), at([30, 0, 98])], { size: 0.5 }) + L(k.ring(-30, 0, 1.6, 98, P, 12) + k.ring(30, 0, 1.6, 98, P, 12), { tone: "lo" }) });
  for (const side of [-1, 1]) {
    const x = side * BAL.stopX;
    const top = stopTop(side);
    post(`stop.pin${side}`, x, 0, 1.4, 98, top - 1.6 - 98, {});
    post(`stop.cap${side}`, x, 0, 2.1, top - 1.6, 1.6, { tone: "lo" });
  }
  box("bearing.pedestal", plan(-6, 6, -6, 6, 1.4), 98, 12, {}, { extra: D([at([-6, 0, 104]), at([6, 0, 104])].slice(1), { size: 0.45 }) });
  box("bearing.agate", plan(-5, 5, -5.5, 5.5, 0.6), 110, 2, { tone: "hi" }, { bevel: 0.2 });

  // ---------- The arc scale, on a bracket from the pillar ----------
  const SC = BAL.scale;
  box("scale.bracket", plan(-4, 4, 6.45, SC.y0, 0.3), 34, 10, {}, { bevel: 0.2 });
  const Fs = G.frameOf([0, SC.y0, BAL.pivot[2]], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  const down = (r, a) => [r * Math.sin(a * DEG), -r * Math.cos(a * DEG)];
  const outline = [];
  for (let a = -SC.span; a <= SC.span + 1e-6; a += 2) outline.push(down(SC.r1, a));
  outline.push(down(SC.r0, SC.span), down(SC.r0, -SC.span));
  const face = (r, a) => at(G.add3([BAL.pivot[0], SC.y1, BAL.pivot[2]], [down(r, a)[0], 0, down(r, a)[1]]));
  const minor = [];
  const major = [];
  for (let a = -14; a <= 14; a += 2) (a % 10 === 0 ? major : minor).push(k.pathOf([face(a === 0 ? 71 : a % 10 === 0 ? 74 : 78, a), face(SC.r1 - 0.6, a)]));
  const band = [];
  for (let a = -SC.span; a <= SC.span + 1e-6; a += 1) band.push(face(76, a));
  prism("scale.plate", Fs, outline, 0, SC.y1 - SC.y0, { tone: "hi" }, {
    extra:
      L(minor.join(""), { tone: "lo" }) +
      L(major.filter((_, i) => i !== 1).join(""), { tone: "mid" }) +
      L(major[1], { tone: "hi" }) +
      L(k.pathOf(band), { tone: "faint" }) +
      D([face(70, -11), face(70, 11)], { size: 0.45 }),
  });

  // ---------- The beam: knife, end pins, body, boss and pointer, redrawn by the page as it turns ----------
  const shapes = SG.beamPieces(tilt).map((piece) =>
    rec(A.prism(G.frameOf([BAL.pivot[0], piece.y0, BAL.pivot[2]], [0, 1, 0], [1, 0, 0], [0, 0, 1]), piece.poly, 0, piece.y1 - piece.y0, { name: piece.name, owner: "beam" })),
  );
  put("beam", [BAL.pivot[0], 4, BAL.pivot[2] + 4], SG.beamSvg(P, tilt), shapes, { part: "beam" });

  // ---------- The two hangers: stirrup, rod, spreader, three wires and a pan, each with its load ----------
  for (const side of [-1, 1]) {
    const name = side < 0 ? "hangL" : "hangR";
    const [px, , pz] = SG.beamPoint([side * BAL.arm, BAL.pinZ], tilt);
    const sx = (x) => px + x;
    // The stirrup: two cheeks hung on the pin's ends, joined by a bridge under the beam.
    box(`${name}.cheek.back`, plan(sx(-3), sx(3), -8, -6.5, 0.4), pz - 13, 15.6, {}, { bevel: 0.2, part: name });
    box(`${name}.cheek.front`, plan(sx(-3), sx(3), 6.5, 8, 0.4), pz - 13, 15.6, {}, { bevel: 0.2, part: name, extra: D([at([px, 8, pz])], { size: 0.6, tone: "mid" }) });
    box(`${name}.bridge`, plan(sx(-3), sx(3), -8, 8, 0.6), pz - 16, 3, {}, { bevel: 0.3, part: name });
    const spreadZ = pz - 24;
    post(`${name}.rod`, px, 0, 1.1, spreadZ + 1.6, pz - 16 - spreadZ - 1.6, {}, { part: name });
    post(`${name}.spreader`, px, 0, 4.5, spreadZ, 1.6, {}, { part: name, extra: D([at([px, 0, spreadZ + 1.6])], { size: 0.5 }) });
    // The pan: a shallow dish, its far inner wall in shade and its floor in light.
    const rimZ = pz - BAL.pan.drop;
    const Fp = zFrame(px, 0, rimZ - 5);
    const pr = BAL.pan.r;
    // Recorded as the dish it is: the floor 1 thick, the wall up to the rim.
    const dishShape = rec(A.body(Fp, [[0, 0], [0, 21], [1.2, 24], [4, 28.6], [5, pr], [5, pr - 1.4], [1, 23], [1, 0]], { name: `${name}.pan` }));
    const clip = `sv-pan-${name}`;
    const rimIn = k.pathOf(k.circleRing(px, 0, pr - 1.4, 36).map(([x, y]) => at([x, y, rimZ])), true);
    const floor = k.pathOf(k.circleRing(px, 0, 23, 32).map(([x, y]) => at([x, y, rimZ - 4])), true);
    const dish =
      S(G.solidOf([[0, 21], [1.2, 24], [4, 28.6], [5, pr]], Fp, P, { steps: T.stepsOf([[0, pr]]) }), { tone: "mid" }) +
      `<clipPath id="${clip}"><path d="${rimIn}"/></clipPath>` +
      `<g clip-path="url(#${clip})"><path class="iso-shade" data-shade="1" d="${rimIn}"/><path class="iso-top" d="${floor}"/>${L(floor, { tone: "faint" })}</g>` +
      L(rimIn, { tone: "lo" });
    put(`${name}.pan`, [px, 0, rimZ - 2], dish, [dishShape], { part: name });
    // The wires, from the spreader's rim to three lugs on the pan's rim.
    for (const [i, a] of [0, 120, 240].entries()) {
      const c = Math.cos(a * DEG);
      const s = Math.sin(a * DEG);
      const from = [px + 4.5 * c, 4.5 * s, spreadZ];
      const to = [px + pr * c, pr * s, rimZ];
      const wire = rec(A.tube([from, to], 0.3, { name: `${name}.wire${i}` }));
      put(`${name}.wire${i}`, G.mul3(G.add3(from, to), 0.5), L(k.pathOf([at(from), at(to)]), { tone: "mid" }) + D([at(to)], { size: 0.6, tone: "mid" }), [wire], { part: name });
    }
    const floorZ = rimZ - 4;
    if (side < 0) {
      // A ream of paper: sheet edges on its sides, a time sheet's rules on top.
      const ream = plan(px - 13, px + 13, -9, 9, 0.6);
      const H = 20;
      const seams = [];
      for (let z = floorZ + 2.5; z < floorZ + H - 1; z += 2.5) seams.push(k.sideSeam(ream, z, P, 2));
      const rules = [0.3, 0.45, 0.6, 0.75].map((f, i) => k.lineOnTop([ream.x + 4, ream.y + ream.d * f], [ream.x + ream.w - 4 - (i % 2) * 7, ream.y + ream.d * f], floorZ + H, P)).join("");
      box(`${name}.ream`, ream, floorZ, H, { tone: "hi" }, { steps: 2, bevel: 0.3, part: name, inner: L(seams.join(""), { tone: "faint" }), extra: L(rules, { tone: "lo", free: true }) });
    } else {
      // A fan of licence cards, each with its chip; the top one with its printed lines.
      const angles = [-20, -9, 1, 11, 21];
      angles.forEach((deg, i) => {
        const a = deg * DEG;
        const cx = px + (i - 2) * 1.6;
        const cy = (i - 2) * -0.8;
        const turn = ([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)];
        const ring = k.roundedPlan(plan(cx - 12, cx + 12, cy - 7.5, cy + 7.5, 1.6), 3).map(turn);
        const z = floorZ + i * 0.9;
        const shape = rec(A.extruded(ring, z, 0.9, { name: `${name}.card${i}` }));
        const chip = k.roundedPlan(plan(cx - 9, cx - 4.4, cy - 3.6, cy + 0.6, 0.6), 2).map(turn);
        let extra = L(k.pathOf(chip.map(([x, y]) => at([x, y, z + 0.9])), true), { tone: "mid" });
        if (i === angles.length - 1) {
          const rule = (y, x1) => k.pathOf([turn([cx - 9, cy + y]), turn([cx + x1, cy + y])].map(([x, yy]) => at([x, yy, z + 0.9])));
          extra += L(rule(3.4, 8) + rule(5.4, 2), { tone: "lo", free: true }) + L(k.pathOf([turn([cx + 2, cy - 3.6]), turn([cx + 9, cy - 3.6])].map(([x, y]) => at([x, y, z + 0.9]))), { tone: "faint", free: true });
        }
        put(`${name}.card${i}`, [cx, cy, z + 0.45], S(k.extrude(ring, z, 0.9, P), { tone: "hi" }) + extra, [shape], { part: name });
      });
    }
  }

  return emit(T, {
    className: "sv-svg",
    label:
      "A beam balance on a cast pillar. The left pan holds a ream of paper, the hours of work; the right pan holds a fan of licence cards, the cost. The beam rests tipped toward the paper, and its pointer reads the tilt on an arc scale.",
    audit: { crowd: [] },
  });
}
