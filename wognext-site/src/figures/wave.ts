import { BEAT } from "../motion";

/**
 * The meeting's distortion wave (docs/HERO-STORYBOARD.md, v2). At contact the page pulls toward the gap
 * for one beat (like libraries.dev's "the screen pulls toward the button first"), then the wave leaves
 * it with momentum and reaches the hero's edges in six. The canvas behind the words (the paper grain,
 * both hands, the mosaic) ripples as the front passes, up to 14 px at the crest and falling off with
 * distance; a red line rides the crest, 2 px at 0.6 near the gap, thinning and fading to nothing at the
 * edges, with a faint wake behind it. The words never move: a clip circle grows in step with the front
 * and uncovers the after state behind it.
 *
 * One module, read by the hands canvas (in its shader, through WAVE_GLSL) and by the hero's reveal.
 */
export const WAVE = {
  pullMs: 1 * BEAT,
  leaveMs: 6 * BEAT,
  pullPx: 6, // how far the page near the gap leans toward it
  pullReach: 320, // px: the lean fades out over this distance
  amp: 14, // px: the ripple at the crest as it leaves, falling off as it spreads
  width: 56, // px: the ripple's half-width
  crestAlpha: 0.3, // the red warmth in the drawings' own ink on the crest
  crestPx: 360, // that warmth is gone by this radius
  lineAlpha: 0.6, // the crest's red line near the gap, fading to 0 at the edges
  lineWidth: 2, // px near the gap, thinning to nothing at the edges
  wakeAlpha: 0.05, // a faint red wake behind the crest
  wakePx: 120, // px: how far the wake trails
};

type State = { t0: number; x: number; y: number; rMax: number };
let state: State | null = null;
const subscribers = new Set<() => void>();

/** Starts the wave at a point in client px; rMax is the distance to the hero's farthest corner. */
export function fireWave(x: number, y: number, rMax: number, at = performance.now()) {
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
  x: number; // the origin, in client px
  y: number;
  pull: number; // 0 → 1 → 0 over the pull beat
  r: number; // the front's radius, px (0 before it leaves; huge once the hero is in its after state)
  amp: number; // the ripple's amplitude now, px
  rMax: number; // the distance to the hero's farthest corner, px
  firedAt: number; // when contact fired (performance.now()), 0 before or when skipped
  leftAt: number; // when the front left the gap (performance.now()), 0 before
};

const ease = (s: number) => 1 - Math.pow(1 - s, 2.2); // leaves fast, slows as it spreads: momentum

export function waveNow(now = performance.now()): WaveNow {
  if (!state) return { active: false, x: 0, y: 0, pull: 0, r: 0, amp: 0, rMax: 1, leftAt: 0, firedAt: 0 };
  const x = state.x - scrollX;
  const y = state.y - scrollY;
  const t = now - state.t0;
  const leftAt = state.t0 + WAVE.pullMs;
  const rMax = state.rMax;
  const firedAt = state.t0 > 0 ? state.t0 : 0;
  if (t < 0) return { active: true, x, y, pull: 0, r: 0, amp: 0, rMax, leftAt: 0, firedAt };
  if (t < WAVE.pullMs) return { active: true, x, y, pull: Math.sin((Math.PI * t) / WAVE.pullMs), r: 0, amp: 0, rMax, leftAt: 0, firedAt };
  const s = (t - WAVE.pullMs) / WAVE.leaveMs;
  if (s >= 1) return { active: false, x, y, pull: 0, r: 1e6, amp: 0, rMax, leftAt, firedAt };
  const r = rMax * ease(s);
  return { active: true, x, y, pull: 0, r, amp: WAVE.amp * Math.pow(1 - r / rMax, 1.2), rMax, leftAt, firedAt };
}

/** The same in GLSL. uWave: origin (canvas CSS px), radius, amplitude; uWave2: pull, ripple width, rMax. */
export const WAVE_GLSL = `
uniform vec4 uWave;
uniform vec3 uWave2;
// The crest's red line and its wake on the paper, as a coverage 0..1 (p undisplaced, px1 = one device px)
float waveLine(vec2 p, float px1) {
  if (uWave.z <= 0.0 || uWave.w <= 0.001) return 0.0;
  float d = length(p - uWave.xy);
  float k = clamp(1.0 - uWave.z / uWave2.z, 0.0, 1.0);     // 1 at the gap, 0 at the edges
  float hw = 0.5 * ${WAVE.lineWidth.toFixed(1)} * k;
  float line = clamp((hw - abs(d - uWave.z)) / px1 + 0.5, 0.0, 1.0) * clamp(hw * 2.0 / px1, 0.0, 1.0);
  float wake = step(d, uWave.z) * exp(-(uWave.z - d) / ${WAVE.wakePx.toFixed(1)});
  return max(line * ${WAVE.lineAlpha.toFixed(2)}, wake * ${WAVE.wakeAlpha.toFixed(2)}) * k;
}
// How red the drawings are at p: a tint on the crest, at most ${WAVE.crestAlpha}, gone by ${WAVE.crestPx} px
float waveCrest(vec2 p) {
  float u = (length(p - uWave.xy) - uWave.z) / uWave2.y;
  float fade = clamp(1.0 - uWave.z / ${WAVE.crestPx.toFixed(1)}, 0.0, 1.0) * step(0.001, uWave.w);
  return ${WAVE.crestAlpha.toFixed(2)} * exp(-u * u * 2.0) * fade;
}
vec2 waveShift(vec2 p) {
  vec2 q = p - uWave.xy;
  float d = max(length(q), 1e-3);
  float lean = -${WAVE.pullPx.toFixed(1)} * uWave2.x * exp(-d / ${WAVE.pullReach.toFixed(1)});
  float u = (d - uWave.z) / uWave2.y;
  float ripple = uWave.w * -u * exp(-u * u) * 2.33;
  return q / d * (lean + ripple);
}`;

/** Sets the two uniforms for a canvas from its client rect. */
export function setWaveUniforms(gl: WebGLRenderingContext, loc: { wave: WebGLUniformLocation | null; wave2: WebGLUniformLocation | null }, rect: DOMRect, w: WaveNow) {
  gl.uniform4f(loc.wave, w.x - rect.left, w.y - rect.top, w.r, w.amp);
  gl.uniform3f(loc.wave2, w.pull, WAVE.width, w.rMax);
}
