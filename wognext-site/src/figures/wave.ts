import { BEAT } from "../motion";

/**
 * The meeting's distortion wave (docs/HERO-STORYBOARD.md, v2). At contact it pulls toward the gap for
 * one beat, then leaves it with momentum and reaches the hero's edges in six. As its front passes, the
 * hands canvas is displaced a few px as the front crosses it (a ripple that eases to nothing). The words
 * never move: a clip circle grows in step with the front, with a red hairline ring, and uncovers the
 * after state behind it.
 *
 * One module, read by the hands canvas (in its shader, through WAVE_GLSL) and by the hero's reveal.
 */
export const WAVE = {
  pullMs: 1 * BEAT,
  leaveMs: 6 * BEAT,
  pullPx: 3, // how far content near the gap leans toward it
  pullReach: 240, // px: the lean fades out over this distance
  amp: 5, // px: the ripple at the front as it leaves (3–6 px), easing to nothing
  width: 44, // px: the ripple's half-width
  crestAlpha: 0.3, // the red tint on the crest, inside the drawings only
  crestPx: 360, // the tint is gone by this radius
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
  leftAt: number; // when the front left the gap (performance.now()), 0 before
};

const ease = (s: number) => 1 - Math.pow(1 - s, 2.2); // leaves fast, slows as it spreads: momentum

export function waveNow(now = performance.now()): WaveNow {
  if (!state) return { active: false, x: 0, y: 0, pull: 0, r: 0, amp: 0, leftAt: 0 };
  const x = state.x - scrollX;
  const y = state.y - scrollY;
  const t = now - state.t0;
  const leftAt = state.t0 + WAVE.pullMs;
  if (t < 0) return { active: true, x, y, pull: 0, r: 0, amp: 0, leftAt: 0 };
  if (t < WAVE.pullMs) return { active: true, x, y, pull: Math.sin((Math.PI * t) / WAVE.pullMs), r: 0, amp: 0, leftAt: 0 };
  const s = (t - WAVE.pullMs) / WAVE.leaveMs;
  if (s >= 1) return { active: false, x, y, pull: 0, r: 1e6, amp: 0, leftAt };
  return { active: true, x, y, pull: 0, r: state.rMax * ease(s), amp: WAVE.amp * Math.pow(1 - s, 1.5), leftAt };
}

/** The same in GLSL. uWave: origin (canvas CSS px), radius, amplitude; uWave2: pull, ripple width. */
export const WAVE_GLSL = `
uniform vec4 uWave;
uniform vec2 uWave2;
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
  gl.uniform2f(loc.wave2, w.pull, WAVE.width);
}
