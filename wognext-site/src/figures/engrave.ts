/**
 * Adam's engraving, shared (DIRECTION.md, Hero: Adam's hand is an engraving). The hero's hands canvas
 * (HandsCanvas.tsx) and the ending's close-up (EngravedTips.tsx) both draw him with this program, so
 * he is the same copperplate wherever he appears.
 *
 * ENGRAVE_GLSL holds hash1, noise1, lines(u, w) and vec2 adamInk(vec2 css), with the uniforms adamInk
 * reads. Splice it into a fragment shader after `#extension GL_OES_standard_derivatives : enable` and
 * `precision highp float;`. adamInk takes a point in Adam's own CSS px (his picture at its displayed
 * size, uAdamSize) and returns the ink coverage (x) and how near the burin's cutting edge it is (y).
 *
 * Defines (optional, before the splice): ENGRAVE_LIGHT, how far the light may move the density (0.15),
 * and ENGRAVE_LIGHT_GAIN, how strongly the surface's slope turns it (2.5).
 *
 * Uniforms:
 *   uTone      the baked tone texture (scripts/engrave-bake.py): R darkness, G coverage, B signed distance
 *   uToneOk    1 once the texture is on the GPU
 *   uAdamSize  his whole picture's displayed size, CSS px
 *   uLight     the light, in his CSS px (LIGHT_AT_REST × uAdamSize when nothing moves it)
 *   uReveal    0 → 1, the burin front from the shoulder to the fingertip (1 = fully engraved)
 *   uWarm      0 → 1, density near the fingertip (+10 %)
 *   uTip       the fingertip, shares of the picture
 *   uWrist     the wrist's x, share of the picture (the tone falls off to its left)
 *   uPeriod    line spacing, CSS px: spacing(his displayed width)
 *   uSdfCss    CSS px per unit of the distance channel: 2 × SDF_RANGE × displayed width ÷ texture width
 *   uContour   the contour's half-width, CSS px: contourWidth(his displayed width)
 */

/** The distance channel covers this many texture pixels each side of the silhouette (engrave-bake.py). */
export const SDF_RANGE = 24;

/** Where the light rests, as shares of his displayed size: above his top-left. */
export const LIGHT_AT_REST = { x: -0.25, y: -0.35 };

/**
 * Line spacing in CSS px, by device pixels: fewer, bolder lines read as engraving, and 3 px at 1x is
 * grey. Under 1.5 DPR 4 px, under 2.5 3 px, else 2.5 px; a hand narrower than 560 px takes 0.75 of
 * that (never under 2 px), so it keeps enough lines to describe its form.
 */
export function spacing(handWidth: number) {
  const dpr = window.devicePixelRatio || 1;
  const p = dpr < 1.5 ? 4 : dpr < 2.5 ? 3 : 2.5;
  return handWidth < 560 ? Math.max(2, p * 0.75) : p;
}

/** The contour's half-width in CSS px: a 1.25 px line, 0.75 of that on a phone-sized hand. */
export function contourWidth(handWidth: number) {
  return handWidth < 560 ? 0.625 * 0.75 : 0.625;
}

export const ENGRAVE_GLSL = `
// How far the light turns the shading (a share of density) and how strongly; a shader may define its own
#ifndef ENGRAVE_LIGHT
#define ENGRAVE_LIGHT 0.15
#endif
#ifndef ENGRAVE_LIGHT_GAIN
#define ENGRAVE_LIGHT_GAIN 2.5
#endif
uniform sampler2D uTone;
uniform float uToneOk;
uniform vec2 uAdamSize;  // his whole picture, as displayed, CSS px
uniform vec2 uLight;     // in his CSS px
uniform float uReveal;   // 0 -> 1: the engrave-in
uniform float uWarm;
uniform vec2 uTip;
uniform float uWrist;
uniform float uPeriod;
uniform float uSdfCss;
uniform float uContour;

float hash1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float noise1(float x) { float i = floor(x), f = fract(x); return mix(hash1(i), hash1(i + 1.0), f * f * (3.0 - 2.0 * f)); }

float lines(float u, float w) {
  float f = abs(fract(u) - 0.5) * 2.0;     // 0 on a line's centre, 1 between lines
  float aa = max(fwidth(u) * 2.0, 1e-4);    // a pixel's worth, in the same units
  // A line thinner than a pixel fades with its width, so a width of 0 leaves no ink at all.
  return clamp((w - f) / aa + 0.5, 0.0, 1.0) * clamp(w / aa, 0.0, 1.0);
}

// Adam's ink coverage (x) and how near the burin's cutting edge it is (y), at a point in his own CSS px
vec2 adamInk(vec2 css) {
  vec2 uv = css / uAdamSize;
  float inBox = step(0.0, uv.x) * step(0.0, uv.y) * step(uv.x, 1.0) * step(uv.y, 1.0) * uToneOk;
  vec3 t = texture2D(uTone, clamp(uv, 0.0, 1.0)).rgb;
  float dark = t.r;
  float dist = (t.b - 0.5) * uSdfCss;               // CSS px to the silhouette, positive outside
  float px1 = max(fwidth(dist), 1e-4);
  float cover = clamp(0.5 - dist / px1, 0.0, 1.0);
  float contour = clamp((uContour - abs(dist)) / px1 + 0.5, 0.0, 1.0);

  // Light: a soft normal from the tone, lit from the light's position above the page
  vec2 px = 2.5 / uAdamSize;
  float dx = texture2D(uTone, uv + vec2(px.x, 0.0)).r - texture2D(uTone, uv - vec2(px.x, 0.0)).r;
  float dy = texture2D(uTone, uv + vec2(0.0, px.y)).r - texture2D(uTone, uv - vec2(0.0, px.y)).r;
  vec3 n = normalize(vec3(dx * 8.0, dy * 8.0, 1.0));
  vec3 L = normalize(vec3(uLight - css, 0.6 * max(uAdamSize.x, uAdamSize.y)));
  float lit = clamp((dot(n, L) - L.z) * ENGRAVE_LIGHT_GAIN, -ENGRAVE_LIGHT, ENGRAVE_LIGHT);
  float d = clamp(dark * (1.0 - lit), 0.0, 1.0);
  float near = 1.0 - smoothstep(0.0, 0.16 * uAdamSize.x, distance(css, uTip * uAdamSize));
  d = clamp(d * (1.0 + 0.10 * uWarm * near), 0.0, 1.0);
  d *= mix(0.7, 1.0, clamp(uv.x / uWrist, 0.0, 1.0)); // the arm leads the eye to the hand

  float a1 = radians(-14.0), a2 = a1 + radians(58.0);
  float u1 = dot(css, vec2(cos(a1), sin(a1))) / uPeriod + 1.6 * d;
  float u2 = dot(css, vec2(cos(a2), sin(a2))) / (uPeriod * 1.15) + 1.0 * d;

  // The burin front, shoulder to fingertip: uneven, and each line grows down its own direction
  float along = uv.x / uTip.x;
  float lead = 0.10 * hash1(floor(u1)) + 0.08 * noise1(along * 7.0 + 3.1);
  float local = (uReveal * 1.3 - along - lead) / 0.14;
  float down = dot(css, vec2(-sin(a1), cos(a1))) / uAdamSize.y;
  float gate = clamp((local - down) / 0.12, 0.0, 1.0);
  // the cutting edge: just behind the front the ink is 1.2x dense, so you see it being cut
  float edge = gate * (1.0 - gate) * 4.0 * step(uReveal, 0.999);
  d = clamp(d * (1.0 + 0.2 * edge), 0.0, 1.0);

  // Ink never covers more than about 0.72: dense hatching with paper between the lines
  float ink = max(lines(u1, 0.6 * clamp(d * 1.15, 0.0, 1.0) * gate), lines(u2, 0.3 * clamp((d - 0.5) * 2.2, 0.0, 1.0) * gate));
  return vec2(max(ink * cover, contour * gate) * 0.92 * inBox, edge * inBox);
}
`;
