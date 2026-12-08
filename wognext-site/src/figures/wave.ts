import { BEAT } from "../motion";

/**
 * The meeting's distortion wave (docs/HERO-STORYBOARD.md; after libraries.dev/waves, "a wave that carries
 * one screen into the next"). At contact the page pulls toward the gap for one beat, with a faint
 * shimmer. Then a swell leaves the gap: a thick band that refracts and smears what it passes over, like
 * a lens moving across the page. Its colour is not painted: the red channel leads and the blue trails, so
 * colour shows only where the band crosses an edge (the X-ray, the engraving, the grain); over bare paper
 * it is the refracted grain and a crest at most 3 % lighter. Ahead of it the hero is as it was; behind it,
 * the met state.
 *
 * Both sides finish together (the owner: "the right, robot side finishes so fast and the left one finishes
 * late ... it would be better perceived if both sides finish together"). The front is anchored at the touch
 * point and each side runs on its own radius: one shared ease times that side's distance to the hero's edge,
 * left, right, top and bottom. So the front is four quarter-ellipses, and it reaches all four edges at the
 * same moment (e = 1); it runs on to e = 1.45 so the corners clear too, all in 2.5 s.
 *
 * The canvas behind the words draws the band (WAVE_GLSL); the words are never refracted: the same front,
 * as a clip path, uncovers their after state (wavePath).
 */
export const WAVE = {
  pullMs: 1 * BEAT,
  leaveMs: 20 * BEAT, // 2.5 s from the gap until the hero's corners are clear
  pullPx: 6, // how far the page near the gap leans toward it
  pullReach: 320, // px: the lean fades out over this distance
  eMax: 1.45, // the front reaches the edges at 1 and the corners (at √2) before this
  swell: 46, // px: the band's half-width
  amp: 20, // px: the lens's refraction near the gap, falling off as the band spreads
  smear: 16, // px: how far the band smears what it passes, along its travel
  split: 0.5, // how much each channel leans with the travel, red ahead and blue behind (colour only on edges)
  light: 0.03, // over bare paper the swell is at most this much lighter
  flashPx: 200, // behind the front, the met state's flash (the X-ray's negative, Adam's warmth) fades over this
};

type Sides = { l: number; r: number; t: number; b: number };
type State = { t0: number; x: number; y: number; sides: Sides };
let state: State | null = null;
const subscribers = new Set<() => void>();

/** Starts the wave at a point in client px; each side's distance to the box (the hero) sets its own radius. */
export function fireWave(x: number, y: number, box: { left: number; top: number; right: number; bottom: number }, at = performance.now()) {
  const sides = { l: Math.max(1, x - box.left), r: Math.max(1, box.right - x), t: Math.max(1, y - box.top), b: Math.max(1, box.bottom - y) };
  state = { t0: at, x: x + scrollX, y: y + scrollY, sides };
  subscribers.forEach((f) => f());
}

/** Puts the hero straight into its after state (the skip, reduced motion). */
export function endWave() {
  state = { t0: -1e9, x: 0, y: 0, sides: { l: 1, r: 1, t: 1, b: 1 } };
  subscribers.forEach((f) => f());
}

export function resetWave() {
  state = null;
  subscribers.forEach((f) => f());
}

export function onWave(f: () => void) {
  subscribers.add(f);
  return () => void subscribers.delete(f);
}

export type WaveNow = {
  active: boolean; // still moving: renderers keep drawing
  x: number; // the origin (the touch point), in client px
  y: number;
  e: number; // the shared ease: 1 when the front reaches the hero's edges (0 before it leaves, huge after)
  sides: Sides; // each side's distance from the origin to the hero's edge, px
  pull: number; // 0 → 1 → 0 over the pull beat
  r: number; // the front's largest radius now, px (0 before it leaves; huge once the hero is in its after state)
  amp: number; // the lens's strength now, 0..1
  firedAt: number; // when contact fired (performance.now()), 0 before or when skipped
  leftAt: number; // when the front left the gap (performance.now()), 0 before
};

const ease = (s: number) => 1 - Math.pow(1 - s, 1.25); // leaves with a little momentum, near even speed: slow enough to watch

export function waveNow(now = performance.now()): WaveNow {
  const one = { l: 1, r: 1, t: 1, b: 1 };
  const idle = { active: false, x: 0, y: 0, e: 0, sides: one, pull: 0, r: 0, amp: 0, leftAt: 0, firedAt: 0 };
  if (!state) return idle;
  const x = state.x - scrollX;
  const y = state.y - scrollY;
  const t = now - state.t0;
  const leftAt = state.t0 + WAVE.pullMs;
  const firedAt = state.t0 > 0 ? state.t0 : 0;
  const { sides } = state;
  const base = { x, y, sides, firedAt };
  if (t < 0) return { ...base, active: true, e: 0, pull: 0, r: 0, amp: 0, leftAt: 0 };
  if (t < WAVE.pullMs) return { ...base, active: true, e: 0, pull: Math.sin((Math.PI * t) / WAVE.pullMs), r: 0, amp: 0, leftAt: 0 };
  const s = (t - WAVE.pullMs) / WAVE.leaveMs;
  if (s >= 1) return { ...base, active: false, e: 1e6, pull: 0, r: 1e6, amp: 0, leftAt };
  const e = WAVE.eMax * ease(s);
  const near = e * Math.min(sides.l, sides.r, sides.t, sides.b);
  return {
    ...base,
    active: true,
    e,
    pull: 0,
    r: e * Math.max(sides.l, sides.r, sides.t, sides.b),
    amp: Math.pow(1 - s, 0.7) * Math.min(1, near / WAVE.swell), // grows out of the gap, fades as it spreads
    leftAt,
  };
}

/**
 * The front as a CSS clip path, for an element whose top-left is at (ox, oy) in client px: four
 * quarter-ellipse arcs round the origin, so the words are uncovered by exactly the front the canvas draws.
 */
export function wavePath(w: WaveNow, ox: number, oy: number) {
  if (w.e <= 0) return "circle(0px)";
  if (w.e >= 1e5) return "none";
  const x = w.x - ox;
  const y = w.y - oy;
  const L = w.e * w.sides.l, R = w.e * w.sides.r, T = w.e * w.sides.t, B = w.e * w.sides.b;
  const f = (n: number) => n.toFixed(1);
  return `path("M ${f(x - L)} ${f(y)} A ${f(L)} ${f(T)} 0 0 1 ${f(x)} ${f(y - T)} A ${f(R)} ${f(T)} 0 0 1 ${f(x + R)} ${f(y)} A ${f(R)} ${f(B)} 0 0 1 ${f(x)} ${f(y + B)} A ${f(L)} ${f(B)} 0 0 1 ${f(x - L)} ${f(y)} Z")`;
}

/**
 * The same in GLSL. uWave: the origin (canvas CSS px), the shared ease e, the lens's strength 0..1; uWave2:
 * the origin again and the pull 0..1; uWave3: each side's distance to the hero's edge (left, right, top,
 * bottom), px.
 */
export const WAVE_GLSL = `
uniform vec4 uWave;
uniform vec3 uWave2;
uniform vec4 uWave3;
// Signed distance to the front, px (along the ray from the origin): negative behind it (the met state).
// Each quadrant's front is a quarter-ellipse with that side's radius: e times the distance to its edge.
float waveDist(vec2 p) {
  if (uWave.z <= 0.0) return 1e6;
  vec2 q = p - uWave.xy;
  float lq = length(q);
  vec2 s = vec2(q.x < 0.0 ? uWave3.x : uWave3.y, q.y < 0.0 ? uWave3.z : uWave3.w);
  if (lq < 1e-3) return -uWave.z * min(s.x, s.y);
  return lq - uWave.z * lq / max(length(q / s), 1e-6);
}
// The front's outward direction at p
vec2 waveDir(vec2 p) { vec2 q = p - uWave.xy; return q / max(length(q), 1e-3); }
// 0 ahead of the front, 1 behind it
float waveBehind(vec2 p) { return 1.0 - smoothstep(-${(WAVE.swell * 0.6).toFixed(1)}, ${(WAVE.swell * 0.2).toFixed(1)}, waveDist(p)); }
// The met state's flash: strongest just behind the front, gone ${WAVE.flashPx} px behind it
float waveFlash(vec2 p) { float d = waveDist(p); return waveBehind(p) * exp(min(d, 0.0) / ${WAVE.flashPx.toFixed(1)}); }
// The lens: how far p is displaced (along the front's direction), px. A swell refracts what it passes:
// ahead of its middle the page is pushed out, behind it pulled in, so it reads as a thick moving lens.
vec2 waveShift(vec2 p) {
  vec2 o = p - uWave2.xy;
  float od = max(length(o), 1e-3);
  vec2 shift = o / od * -${WAVE.pullPx.toFixed(1)} * uWave2.z * exp(-od / ${WAVE.pullReach.toFixed(1)});
  if (uWave.w > 0.001) {
    float v = waveDist(p) / ${WAVE.swell.toFixed(1)};
    shift += waveDir(p) * uWave.w * ${WAVE.amp.toFixed(1)} * -v * exp(-v * v) * 2.33;
  }
  return shift;
}
// How far the band smears at p, px (0 outside it); during the pull a faint shimmer near the gap
float waveSmear(vec2 p) {
  float v = waveDist(p) / ${WAVE.swell.toFixed(1)};
  float band = uWave.w > 0.001 ? uWave.w * exp(-v * v * 0.8) : 0.0;
  float shimmer = uWave2.z * exp(-length(p - uWave2.xy) / 140.0) * 0.25;
  return ${WAVE.smear.toFixed(1)} * max(band, shimmer);
}
// The swell's light over the paper: up to 3 % lighter at its middle. Its colour is never painted: it comes
// only from the channels parting where it crosses an edge (HandsCanvas.tsx)
float waveLight(vec2 p) {
  if (uWave.w <= 0.001) return 0.0;
  float v = waveDist(p) / ${WAVE.swell.toFixed(1)};
  return ${WAVE.light.toFixed(3)} * uWave.w * exp(-v * v);
}`;

/** Sets the three uniforms for a canvas from its client rect. */
export function setWaveUniforms(
  gl: WebGLRenderingContext,
  loc: { wave: WebGLUniformLocation | null; wave2: WebGLUniformLocation | null; wave3: WebGLUniformLocation | null },
  rect: DOMRect,
  w: WaveNow,
) {
  gl.uniform4f(loc.wave, w.x - rect.left, w.y - rect.top, w.e, w.amp);
  gl.uniform3f(loc.wave2, w.x - rect.left, w.y - rect.top, w.pull);
  gl.uniform4f(loc.wave3, w.sides.l, w.sides.r, w.sides.t, w.sides.b);
}
