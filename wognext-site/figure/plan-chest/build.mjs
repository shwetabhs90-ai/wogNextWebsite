// FIG. 404, the plan chest: an architect's flat-file cabinet of six wide, shallow drawers on a bench
// plate. Five drawers are labelled for the site's sections and each is a link to it; the sixth, in the
// middle, stands half open and empty, its card reading 404 and its pull the one red part: the sheet
// that isn't filed. Built with the anatomy kit (figure/kit, MIT), on the page's camera.
//
// The page has no script, so the build writes the finished figure into 404.html between its markers:
// the drawing, a layer of links over the drawer fronts, and the numbers the page's CSS moves the
// drawers by (the open drawer's arrival, a section drawer's slide on hover).
//
//   node figure/plan-chest/build.mjs           writes the figure into 404.html
//   node figure/plan-chest/build.mjs --audit   also proves the geometry, at rest and with each drawer out
//
// The parts are painted in a fixed order, bottom to top: the bench, the plinth and the carcass's sides,
// then each drawer with the rail under it, from the lowest up, then the top. A drawer that slides out
// moves forward and down on screen, over the one below it, so it must come after that one; the audit's
// depth check proves the order holds at rest and with every drawer out by its hover travel.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { k, G, A, kitFor, minify } from "../services/common.mjs";
import { CAMERA } from "../../src/figures/camera.ts";
import { springFor, springLinear } from "../../src/motion.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE = join(HERE, "..", "..");

export const WIDTH = 1000;
export const HEIGHT = 700;

// ---------- The world: x along the chest, y toward the viewer (the drawer fronts face +y), z up ----------
const CH = { x0: 0, x1: 300, y0: -100, y1: 0 }; // the carcass: low, wide and shallow
const SIDE = 5; // the side panels' thickness
const PLINTH = 10; // the recessed plinth the carcass stands on
const FLOOR = 4; // the carcass's bottom
const RAIL = 1.6; // the rails between drawers
const DH = 22; // a drawer front's height
const FRONT = 3; // a drawer front's thickness
const N = 6;
const Z0 = PLINTH + FLOOR; // the lowest rail's foot
const zOf = (j) => Z0 + RAIL + j * (DH + RAIL); // drawer j's foot, counted from the bottom
const TOP = Z0 + N * (DH + RAIL) + RAIL; // the top's underside
const LID = 6;
/**
 * The drawers, top to bottom: each section's link, in the page's order, and at the bottom the missing
 * sheet. An open drawer stands forward and lower on screen than the drawers under it, and covers them:
 * at the bottom it covers none of the links.
 */
const DRAWERS = [
  { id: "services", text: "SERVICES", href: "/#services", name: "Services drawer" },
  { id: "how", text: "HOW IT WORKS", href: "/#how", name: "How it works drawer" },
  { id: "savings", text: "SAVINGS", href: "/#savings", name: "Savings drawer" },
  { id: "faq", text: "FAQ", href: "/#faq", name: "FAQ drawer" },
  { id: "contact", text: "CONTACT", href: "/#contact", name: "Contact drawer" },
  { id: "404", text: "404" },
];
const OPEN_AT = DRAWERS.findIndex((d) => d.id === "404");
const OPEN = 46; // how far the empty drawer stands out: about half its depth
const DEEP = 92; // a drawer's tray, front to back
const BENCH = { x: -16, y: -112, w: 332, d: 170, r: 8 }; // close round the chest and the open drawer, so the chest fills the frame
const BENCH_H = 8;
const FOOT_H = 5;

const P = k.fitProjection(
  [...k.boxCorners(BENCH, -BENCH_H - FOOT_H, 0), ...k.boxCorners({ x: CH.x0 - 2, y: CH.y0, w: CH.x1 - CH.x0 + 4, d: CH.y1 - CH.y0 + OPEN + FRONT }, 0, TOP + LID)],
  WIDTH,
  HEIGHT,
  { pad: 14, azimuth: CAMERA.azimuth, elevation: CAMERA.elevation },
);
const at = (p) => k.iso(p, P);
/** World units of drawer travel for about 6 CSS px of slide at 1440 (the figure is 640 px wide there). */
const unitPx = Math.hypot(...k.axisVector(P, [0, 1, 0])) * (640 / WIDTH);
const HOVER = Math.round((6 / unitPx) * 10) / 10;

export function build({ out = {} } = {}) {
  const T = kitFor(P);
  const { S, L, D, plan, put, box, turned, rec } = T;

  // ---------- The bench, the plinth and the carcass's sides and floor ----------
  const ruler = { x: BENCH.x + 26, y: BENCH.y + BENCH.d - 13, w: BENCH.w - 52, d: 6, r: 0.6 };
  T.bench(BENCH, BENCH_H, FOOT_H, { ruler, inset: 18 });
  box("plinth", plan(CH.x0 + 6, CH.x1 - 6, CH.y0 + 6, CH.y1 - 6, 1), 0, PLINTH, { tone: "mid" }, { bevel: 0.4, inner: L(k.sideSeam(plan(CH.x0 + 6, CH.x1 - 6, CH.y0 + 6, CH.y1 - 6, 1), 3, P, 3), { tone: "faint" }) });
  box("floor", plan(CH.x0, CH.x1, CH.y0, CH.y1, 0.8), PLINTH, FLOOR, {}, { bevel: 0.4 });
  // A side panel: framed, with a seam where its panel meets its stiles, and screws into each rail. The
  // left one is behind everything; the right one is in front of the trays inside, so it comes after them.
  const side = (name, x0, x1) => {
    const pl = plan(x0, x1, CH.y0, CH.y1, 0.6);
    const screws = [];
    for (let j = 0; j <= N; j++) screws.push(at([x1, CH.y1 - 2.6, Z0 + j * (DH + RAIL) + RAIL / 2]));
    box(name, pl, Z0, TOP - Z0, {}, {
      bevel: 0.5,
      extra:
        L(k.pathOf([at([x1, CH.y0 + 8, Z0 + 4]), at([x1, CH.y1 - 8, Z0 + 4]), at([x1, CH.y1 - 8, TOP - 4]), at([x1, CH.y0 + 8, TOP - 4])], true), { tone: "faint" }) +
        D(screws, { size: 0.45 }),
    });
  };
  side("side.left", CH.x0, CH.x0 + SIDE);

  // ---------- The drawers, from the lowest up, each with the rail under it ----------
  const inner = { x0: CH.x0 + SIDE + 0.6, x1: CH.x1 - SIDE - 0.6 };
  const cx = (inner.x0 + inner.x1) / 2;
  for (let j = 0; j < N; j++) {
    const idx = N - 1 - j;
    const d = DRAWERS[idx];
    const z = zOf(j);
    const part = `pc-${d.id}`;
    const open = idx === OPEN_AT;
    const dy = (open ? OPEN : 0) + (out[d.id] ?? 0); // how far this drawer stands out
    box(`rail${j}`, plan(CH.x0 + SIDE, CH.x1 - SIDE, CH.y1 - 3, CH.y1, 0.3), z - RAIL, RAIL, { tone: "lo" }, { steps: 1, bevel: 0 });
    // The tray behind the front: a floor, a back and two sides, square (they're seen only through a gap or
    // inside the open drawer). At rest only the open drawer's shows; a drawer that slides out shows its
    // own through the gap above its front.
    const f = CH.y1 - FRONT + dy; // the front's back face
    {
      const tray = { x0: inner.x0 + 3, x1: inner.x1 - 3, y0: f - DEEP, y1: f };
      box(`${d.id}.tray.floor`, plan(tray.x0, tray.x1, tray.y0, tray.y1, 0.4), z, 1.4, { tone: "lo" }, { part, steps: 1, bevel: 0, extra: open ? L(k.lineOnTop([tray.x0 + 6, tray.y1 - 10], [tray.x1 - 6, tray.y1 - 10], z + 1.4, P), { tone: "faint" }) : "" });
      box(`${d.id}.tray.back`, plan(tray.x0 + 2, tray.x1 - 2, tray.y0, tray.y0 + 2, 0.3), z + 1.4, DH - 6, {}, { part, steps: 1, bevel: 0 });
      box(`${d.id}.tray.left`, plan(tray.x0, tray.x0 + 2, tray.y0, tray.y1, 0.3), z + 1.4, DH - 6, {}, { part, steps: 1, bevel: 0 });
      box(`${d.id}.tray.right`, plan(tray.x1 - 2, tray.x1, tray.y0, tray.y1, 0.3), z + 1.4, DH - 6, {}, { part, steps: 1, bevel: 0 });
    }
    // The front: a panel with a sunk border, the card holder (a brass frame round a white card), two screws.
    const y = CH.y1 + dy;
    const front = plan(inner.x0, inner.x1, y - FRONT, y, 0.6);
    const border = [at([inner.x0 + 4, y, z + 2.5]), at([inner.x1 - 4, y, z + 2.5]), at([inner.x1 - 4, y, z + DH - 2.5]), at([inner.x0 + 4, y, z + DH - 2.5])];
    box(`${d.id}.front`, front, z, DH, {}, { part, steps: 2, bevel: 0.6, extra: L(k.pathOf(border, true), { tone: "faint" }) });
    // The card holder in the middle, large enough that its label reads at page size (about 11 px at 1440).
    const card = { x0: cx - 40, x1: cx + 40, z0: z + 4.5, z1: z + 17.5 };
    const holder = plan(card.x0, card.x1, y, y + 0.8, 0.3);
    const o = at([cx, y + 0.9, card.z0 + 3.6]);
    const ux = at([cx + 1, y + 0.9, card.z0 + 3.6]);
    const vz = at([cx, y + 0.9, card.z0 + 2.6]);
    const plane = `matrix(${[ux[0] - o[0], ux[1] - o[1], vz[0] - o[0], vz[1] - o[1], o[0], o[1]].map((n) => n.toFixed(3)).join(" ")})`;
    const cardFace = [at([card.x0 + 3, y + 0.8, card.z0 + 1]), at([card.x1 - 3, y + 0.8, card.z0 + 1]), at([card.x1 - 3, y + 0.8, card.z1 - 1]), at([card.x0 + 3, y + 0.8, card.z1 - 1])];
    box(`${d.id}.holder`, holder, card.z0, card.z1 - card.z0, { tone: "lo" }, {
      part,
      bevel: 0.2,
      extra:
        `<path class="pc-card" d="${k.pathOf(cardFace, true)}"/>` +
        L(k.pathOf(cardFace, true), { tone: "lo" }) +
        k.faceTextSvg(plane, d.text, { size: 8.2, tone: "mid", anchor: "middle" }).replace('class="iso-face-text"', 'class="iso-face-text pc-label"') +
        D([at([card.x0 + 1.5, y + 0.8, (card.z0 + card.z1) / 2]), at([card.x1 - 1.5, y + 0.8, (card.z0 + card.z1) / 2])], { size: 0.5, tone: "mid" }),
    });
    // The pulls: a bar on two posts toward each end of the front, at mid height.
    const pz = z + DH / 2;
    for (const [end, px] of [["l", cx - 100], ["r", cx + 100]]) {
      for (const [side, dx] of [["l", -13], ["r", 13]]) {
        const F = G.frameOf([px + dx, y, pz], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
        turned(`${d.id}.pull.${end}.post.${side}`, F, [[0, 1.6], [0.8, 1.6], [0.8, 1], [3.2, 1]], {}, { part, opts: { steps: 12 } });
      }
      const bar = G.frameOf([px - 15, y + 4.2, pz], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
      turned(`${d.id}.pull.${end}.bar`, bar, [[0, 1.2], [30, 1.2]], open ? { className: "pc-signal" } : {}, { part });
    }
  }
  side("side.right", CH.x1 - SIDE, CH.x1);
  box(`rail${N}`, plan(CH.x0 + SIDE, CH.x1 - SIDE, CH.y1 - 3, CH.y1, 0.3), TOP - RAIL, RAIL, { tone: "lo" }, { steps: 1, bevel: 0 });
  // The top: flush at the front, a little proud at the sides, with an engraved maker's plate.
  const lid = plan(CH.x0 - 2, CH.x1 + 2, CH.y0 - 2, CH.y1, 1);
  const label = plan(CH.x1 - 56, CH.x1 - 16, CH.y1 - 24, CH.y1 - 11, 0.6);
  const rules = [0.3, 0.5, 0.7].map((t, i) => k.lineOnTop([label.x + 4, label.y + label.d * t], [label.x + label.w - 4 - i * 6, label.y + label.d * t], TOP + LID + 0.6, P)).join("");
  box("top", lid, TOP, LID, {}, {
    bevel: 0.8,
    inner: L(k.sideSeam(lid, TOP + 2, P, 3), { tone: "faint" }),
    extra: L(k.planOutline(k.insetPlan(lid, 6), TOP + LID, P, 6), { tone: "faint" }),
  });
  box("top.label", label, TOP + LID, 0.6, { tone: "lo", crease: "none" }, {
    bevel: 0,
    extra: L(rules, { tone: "lo", free: true }) + D([at([label.x + 2, label.y + label.d / 2, TOP + LID + 0.6]), at([label.x + label.w - 2, label.y + label.d / 2, TOP + LID + 0.6])], { size: 0.45 }),
  });

  // The painted order is the order of putting: keys follow it, so the audit checks what is on screen.
  T.R.items.forEach((item, i) => (item.key = i));
  if (process.argv.includes("--sizes") && !Object.keys(out).length) {
    const by = {};
    for (const item of T.R.items) by[item.name.replace(/^[a-z0-9]+\./, "*.").replace(/\d+/g, "#")] = (by[item.name.replace(/^[a-z0-9]+\./, "*.").replace(/\d+/g, "#")] ?? 0) + minify(item.svg).length;
    Object.entries(by).sort((p, q) => q[1] - p[1]).slice(0, 14).forEach(([name, n]) => console.log(`${(n / 1024).toFixed(1)} KB  ${name}`));
  }
  const body = T.R.items.map((item) => item.svg).join("");

  // The links: one over each section drawer's front, painted last, each a real <a> with a name.
  const hits = [];
  for (let j = 0; j < N; j++) {
    const d = DRAWERS[N - 1 - j];
    if (!d.href) continue;
    const z = zOf(j);
    const corners = [];
    for (const x of [inner.x0, inner.x1]) for (const zz of [z, z + DH]) for (const yy of [CH.y1 - FRONT, CH.y1 + HOVER]) corners.push(at([x, yy, zz]));
    hits.push(`<a class="pc-hit" href="${d.href}" data-drawer="${d.id}" aria-label="${d.name}"><path d="${k.pathOf(G.hullOf(corners), true)}"/></a>`);
  }
  const svg = k
    .figureSvg({
      width: WIDTH,
      height: HEIGHT,
      className: "pc-svg",
      label: "A plan chest of six wide drawers. Five are labelled for the site's sections, and each is a link to it; the middle one stands half open and empty, its card reading 404.",
      body: body + `<g class="pc-hits">${hits.join("")}</g>`,
    })
    .replace('role="img"', 'role="group"');
  return { svg, audit: () => A.audit(T.R, P, {}), report: A.report };
}

const rest = build();
// How the drawers move, on screen in the drawing's units: the open one from shut to its rest, a section
// drawer out by HOVER on hover. The arrival rides a spring that runs past a little and settles in 5 beats.
const BEAT = 125;
const shut = k.axisVector(P, [0, -OPEN, 0]);
const hover = k.axisVector(P, [0, HOVER, 0]);
const spring = springFor(5 * BEAT);
const ease = springLinear(spring.k * 1.0, spring.c * 0.62, 5 * BEAT);
const vars = `--pc-shut-x:${shut[0].toFixed(1)}px;--pc-shut-y:${shut[1].toFixed(1)}px;--pc-out-x:${hover[0].toFixed(1)}px;--pc-out-y:${hover[1].toFixed(1)}px;--pc-spring:${ease}`;
const fragment = `<div class="pc" style="${vars}">${minify(rest.svg)}</div>`;

const page = join(SITE, "404.html");
const html = readFileSync(page, "utf8");
const START = "<!-- plan-chest:start (figure/plan-chest/build.mjs writes this) -->";
const END = "<!-- plan-chest:end -->";
const a = html.indexOf(START);
const b = html.indexOf(END);
if (a < 0 || b < a) throw new Error("404.html has no plan-chest markers");
writeFileSync(page, html.slice(0, a + START.length) + fragment + html.slice(b));
console.log(`wrote the plan chest into 404.html (${(fragment.length / 1024).toFixed(1)} KB; a drawer slides ${HOVER} units, about 6 px at 1440)`);

if (process.argv.includes("--audit")) {
  let failed = 0;
  const poses = [["at rest", {}], ...DRAWERS.filter((d) => d.href).map((d) => [`${d.id} out`, { [d.id]: HOVER }])];
  for (const [name, out] of poses) {
    const fig = Object.keys(out).length ? build({ out }) : rest;
    const result = fig.audit();
    const count = A.failures(result);
    console.log(`--- plan chest ${name}: ${count} problems${count ? `\n${fig.report(result)}` : ""}`);
    failed += count;
  }
  if (failed) {
    console.log(`audit failed: ${failed} problems`);
    process.exit(1);
  }
  console.log("audit passed");
}
