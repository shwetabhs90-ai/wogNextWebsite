// FIG. 2, the typewriter (Training: "Live, hands-on sessions people use the same day"). A desk
// typewriter with an AI module clipped to its right side, its cable into the carriage rail's end
// socket, and a sheet in the platen. The page strikes the keys and steps the carriage as a line types
// itself; when the module's lens lights, the typing doubles in speed and lines complete themselves
// (services-live.ts). The lens is the one lit part.
import * as SG from "../../src/figures/services-geometry.ts";
import { k, G, A, kitFor, emit } from "./common.mjs";
import { tubePieces, tubeSvg } from "../kit/tube.mjs";

const { TW } = SG;

/** `carriage`: where the carriage stands; `line`/`letter`: what has been typed; `pressed`: keys held down. */
export function build({ letter = TW.rest, line = 2, carriage = SG.carriageAt(TW.rest), pressed = [] } = {}) {
  const P = SG.PROJ.typewriter;
  const T = kitFor(P);
  const { at, S, L, D, plan, put, box, post, turned, prism, rec } = T;
  const c = carriage;
  const alongX = (x, y, z) => G.frameOf([x, y, z], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const alongY = (x, y, z) => G.frameOf([x, y, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  const tube = (name, pts, r, opts = {}) => {
    const tubes = T.R.route(name, pts, r, opts);
    return { svg: tubePieces(pts, r, P, { maxLength: 400 }).map((piece) => tubeSvg(piece, { tone: "mid" })).join(""), tubes };
  };

  // ---------- The bench plate ----------
  const PL = TW.plate;
  T.bench(PL, TW.plateH, TW.footH, { ruler: plan(-92, -8, PL.y + PL.d - 9.5, PL.y + PL.d - 3, 1), label: plan(40, 92, PL.y + PL.d - 10, PL.y + PL.d - 2.6, 1) });

  // ---------- The body: rubber feet, the lower body, the upper housing and its rails ----------
  for (const [x, y] of [[-78, -46], [78, -46], [-78, 50], [78, 50]]) post(`foot${x}.${y}`, x, y, 5, 0, 3, { tone: "lo" }, { steps: 20 });
  const B = TW.body;
  box("body", B, 3, TW.deck - 3, {}, { steps: 6, bevel: 1.2, inner: L(k.sideSeam(B, 8, P, 6), { tone: "faint" }) });
  const H = TW.housing;
  // The typebar basket: a half-round well on the housing's top, the bars fanned toward the print point.
  const bx = 0;
  const by = -5.5;
  const wellPts = [];
  for (let a = 180; a <= 360; a += 10) wellPts.push([bx + 13 * Math.cos((a * Math.PI) / 180), by + 13 * Math.sin((a * Math.PI) / 180)]);
  const well = k.pathOf(wellPts.map(([x, y]) => at([x, y, TW.top])), true);
  // The bars hang from a half-round segment, their ends on it.
  const segment = [];
  for (let a = 180; a <= 360; a += 10) segment.push(at([bx + 4.6 * Math.cos((a * Math.PI) / 180), by + 4.6 * Math.sin((a * Math.PI) / 180), TW.top]));
  const bars = [k.pathOf(segment)];
  for (let a = 196; a <= 344; a += 8) {
    const r = (a * Math.PI) / 180;
    bars.push(k.pathOf([at([bx + 13 * Math.cos(r), by + 13 * Math.sin(r), TW.top]), at([bx + 4.6 * Math.cos(r), by + 4.6 * Math.sin(r), TW.top])]));
  }
  box("housing", H, TW.deck, TW.top - TW.deck, {}, {
    steps: 6,
    bevel: 1,
    inner: L(k.sideSeam(H, TW.deck + 4, P, 6), { tone: "faint" }),
    extra: `<path class="iso-shade" data-shade="0" d="${well}"/>` + L(bars.join(""), { tone: "faint" }) + L(well, { tone: "lo" }),
  });
  for (const [name, y0, y1] of [["rail.back", -50, -47], ["rail.front", -25, -22]]) {
    box(name, plan(H.x + 2, H.x + H.w - 2, y0, y1, 0.6), TW.top, TW.carriage.z0 - TW.top, { tone: "mid" }, { steps: 2, bevel: 0.2 });
  }

  // ---------- The keyboard: four stepped rows, each key a stem in a slot and a round top ----------
  // The one key, at the world origin on a step's top: its stem down into the slot, its cap on top.
  // Placed copies don't take the page's class rules, so the one key carries its tones inline, from
  // the same theme variables.
  const KEY0 = [0, 0, 0];
  const keyDefs =
    `<g id="sv-key-stem">${S(k.cylinder(0, 0, TW.key.stem, -TW.key.travel, TW.key.gap + TW.key.travel, P, 10), { tone: "mid" })}</g>` +
    `<g id="sv-key-cap">${S(k.cylinder(0, 0, TW.key.r, TW.key.gap, TW.key.h, P, 20), { tone: "hi" })}${L(k.ring(0, 0, TW.key.r - 1, TW.key.gap + TW.key.h, P, 16), { tone: "faint" })}</g>`;
  const keyDefsInline = inlineTones(keyDefs);
  TW.rows.forEach((row, r) => {
    const x0 = -64 + (r % 2 ? 3 : 0) - (row.n === 9 ? 6.5 : 0);
    const x1 = -x0 + 2 * (r % 2 ? 3 : 0);
    // The step is cast in one piece; it is drawn as its back (where the stems go in) and its front.
    const back = plan(x0, x1, row.y - 5.5, row.y + 1.3, 0.6);
    const front = plan(x0, x1, row.y + 1.3, row.y + 5.5, 0.6);
    const slots = [];
    for (let j = 0; j < row.n; j++) {
      const [kx, ky] = SG.keyAt(r, j);
      slots.push(k.pathOf(k.roundedPlan(plan(kx - 1.8, kx + 1.8, ky - 3.4, ky + 1.3, 1), 3).map(([x, y]) => at([x, y, row.z])), true));
    }
    box(`row${r}.back`, back, TW.deck, row.z - TW.deck, {}, { steps: 2, bevel: 0.3, extra: `<path class="iso-shade" data-shade="0" d="${slots.join("")}"/>` });
    box(`row${r}.front`, front, TW.deck, row.z - TW.deck, {}, { steps: 2, bevel: 0.3 });
    for (let j = 0; j < row.n; j++) {
      const [kx, ky] = SG.keyAt(r, j);
      const down = pressed.includes(`${r}.${j}`) ? TW.key.travel : 0;
      const top = row.z + TW.key.gap - down;
      // Every key is the same stem and cap, drawn once and placed (see `defs` below).
      const [dx, dy] = k.axisVector(P, [kx - KEY0[0], ky - KEY0[1], row.z - down - KEY0[2]]);
      const place = (id) => `<use href="#${id}" transform="translate(${dx.toFixed(2)} ${dy.toFixed(2)})"/>`;
      const stemShape = rec(A.cylinder(kx, ky, TW.key.stem, row.z, top - row.z, { name: `key${r}.${j}.stem` }));
      put(`key${r}.${j}.stem`, [kx, ky, row.z + 2], place("sv-key-stem"), [stemShape], { part: `key${r}.${j}` });
      const capShape = rec(A.cylinder(kx, ky, TW.key.r, top, TW.key.h, { name: `key${r}.${j}.cap` }));
      put(`key${r}.${j}.cap`, [kx, ky, top + 1], place("sv-key-cap"), [capShape], { part: `key${r}.${j}` });
    }
  });
  // The space bar on two arms from the deck.
  for (const x of [-22, 22]) post(`space.arm${x}`, x, 56.5, 1, TW.deck, 3, {}, { steps: 12 });
  box("space.bar", plan(-34, 34, 54.5, 58.5, 2), TW.deck + 3, 2.4, { tone: "hi" }, { steps: 4, bevel: 0.4 });

  // ---------- The type guide: a post at the housing's front edge, two arms, and the card holder ----------
  box("guide.post", plan(-6, 6, -6, -4, 0.4), TW.top, 20, {}, { bevel: 0.2 });
  for (const x of [-6, 4.6]) box(`guide.arm${x}`, plan(x, x + 1.4, -24, -6, 0.2), 58, 2, {}, { bevel: 0.1, steps: 2 });
  const notch = k.pathOf(k.roundedPlan(plan(-1.6, 1.6, 53.2, 56.8, 0.6), 3).map(([x, z]) => at([x, -24.8, z])), true);
  box("guide.holder", plan(-7, 7, -24.8, -24, 0.2), 49, 11, { tone: "hi" }, { bevel: 0.1, steps: 2, extra: `<path class="iso-shade" data-shade="0" d="${notch}"/>` + L(notch, { tone: "lo" }) });

  // ---------- The ribbon spools and the ribbon to the guide ----------
  for (const side of [-1, 1]) {
    const sx = side * 54;
    const sy = -12;
    post(`spool${side}.flange`, sx, sy, 7, TW.top, 1, {}, { steps: 32 });
    post(`spool${side}.ribbon`, sx, sy, 5.6, TW.top + 1, 3.8, { tone: "lo" }, { steps: 32, extra: L(k.ring(sx, sy, 3.2, TW.top + 4.8, P, 20), { tone: "faint" }) });
    post(`spool${side}.cap`, sx, sy, 7, TW.top + 4.8, 1, {}, { steps: 32, extra: L(k.ring(sx, sy, 2.4, TW.top + 5.8, P, 16), { tone: "lo" }) });
    post(`spool${side}.nut`, sx, sy, 1.8, TW.top + 5.8, 1.4, {}, { steps: 6, extra: D([at([sx, sy, TW.top + 7.2])], { size: 0.45 }) });
    // The ribbon runs low along the housing from the spool to its guide post beside the basket.
    const gx = side * 16;
    post(`ribbon${side}.post`, gx, sy, 1.4, TW.top, 6, {}, { steps: 14 });
    post(`ribbon${side}.postcap`, gx, sy, 2, TW.top + 6, 1, {}, { steps: 16 });
    const start = [sx - side * 5.6, sy, TW.top + 2.9];
    const end = [gx + side * 1.4, sy, TW.top + 2.9];
    const ribbon = tube(`ribbon${side}`, [start, end], 0.35);
    put(`ribbon${side}`, G.mul3(G.add3(start, end), 0.5), ribbon.svg, ribbon.tubes);
  }

  // ---------- The carriage: plate, end plates, platen, knobs, table, sheet, bail and return lever ----------
  const CR = TW.carriage;
  const part = "carriage";
  const ticks = k.sideTicks(c - 60, c + 60, TW.pitch * 2, 5, CR.y1, CR.z1, [1, 2], P, "x");
  box("carriage.plate", plan(c - CR.half, c + CR.half, CR.y0, CR.y1, 2), CR.z0, CR.z1 - CR.z0, {}, { bevel: 0.4, part, extra: L(ticks.minor, { tone: "lo" }) + L(ticks.major, { tone: "mid" }) });
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? c - CR.half : c + CR.half - 3;
    box(`carriage.end${side}`, plan(x0, x0 + 3, -50, -24, 0.6), CR.z1, 22, {}, { bevel: 0.3, part, extra: D([at([side < 0 ? x0 : x0 + 3, -30, 52])], { size: 0.5, tone: "mid" }) });
  }
  const PN = TW.platen;
  const Fpl = alongX(c - PN.half, PN.y, PN.z);
  turned("platen", Fpl, [[0, PN.r], [2 * PN.half, PN.r]], { tone: "lo" }, { part, extra: L(G.arcOf(Fpl, 3, PN.r, P) + G.arcOf(Fpl, 2 * PN.half - 3, PN.r, P), { tone: "faint" }) });
  for (const side of [-1, 1]) {
    const Fa = alongX(c, PN.y, PN.z);
    const s0 = side * (PN.half);
    const s1 = side * (CR.half - 3);
    // The left run is split round the line-space ratchet, which sits on it.
    if (side < 0) {
      turned("platen.axle-1.in", Fa, [[s1, 1.6], [-PN.half - 3.4, 1.6]], {}, { part });
      turned("platen.axle-1.mid", Fa, [[-PN.half - 1.4, 1.6], [s0, 1.6]], {}, { part });
    } else turned(`platen.axle${side}.in`, Fa, [[s0, 1.6], [s1, 1.6]], {}, { part });
    turned(`platen.axle${side}.out`, Fa, side < 0 ? [[-CR.half - 2, 1.6], [-CR.half, 1.6]] : [[CR.half, 1.6], [CR.half + 2, 1.6]], {}, { part });
    const k0 = side * (CR.half + 2);
    const k1 = side * (CR.half + 10);
    turned(`platen.knob${side}`, Fa, side < 0 ? [[k1, 7], [k0, 7]] : [[k0, 7], [k1, 7]], {}, { part, extra: L(G.ribsOf(Fa, Math.min(k0, k1), Math.max(k0, k1), 7, 28, P, { seams: true }), { tone: "lo" }) });
  }
  // The line-space ratchet on the axle inside the left end plate.
  const Fr = alongX(c, PN.y, PN.z);
  turned("platen.ratchet", Fr, [[-PN.half - 3.4, 7.4], [-PN.half - 1.4, 7.4]], {}, { part, extra: L(G.ribsOf(Fr, -PN.half - 3.2, -PN.half - 1.6, 7.4, 24, P), { tone: "lo" }) });
  // The paper table and the sheet on it.
  const Fx = G.frameOf([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const tbl = [[-46, 44.5], [-48, 44.5], [-66, 96], [-64, 96]];
  prism("table", Fx, tbl, c - 50, c + 50, {}, { part });
  const SH = TW.sheet;
  const sheetPoly = [[SG.tableY(SH.z0), SH.z0], [SG.tableY(SH.z0) + 0.6, SH.z0], [SG.tableY(SH.z1) + 0.6, SH.z1], [SG.tableY(SH.z1), SH.z1]];
  const text = [];
  for (let back = 0; back <= line; back++) {
    const i = line - back;
    const w = SG.LINE_W + back * TW.line;
    text.push(`<path class="sv-type" data-line="${back}" d="${SG.lineD(SG.lineOf(i), i === line ? letter : 99, w)}"/>`);
  }
  for (let back = line + 1; back < 8; back++) text.push(`<path class="sv-type" data-line="${back}" d=""/>`);
  // The typed lines sit in the sheet's plane; they are clipped to the sheet so a line fed up past
  // its top edge goes out of sight.
  const sheetClip = `<clipPath id="sv-sheet"><path transform="${SG.sheetMatrix(P, c)}" d="M0 0H${2 * SH.half}V${-((SH.z1 - SH.z0) / Math.cos(SG.SHEET_TILT))}H0Z"/></clipPath>`;
  prism("sheet", Fx, sheetPoly, c - SH.half, c + SH.half, { tone: "hi" }, {
    part,
    extra: `${sheetClip}<g clip-path="url(#sv-sheet)"><g data-part="type" transform="${SG.sheetMatrix(P, c)}">${text.join("")}</g></g>`,
  });
  // The paper bail: a rod between the end plates with two rubber rollers on it.
  const Fb = alongX(c, -26, 64);
  const rollers = [[-25, -19], [19, 25]];
  const rodRuns = [[-CR.half + 3, -25], [-19, 19], [25, CR.half - 3]];
  rodRuns.forEach(([s0, s1], i) => turned(`bail.rod${i}`, Fb, [[s0, 0.8], [s1, 0.8]], {}, { part }));
  rollers.forEach(([s0, s1], i) => turned(`bail.roller${i}`, Fb, [[s0, 2], [s1, 2]], { tone: "lo" }, { part }));
  // The carriage return lever, out of the left end plate and up over the knob.
  const lx = c - CR.half;
  const leverPts = G.fillet([[lx, -47, 63], [lx - 5, -47, 63], [lx - 6.5, -40, 71], [lx - 9, -13.6, 75]], 3, 7, { P, tube: 1.1 });
  const lever = tube("carriage.lever", leverPts, 1.1);
    const end = leverPts[leverPts.length - 1];
  const dir = G.unit3(G.sub3(end, leverPts[leverPts.length - 2]));
  const knobAt = G.add3(end, G.mul3(dir, Math.sqrt(2.4 ** 2 - 1.1 ** 2)));
  put("carriage.lever", end, lever.svg + S(G.sphereOf(knobAt, 2.4, P), { tone: "hi" }), [...lever.tubes, rec(A.ball(knobAt, 2.4, { name: "carriage.lever.knob" }))], { part });

  // ---------- The AI module, clipped to the right side, and its cable to the rail's end socket ----------
  const MX0 = 91;
  const MX1 = 109;
  const mod = plan(MX0, MX1, 4, 26, 2.4);
  const vents = [];
  for (let j = 0; j < 4; j++) {
    const z = 8 + j * 3;
    vents.push(k.pathOf(k.roundedPlan(plan(9, 21, z, z + 1.2, 0.6), 3).map(([y, zz]) => at([MX1, y, zz])), true));
  }
  box("module", mod, 4, TW.deck - 4, {}, { steps: 4, bevel: 0.8, inner: L(vents.join(""), { tone: "lo" }) });
  for (const y of [7, 19]) {
    box(`module.strap${y}`, plan(80, 96, y, y + 4, 0.6), TW.deck, 1, { tone: "lo" }, { steps: 2, bevel: 0.2, extra: D([at([83, y + 2, TW.deck + 1]), at([93.5, y + 2, TW.deck + 1])], { size: 0.45 }) });
  }
  const lbl = plan(97, 106, 13, 23, 0.6);
  const rules = [0.3, 0.5, 0.7].map((f, i) => k.lineOnTop([lbl.x + 1.6, lbl.y + lbl.d * f], [lbl.x + lbl.w - 1.6 - i * 2, lbl.y + lbl.d * f], TW.deck + 0.5, P)).join("");
  box("module.label", lbl, TW.deck, 0.5, { tone: "lo", crease: "none" }, { bevel: 0, extra: L(rules, { tone: "lo", free: true }) });
  const Fl = alongY(100, 26, 13);
  turned("module.bezel", Fl, [[0, 4.8], [0.8, 4.8]], {}, { extra: L(G.circleOf(Fl, 0.8, 4.0, P), { tone: "faint" }) });
  turned("module.lens", Fl, [[0.8, 3.4], [2.2, 3.4]], {}, { part: "lens" });
  // Mark the lens as the lit part (the page switches it on with the module).
  post("module.socket", 103, 7.5, 2.2, TW.deck, 3, {}, { steps: 16 });
  const Fs = alongX(86, -30, 33);
  turned("rail.socket", Fs, [[0, 3], [2.6, 3]], {}, { extra: D([at([86, -27.6, 35.4])], { size: 0.4 }) });
  turned("rail.plug", Fs, [[2.6, 2.1], [5.4, 2.1]], {}, {});
  const cablePts = G.fillet([[103, 7.5, TW.deck + 3], [103, 7.5, 29], [102, -12, 33], [102, -30, 33], [91.4, -30, 33]], 6, 9, { P, tube: 1.3 });
  const cable = tube("module.cable", cablePts, 1.3);
  put("module.cable", cablePts[Math.floor(cablePts.length / 2)], cable.svg, cable.tubes);

  const out = emit(T, {
    className: "sv-svg",
    defs: keyDefsInline,
    label:
      "A desk typewriter with a small AI module clipped to its right side, a cable from the module into the carriage rail, and a sheet in the platen. Three lines are typed; the module’s lens is lit.",
  });
  // The lens is the lit part: a class on its solid, so the page can switch it.
  out.svg = out.svg.replace('<g data-part="lens"><g class="iso-solid"', '<g data-part="lens"><g class="iso-solid sv-lit-part"');
  return out;
}

/** The kit's classes written out as inline styles from the theme's variables (for <use> copies). */
const TONE = { hi: "--hairline-hi", mid: "--hairline-edge", lo: "--hairline-mid", faint: "--hairline-lo" };
function inlineTones(svg) {
  return svg.replace(/<path class="([^"]+)"((?: data-[a-z]+="[^"]*")*) d=/g, (all, cls, data) => {
    const shade = /data-shade="(\d)"/.exec(data)?.[1];
    const tone = /data-tone="([a-z]+)"/.exec(data)?.[1];
    let style = "";
    if (cls.includes("iso-line")) style = `fill:none;stroke:var(${TONE[tone] ?? TONE.lo});stroke-width:calc(var(--hairline-stroke) * 1px);stroke-linecap:round;stroke-linejoin:round`;
    else if (cls.includes("iso-shade")) style = `fill:var(--figure-shade-${shade});stroke:none`;
    else if (cls.includes("iso-top") || cls.includes("iso-fill")) style = "fill:var(--plate);stroke:none";
    return `<path style="${style}" vector-effect="non-scaling-stroke" d=`;
  });
}
