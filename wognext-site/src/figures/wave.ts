import { BEAT } from "../motion";

/**
 * The meeting's distortion wave (docs/HERO-STORYBOARD.md; after libraries.dev/waves, "a wave that carries
 * one screen into the next"). At contact the page pulls toward the gap for one beat, with a faint
 * shimmer. Then a swell leaves the gap: a thick band that refracts and smears what it passes over, like
 * a lens moving across the page, with colour on its edges (warm, toward the signal red, on the leading
 * edge; a faint ink-blue on the trailing one). Ahead of it the hero is as it was; behind it, the met
 * state. It takes 2.5 s, and leans away from Adam: its circle's centre drifts toward the machine and the
 * headline as it grows, so it reaches them first.
 *
 * The canvas behind the words draws the band (WAVE_GLSL); the words are never refracted: a clip circle,
 * the same circle, uncovers their after state.
 */
export const WAVE = {
  pullMs: 1 * BEAT,
  leaveMs: 20 * BEAT, // 2.5 s from the gap to the hero's farthest corner
  pullPx: 6, // how far the page near the gap leans toward it
  pullReach: 320, // px: the lean fades out over this distance
  lean: { x: 0.32, y: -0.22 }, // the circle's centre moves this share of its radius: toward the machine and up
  swell: 46, // px: the band's half-width
  edge: 26, // px: the colour fringes' half-width, inside the band's leading and trailing halves
  amp: 20, // px: the lens's refraction near the gap, falling off as the band spreads
  smear: 16, // px: how far the band smears what it passes, along its travel
  warm: 0.26, // the leading fringe: this much of the signal red
  cool: 0.14, // the trailing fringe: this much ink-blue
  coolInk: [0.2, 0.27, 0.42], // the trailing fringe's colour: a faint ink-blue, never a rainbow
  flashPx: 200, // behind the front, the met state's flash (the X-ray's negative, Adam's warmth) fades over this
};

type State = { t0: number; x: number; y: number; rMax: number };
let state: State | null = null;
const subscribers = new Set<() => void>();

/**
 * The radius at which the leaning circle (centre = origin + lean × r) covers a point q (relative to the
 * origin): |q - lean·r| = r, the positive root.
 */
function coverRadius(qx: number, qy: number) {
  const { x: dx, y: dy } = WAVE.lean;
  const a = 1 - (dx * dx + dy * dy);
  const b = qx * dx + qy * dy;
  const c = qx * qx + qy * qy;
  return (-b + Math.sqrt(b * b + a * c)) / a;
}

/** Starts the wave at a point in client px, sized to cover the given box (the hero) by its end. */
export function fireWave(x: number, y: number, box: { left: number; top: number; right: number; bottom: number }, at = performance.now()) {
  const rMax = Math.max(...[box.left, box.right].flatMap((cx) => [box.top, box.bottom].map((cy) => coverRadius(cx - x, cy - y))));
  state = { t0: at, x: x + scrollX, y: y + scrollY, rMax };
  subscribers.forEach((f) => f());
}

/** Puts the hero straight into its after state (the skip, reduced motion). */
export function endWave() {
  state = { t0: -1e9, x: 0, y: 0, rMax: 1e6 };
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
  x: number; // the origin (the gap), in client px
  y: number;
  cx: number; // the front's circle centre now, client px
  cy: number;
  pull: number; // 0 → 1 → 0 over the pull beat
  r: number; // the front's radius, px (0 before it leaves; huge once the hero is in its after state)
  amp: number; // the lens's strength now, 0..1
  rMax: number; // the radius at which it has covered the hero
  firedAt: number; // when contact fired (performance.now()), 0 before or when skipped
  leftAt: number; // when the front left the gap (performance.now()), 0 before
};

const ease = (s: number) => 1 - Math.pow(1 - s, 1.25); // leaves with a little momentum, near even speed: slow enough to watch

export function waveNow(now = performance.now()): WaveNow {
  const idle = { active: false, x: 0, y: 0, cx: 0, cy: 0, pull: 0, r: 0, amp: 0, rMax: 1, leftAt: 0, firedAt: 0 };
  if (!state) return idle;
  const x = state.x - scrollX;
  const y = state.y - scrollY;
  const t = now - state.t0;
  const leftAt = state.t0 + WAVE.pullMs;
  const rMax = state.rMax;
  const firedAt = state.t0 > 0 ? state.t0 : 0;
  const base = { x, y, cx: x, cy: y, rMax, firedAt };
  if (t < 0) return { ...base, active: true, pull: 0, r: 0, amp: 0, leftAt: 0 };
  if (t < WAVE.pullMs) return { ...base, active: true, pull: Math.sin((Math.PI * t) / WAVE.pullMs), r: 0, amp: 0, leftAt: 0 };
  const s = (t - WAVE.pullMs) / WAVE.leaveMs;
  if (s >= 1) return { ...base, active: false, pull: 0, r: 1e6, amp: 0, leftAt };
  const r = rMax * ease(s);
  return {
    ...base,
    cx: x + WAVE.lean.x * r,
    cy: y + WAVE.lean.y * r,
    active: true,
    pull: 0,
    r,
    amp: Math.pow(1 - s, 0.7) * Math.min(1, r / WAVE.swell), // grows out of the gap, fades as it spreads
    leftAt,
  };
}

/**
 * The same in GLSL. uWave: the front's circle centre (canvas CSS px), radius, strength 0..1; uWave2: the
 * origin (canvas CSS px) and the pull 0..1.
 */
export const WAVE_GLSL = `
uniform vec4 uWave;
uniform vec3 uWave2;
// Signed distance to the front, px: negative behind it (the met state), positive ahead
float waveDist(vec2 p) { return uWave.z <= 0.0 ? 1e6 : length(p - uWave.xy) - uWave.z; }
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
// The colour fringes on the band's edges, as coverage: x the warm leading edge, y the cool trailing one
vec2 waveFringe(vec2 p) {
  if (uWave.w <= 0.001) return vec2(0.0);
  float d = waveDist(p);
  float lead = (d - ${(WAVE.swell * 0.45).toFixed(1)}) / ${WAVE.edge.toFixed(1)};
  float trail = (d + ${(WAVE.swell * 0.45).toFixed(1)}) / ${WAVE.edge.toFixed(1)};
  return vec2(${WAVE.warm.toFixed(2)} * exp(-lead * lead), ${WAVE.cool.toFixed(2)} * exp(-trail * trail)) * uWave.w;
}`;

/** Sets the two uniforms for a canvas from its client rect. */
export function setWaveUniforms(gl: WebGLRenderingContext, loc: { wave: WebGLUniformLocation | null; wave2: WebGLUniformLocation | null }, rect: DOMRect, w: WaveNow) {
  gl.uniform4f(loc.wave, w.cx - rect.left, w.cy - rect.top, w.r, w.amp);
  gl.uniform3f(loc.wave2, w.x - rect.left, w.y - rect.top, w.pull);
}
