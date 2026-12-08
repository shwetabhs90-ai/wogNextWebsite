// What the three Services figures share: the kit, a recorder per figure, the drawing helpers that
// record each part's true shape as they draw it, the bench plate every figure stands on, and the
// settled emit. Built with the anatomy kit (figure/kit, MIT).
import * as k from "../kit/iso-kit.mjs";
import * as G from "../kit/lathe.mjs";
import * as A from "../kit/audit.mjs";

export { k, G, A };

/** A figure's drawing kit: helpers bound to its projection and recorder. */
export function kitFor(P) {
  const R = A.recorder(P);
  const at = (p) => k.iso(p, P);
  const S = (paths, style) => k.solidSvg(paths, style);
  const L = (d, style) => k.lineSvg(d, style);
  const D = (points, style) => k.dotsSvg(points, style);
  const rec = (shape) => R.solid(shape);
  const plan = (x0, x1, y0, y1, r = 1) => ({ x: x0, y: y0, w: x1 - x0, d: y1 - y0, r });

  /** Put an item: `part` wraps it in a group the page moves; `layer` keeps it in a band of the order. */
  function put(name, ref, svg, shapes = [], { bias = 0, part, cls } = {}) {
    const body = part ? `<g data-part="${part}"${cls ? ` class="${cls}"` : ""}>${svg}</g>` : svg;
    return R.put({ name, at: ref, bias, svg: body, shapes });
  }
  function box(name, pl, z, h, style = {}, { steps = 3, bevel = 0.5, inner = "", extra = "", bias, part, ground = false, owner } = {}) {
    const shape = rec(A.slab(pl, z, h, { name, ground, owner }, steps));
    return put(name, [pl.x + pl.w / 2, pl.y + pl.d / 2, z + h / 2], S(k.slabOf(pl, z, h, P, steps, bevel), { tone: "mid", ...style, inner }) + extra, [shape], { bias, part });
  }
  function post(name, cx, cy, r, z, h, style = {}, { extra = "", inner = "", bias, part, ground = false, steps = 28, owner } = {}) {
    const shape = rec(A.cylinder(cx, cy, r, z, h, { name, ground, owner }));
    return put(name, [cx, cy, z + h / 2], S(k.cylinder(cx, cy, r, z, h, P, steps), { tone: "mid", ...style, inner }) + extra, [shape], { bias, part });
  }
  /** A turned part: `profile` [[s, r]] along the frame F's axis. */
  // Turned parts at this size need a facet every 7 px of their rim, not the kit's 3.
  const stepsOf = (profile) => Math.max(14, Math.min(64, Math.ceil((Math.PI * 2 * Math.max(...profile.map(([, r]) => r)) * G.scaleOf(P)) / 7)));
  function turned(name, F, profile, style = {}, { extra = "", inner = "", bias, part, opts = {}, owner } = {}) {
    opts = { steps: stepsOf(profile), ...opts };
    const shape = rec(A.solid(F, profile, { name, owner }));
    const mid = (profile[0][0] + profile[profile.length - 1][0]) / 2;
    return put(name, G.add3(F.o, G.mul3(F.a, mid)), S(G.solidOf(profile, F, P, opts), { tone: "mid", ...style, inner }) + extra, [shape], { bias, part });
  }
  /** A prism: `poly` in the frame's (u, v) plane, from s0 to s1 along its axis. */
  function prism(name, F, poly, s0, s1, style = {}, { extra = "", inner = "", bias, part, owner } = {}) {
    const shape = rec(A.prism(F, poly, s0, s1, { name, owner }));
    const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
    const cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
    const ref = G.add3(G.add3(F.o, G.mul3(F.a, (s0 + s1) / 2)), G.add3(G.mul3(F.u, cx), G.mul3(F.v, cy)));
    return put(name, ref, S(G.prismOf(F, poly, s0, s1, P), { tone: "mid", ...style, inner }) + extra, [shape], { bias, part });
  }
  const byDepth = (points) => [...points].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

  /** The bench plate: a cast plate on four feet, a groove, corner screws, a ruler and a label plate. */
  function bench(PL, H, FH, { ruler, label, inset = 22 }) {
    const z0 = -H;
    const feet = byDepth(k.corners(PL, inset));
    feet.forEach(([x, y], i) => {
      const flange = rec(A.cylinder(x, y, 7.4, z0 - FH, 1.6, { name: `bench.foot${i}`, ground: true }));
      const foot = rec(A.cylinder(x, y, 5.6, z0 - FH + 1.6, FH - 1.6, { name: `bench.footpost${i}`, ground: true }));
      put(`bench.foot${i}`, [x, y, z0 - 3], S(k.cylinder(x, y, 7.4, z0 - FH, 1.6, P, 18), { tone: "lo" }) + S(k.cylinder(x, y, 5.6, z0 - FH + 1.6, FH - 1.6, P, 18), { tone: "mid" }), [flange, foot], { bias: -1e4 });
    });
    const slab = rec(A.slab(PL, z0, H, { name: "bench.plate", ground: true }, 8));
    const top = [];
    top.push(L(k.planOutline(k.insetPlan(PL, 5), 0, P, 8), { tone: "faint" }));
    const screws = k.corners(PL, 10);
    top.push(L(screws.map(([x, y]) => k.ring(x, y, 2.3, 0, P, 16)).join(""), { tone: "lo" }));
    top.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
    const halo = `<path class="iso-halo" d="${k.haloOf(PL, z0 - FH, H, P)}"/>`;
    put("bench.plate", [PL.x + PL.w / 2, PL.y + PL.d / 2, z0], halo + S(k.slabOf(PL, z0, H, P, 8, 1.4), { tone: "mid", inner: L(k.sideSeam(PL, z0 + 3, P, 8), { tone: "faint" }) }) + top.join(""), [slab], { bias: -9000 });
    if (ruler) {
      const ticks = k.topTicks(ruler.x + 4, ruler.x + ruler.w - 4, 4, 5, ruler.y, 0.6, [2, 3.6], P);
      box("bench.ruler", ruler, 0, 0.6, { tone: "lo", crease: "none" }, {
        bevel: 0,
        bias: -8000,
        extra: L(ticks.minor, { tone: "lo", free: "end" }) + L(ticks.major, { tone: "mid", free: "end" }) + D([at([ruler.x + 2, ruler.y + ruler.d / 2, 0.6]), at([ruler.x + ruler.w - 2, ruler.y + ruler.d / 2, 0.6])], { size: 0.45 }),
      });
    }
    if (label) {
      const lz = 0.8;
      const rules = [0.3, 0.5, 0.7].map((f, i) => k.lineOnTop([label.x + 4, label.y + label.d * f], [label.x + label.w - 4 - i * 6, label.y + label.d * f], lz, P)).join("");
      box("bench.label", label, 0, lz, { tone: "lo", crease: "none" }, {
        bevel: 0,
        bias: -8000,
        extra: L(k.planOutline(k.insetPlan(label, 1.4), lz, P, 3), { tone: "faint" }) + L(rules, { tone: "lo", free: true }),
      });
    }
  }

  return { R, P, at, S, L, D, rec, plan, put, box, post, turned, prism, bench, byDepth, stepsOf };
}

/** Settle the order, prove the geometry with `--audit`, and return the figure's SVG. */
export function emit(T, { label, className, audit = {}, defs = "", width = 500, height = 400 }) {
  const { R, P } = T;
  A.settle(R, P);
  R.items.sort((a, b) => a.key - b.key);
  const body = (defs ? `<defs>${defs}</defs>` : "") + R.items.map((item) => item.svg).join("");
  return { svg: k.figureSvg({ width, height, className, label, body }), audit: () => A.audit(R, P, audit), report: A.report };
}

/** A number to a tenth, as short as it can be written. */
const tenth = (n) => {
  const r = Math.round(n * 10) / 10;
  const t = (Object.is(r, -0) ? 0 : r).toFixed(1).replace(/\.0$/, "");
  return t.replace(/^(-?)0\./, "$1.");
};

/** A path's data with relative moves, to a tenth: the drawings are mostly long runs of short steps. */
export function compactPath(d) {
  const out = [];
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  const join = (nums) => nums.reduce((acc, n) => acc + (acc && !n.startsWith("-") && !(n.startsWith(".") && /\.\d+$/.test(acc.split(/[ -]/).pop() ?? "")) ? " " : "") + n, "");
  for (const [, cmd, args] of d.matchAll(/([MLHVZmlhvz])([^MLHVZmlhvz]*)/g)) {
    const nums = (args.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
    const C = cmd.toUpperCase();
    const rel = cmd !== C;
    if (C === "Z") {
      out.push("z");
      x = sx;
      y = sy;
      continue;
    }
    const parts = [];
    if (C === "M" || C === "L") {
      for (let i = 0; i + 1 < nums.length; i += 2) {
        const ax = Math.round((rel ? x + nums[i] : nums[i]) * 10) / 10;
        const ay = Math.round((rel ? y + nums[i + 1] : nums[i + 1]) * 10) / 10;
        parts.push(tenth(ax - x), tenth(ay - y));
        x = ax;
        y = ay;
        if (C === "M" && i === 0) [sx, sy] = [x, y];
      }
      out.push((C === "M" ? "m" : "l") + join(parts));
    } else if (C === "H") {
      for (const n of nums) {
        const ax = Math.round((rel ? x + n : n) * 10) / 10;
        parts.push(tenth(ax - x));
        x = ax;
      }
      out.push("h" + join(parts));
    } else {
      for (const n of nums) {
        const ay = Math.round((rel ? y + n : n) * 10) / 10;
        parts.push(tenth(ay - y));
        y = ay;
      }
      out.push("v" + join(parts));
    }
  }
  return out.join("");
}

/** SVG text, smaller: relative paths to a tenth, other numbers to a tenth, single quotes. */
export const minify = (svg) =>
  svg
    .replace(/ d="([^"]*)"/g, (_, d) => ` d="${compactPath(d)}"`)
    .replace(/(\d+\.\d)\d+/g, "$1")
    .replace(/\.0(?=[^\d])/g, "")
    .replace(/'/g, "’")
    .replace(/"/g, "'");
