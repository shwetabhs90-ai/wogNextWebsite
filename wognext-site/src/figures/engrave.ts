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
 *   uTone      the baked tone texture (scripts/engrave-bake.py): R darkness, G unused, B signed distance
 *   uFlow      the baked flow texture: R, G the phase of the distance from the shoulder (cos, sin of
 *              2 pi d / FLOW_PERIOD), B how far the rings spread apart (0.2 to 1)
 *   uToneOk    1 once both textures are on the GPU
 *   uRings     lines per turn of the stored phase: rings(his displayed width, the texture's width)
 *   uPeriod    the CSS px between those lines: linePeriod(his displayed width, the texture's width)
 *   uAdamSize  his whole picture's displayed size, CSS px
 *   uLight     the light, in his CSS px (LIGHT_AT_REST × uAdamSize when nothing moves it)
 *   uReveal    0 → 1, the burin front from the shoulder to the fingertip (1 = fully engraved)
 *   uWarm      0 → 1, density near the fingertip (+10 %)
 *   uTip       the fingertip, shares of the picture
 *   uWrist     the wrist's x, share of the picture (the tone falls off to its left)
 *   uSdfCss    CSS px per unit of the distance channel: 2 × SDF_RANGE × displayed width ÷ texture width
 *   uContour   the contour's half-width, CSS px: contourWidth(his displayed width)
 */

/** The distance channel covers this many texture pixels each side of the silhouette (engrave-bake.py). */
export const SDF_RANGE = 24;

/** One turn of the flow texture's stored phase, in texture pixels (engrave-bake.py, FLOW_PERIOD). */
export const FLOW_PERIOD = 48;

/** The engraving's own line spacing, in texture pixels: the reference cut (art/scripts/engrave-flow-proto.py, P=6). */
export const LINE_PERIOD = 6;

/**
 * How many lines one turn of the stored phase holds: LINE_PERIOD texture px apart, or spacing() CSS px
 * where that is wider (a small hand on a screen with few pixels). A whole number, so the lines stay
 * continuous where the phase wraps.
 */
export function rings(handWidth: number, textureWidth: number) {
  const period = Math.max(LINE_PERIOD, (spacing(handWidth) * textureWidth) / handWidth);
  return Math.max(1, Math.round(FLOW_PERIOD / period));
}

/** The CSS px between the lines that rings() gives. */
export function linePeriod(handWidth: number, textureWidth: number) {
  return (FLOW_PERIOD * handWidth) / textureWidth / rings(handWidth, textureWidth);
}

/**
 * Stage two of the cut (art director, after neon's check): highlights open to bare paper, cross-hatching
 * only in core shadow, a sweep where the rings spread thin, and a contour that drops out where it faces
 * the light. Shared with engrave-bake.py's rest state.
 */
export const CUT = {
  // Lightness here is 1 - the baked darkness after the light, on the hand's own scale (the darkness is
  // normalised to its 3rd..97th percentiles, median 0.29). The brief's 0.78 and 0.28 are luminances;
  // on the photo they cover 3 % and 0.2 % of the arm, so these keep their intent instead: only the
  // lightest part of the lit side opens to paper and only the darkest shadow is cross-hatched.
  paperAbove: 0.999, // lightness above which the lines are gone: only the top few percent, the wrist
  paperFrom: 0.988, // highlight and the forearm's ridge (the owner: "a bit too washed out")
  minWidth: 0.2, // everywhere else a line keeps at least this share of the spacing, so form shows in light
  density: 1.15, // the whole tone, 15 % darker, to weigh what the X-ray's mid-greys do
  rimPx: 10, // CSS px inside the silhouette where thin lines stay, so a lit edge is still described
  hatchBelow: 0.1, // lightness under which the cross-hatching comes in (core shadow)
  hatchAngle: 22, // degrees from horizontal: about 55 degrees across the arm's rings
  sweepBelow: 0.35, // spread under which the rings give way to one oblique sweep
  sweepAngle: 40,
};

/** The ink loupe under the cursor on his arm (hover, fine pointers): 90 CSS px across */
export const LOUPE = { radius: 45, k: 120, c: 22, fadeMs: 2 * 125 };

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
uniform sampler2D uFlow;
uniform float uToneOk;
uniform float uRings;
uniform float uPeriod;   // CSS px between the lines (linePeriod())
uniform vec3 uLoupe;     // the ink loupe under the cursor: its centre in his CSS px, and its strength 0..1
uniform vec2 uAdamSize;  // his whole picture, as displayed, CSS px
uniform vec2 uLight;     // in his CSS px
uniform float uReveal;   // 0 -> 1: the engrave-in
uniform float uWarm;
uniform vec2 uTip;
uniform float uWrist;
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

// lines(), with the pixel's width in u given: u's own derivative jumps where the phase wraps
float linesW(float u, float w, float fw) {
  float f = abs(fract(u) - 0.5) * 2.0;
  float aa = max(fw * 2.0, 1e-4);
  return clamp((w - f) / aa + 0.5, 0.0, 1.0) * clamp(w / aa, 0.0, 1.0);
}

// Adam's ink coverage (x) and how near the burin's cutting edge it is (y), at a point in his own CSS px.
// The lines follow the form (docs/EDIT-1.md, fix 1): rings of equal distance from the shoulder, measured
// inside the arm, so they cross the forearm and bend into each finger. Stage two: the lit side opens to
// bare paper, the core shadow is cross-hatched, and the contour is drawn on the shadow side only.
vec2 adamInk(vec2 css) {
  vec2 uv = css / uAdamSize;
  vec2 st = clamp(uv, 0.0, 1.0);
  float inBox = step(0.0, uv.x) * step(0.0, uv.y) * step(uv.x, 1.0) * step(uv.y, 1.0) * uToneOk;
  vec3 t = texture2D(uTone, st).rgb;
  float dark = t.r;
  float dist = (t.b - 0.5) * uSdfCss;               // CSS px to the silhouette, positive outside
  float px1 = max(fwidth(dist), 1e-4);
  float cover = clamp(0.5 - dist / px1, 0.0, 1.0);

  // Light: a soft normal from the tone, lit from the light's position above the page
  vec2 px = 2.5 / uAdamSize;
  vec3 tx1 = texture2D(uTone, uv + vec2(px.x, 0.0)).rgb, tx0 = texture2D(uTone, uv - vec2(px.x, 0.0)).rgb;
  vec3 ty1 = texture2D(uTone, uv + vec2(0.0, px.y)).rgb, ty0 = texture2D(uTone, uv - vec2(0.0, px.y)).rgb;
  vec3 n = normalize(vec3((tx1.r - tx0.r) * 8.0, (ty1.r - ty0.r) * 8.0, 1.0));
  vec3 L = normalize(vec3(uLight - css, 0.6 * max(uAdamSize.x, uAdamSize.y)));
  float lit = clamp((dot(n, L) - L.z) * ENGRAVE_LIGHT_GAIN, -ENGRAVE_LIGHT, ENGRAVE_LIGHT);
  float d = clamp(dark * (1.0 - lit), 0.0, 1.0);
  float near = 1.0 - smoothstep(0.0, 0.16 * uAdamSize.x, distance(css, uTip * uAdamSize));
  d = clamp(d * (1.0 + 0.10 * uWarm * near), 0.0, 1.0);
  d *= mix(0.7, 1.0, clamp(uv.x / uWrist, 0.0, 1.0)); // the arm leads the eye to the hand
  d = clamp(d * ${CUT.density.toFixed(2)}, 0.0, 1.0);

  // The contour: on the side facing away from the light it is drawn, a little heavier; where the edge
  // faces the light it drops out, so the lit top of the arm meets the paper without a line
  vec2 nOut = vec2(tx1.b - tx0.b, ty1.b - ty0.b);
  nOut /= max(length(nOut), 1e-5);
  float facing = dot(nOut, normalize(uLight - css));
  float cw = uContour * mix(1.0, 1.5, smoothstep(0.0, 0.6, -facing)) * (1.0 - smoothstep(0.0, 0.25, facing));
  float contour = clamp((cw - abs(dist)) / px1 + 0.5, 0.0, 1.0) * clamp(cw * 2.0 / px1, 0.0, 1.0);

  // The flow: a line where the phase crosses zero, uRings of them per stored turn
  vec3 fl = texture2D(uFlow, st).rgb;
  vec2 cs = fl.rg * 2.0 - 1.0;
  float r2 = max(dot(cs, cs), 1e-4);
  float u = uRings * (atan(cs.y, cs.x) / 6.2831853 + 0.5);
  float dth = (abs(cs.x * dFdx(cs.y) - cs.y * dFdx(cs.x)) + abs(cs.x * dFdy(cs.y) - cs.y * dFdy(cs.x))) / r2;
  float fw = uRings * dth / 6.2831853;
  float g = fl.b;                                    // < 1 where the rings spread apart

  // The burin front, shoulder to fingertip: uneven, and each line grows down the arm
  float along = uv.x / uTip.x;
  float lead = 0.10 * hash1(floor(u)) + 0.08 * noise1(along * 7.0 + 3.1);
  float local = (uReveal * 1.3 - along - lead) / 0.14;
  float gate = clamp((local - uv.y) / 0.12, 0.0, 1.0);
  // the cutting edge: just behind the front the ink is 1.2x dense, so you see it being cut
  float edge = gate * (1.0 - gate) * 4.0 * step(uReveal, 0.999);
  d = clamp(d * (1.0 + 0.2 * edge), 0.0, 1.0);

  // Width swells with the tone, from 0.2 to 0.55 of the spacing; only on the very lightest part of the
  // lit side does it taper to nothing, so the highlights are bare paper. Times the spread, so a line keeps its pixel width where the rings fan
  // out; where they fan out far a half-period line fills the gap.
  float light = 1.0 - d;
  float open = 1.0 - smoothstep(${CUT.paperFrom.toFixed(2)}, ${CUT.paperAbove.toFixed(2)}, light);
  // ...except along the last few px of the edge, where the lines run on, thin, and end at the edge
  open = max(open, 0.8 * (1.0 - smoothstep(${(CUT.rimPx * 0.4).toFixed(1)}, ${CUT.rimPx.toFixed(1)}, -dist)));
  // the ink loupe (hover, fine pointers): under the cursor the lines swell to full depth and the lit side
  // fills back in with lines, as if the burin were pressed harder there
  float lk = uLoupe.z * (1.0 - smoothstep(${(LOUPE.radius * 0.66).toFixed(1)}, ${LOUPE.radius.toFixed(1)}, distance(css, uLoupe.xy)));
  open = max(open, lk);
  float wid = open * mix(clamp(0.10 + 0.5 * d, ${CUT.minWidth.toFixed(2)}, 0.55), 0.62, lk * 0.9) * gate;
  float ink = linesW(u, wid * g, fw);
  ink = max(ink, linesW(u + 0.5, wid * g, fw) * clamp((0.6 - g) / 0.15, 0.0, 1.0));
  // where the rings spread thinnest (the ends of the fingers) they give way to one oblique sweep
  float a3 = radians(${CUT.sweepAngle.toFixed(1)});
  float sweep = 1.0 - smoothstep(${(CUT.sweepBelow - 0.1).toFixed(2)}, ${CUT.sweepBelow.toFixed(2)}, g);
  ink = mix(ink, lines(dot(css, vec2(-sin(a3), cos(a3))) / uPeriod, wid), sweep);
  // core shadow: a second set of lines about 55 degrees across the rings
  float a2 = radians(${CUT.hatchAngle.toFixed(1)});
  float core = max(1.0 - smoothstep(${(CUT.hatchBelow - 0.04).toFixed(2)}, ${(CUT.hatchBelow + 0.06).toFixed(2)}, light), lk * 0.8);
  ink = max(ink, lines(dot(css, vec2(-sin(a2), cos(a2))) / (uPeriod * 1.1), 0.32 * core * gate));
  return vec2(max(ink * cover, contour * gate) * 0.92 * inBox, edge * inBox);
}
`;
