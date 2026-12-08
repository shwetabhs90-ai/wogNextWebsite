import { useEffect, useRef, type RefObject } from "react";
import { springFor } from "../motion";
import { ENGRAVE_GLSL, LIGHT_AT_REST, LOUPE, PAINT, SDF_RANGE, contourWidth, linePeriod, rings } from "./engrave";
import { WAVE, WAVE_GLSL, onWave, setWaveUniforms, waveNow } from "./wave";
import { adamPose, onReach, reachNow } from "./reach";

/**
 * The hands band as ONE WebGL canvas (docs/HERO-STORYBOARD.md, v2 decisions): Adam's engraving, the
 * machine's ink grid mosaic, the X-ray film as a texture, and the meeting's displacement wave. It
 * multiplies onto the paper colour in the shader, so the film never shows a box edge, and it is
 * transparent wherever nothing is drawn, so the words around it are never covered.
 *
 * The hands keep their places in the page as empty boxes (Adam's inside his reach transform, the
 * film's inside its own); this canvas reads their geometry every frame and draws into it.
 *
 * Adam: copperplate lines from a baked tone texture (scripts/engrave-bake.py), engraved in by a burin
 * front from the shoulder to the fingertip; the pointer moves the light on a spring.
 * The machine: a grid of ink cells (alphas 0.05 to 0.42, no red) settles from the wrist to the
 * fingertip into the film's first frame, then the video plays through the same surface.
 */
type Props = {
  adam: RefObject<HTMLElement | null>; // Adam's box (inside .hand-reach)
  film: RefObject<HTMLElement | null>; // the film's box
  video: RefObject<HTMLVideoElement | null>;
  tone: string;
  flow: string; // the baked flow texture: the direction Adam's lines run (engrave-bake.py)
  colour?: string; // the fresco's colour cut-out, revealed under the cursor (fine pointers)
  toneSize: { width: number; height: number };
  tip: { x: number; y: number }; // Adam's fingertip, shares of his picture
  wrist: number; // Adam's wrist x, share of his picture
  poster?: string; // the film's first frame, until the video has one
  mask?: string; // the film's blurred silhouette: where the generation's churn may appear
  reveal: { on: boolean; ms: number; instant: boolean }; // Adam's engrave-in
  generate: { on: boolean; ms: number; instant: boolean }; // the machine's mosaic, on its own clock
  warm: { on: boolean; ms: number };
  /** Keep showing the frame already drawn (the video may seek ahead while the hand settles) */
  hold: boolean;
  /** The meeting has played: the cursor may now lean the hands and spark in the gap */
  interactive: boolean;
  onReady?: () => void;
};


const VERT = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

/**
 * The film's levels, measured on its frames: the scratch lines sit at about 4 % ink and the densest
 * metal at about 75 %. Shared by the shader and the still poster's SVG filter (filmLevelsTable).
 */
export const FILM_LEVELS = { black: 0.05, dense: 0.75, ink: 0.8, gamma: 0.7, sharpen: 0.9 };

/** The same curve as a feComponentTransfer table (colour in, colour out), for the still poster. */
export function filmLevelsTable(n = 33) {
  const { black, dense, ink, gamma } = FILM_LEVELS;
  return Array.from({ length: n }, (_, i) => {
    const x = Math.min(1, Math.max(0, (1 - i / (n - 1) - black) / (dense - black)));
    return (1 - ink * Math.pow(x, gamma)).toFixed(4);
  }).join(" ");
}

/** The page's paper grain (scripts/paper-grain.py; tokens.css lays it at the same size) */
const GRAIN_URL = "/media/paper-grain.webp";
const GRAIN_CSS_PX = 256;

const FRAG = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 uSize;      // the canvas, CSS px
uniform float uDpr;
uniform vec3 uInk;
uniform vec3 uPaper;
uniform vec3 uSignal;
// Adam
uniform mat3 uAdamInv;   // canvas CSS px -> Adam's own CSS px (through his reach); the rest in ENGRAVE_GLSL
// The machine
uniform sampler2D uFilm;
uniform sampler2D uMask;   // the X-ray's blurred silhouette (scripts/film-mask.py): where the churn may be
uniform float uMaskOk;
uniform float uLean;       // px the fingertips lean toward the gap (the arms follow less)
uniform sampler2D uColour; // the fresco's colour cut-out, for the window under the cursor (straight alpha)
uniform float uColourOk;
uniform float uNeg;        // the X-ray negative (EE2): the sheet is a dark plate, the film prints light
uniform float uLeanA;      // px Adam's index alone lifts toward the gap: hovering his arm, he is ready to reach
uniform vec2 uArc[10];     // the spark between the fingertips, as a jagged line, in canvas CSS px
uniform float uArcA;
uniform float uFilmOk;
uniform vec4 uFilmRect;  // in canvas CSS px
uniform float uGen;      // 0 -> 1: the mosaic settling into the first frame
uniform float uTime;
uniform float uRobotWrist; // share of the film's width
uniform float uRobotTip;
${WAVE_GLSL}

float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
#define ENGRAVE_LIGHT 0.35
#define ENGRAVE_LIGHT_GAIN 6.0
${ENGRAVE_GLSL}


// Levels on the film (docs/EDIT-1.md, fix 2): its scratch lines and paper noise (under ${FILM_LEVELS.black * 100} % ink) turn
// to paper, its densest metal (${FILM_LEVELS.dense * 100} %) reaches ${FILM_LEVELS.ink * 100} % ink, and the mid-tones lift, so the
// X-ray hand weighs what Adam's ink does
vec3 levels(vec3 c) {
  vec3 x = clamp((1.0 - c - ${FILM_LEVELS.black.toFixed(3)}) / ${(FILM_LEVELS.dense - FILM_LEVELS.black).toFixed(3)}, 0.0, 1.0);
  return 1.0 - ${FILM_LEVELS.ink.toFixed(3)} * pow(x, vec3(${FILM_LEVELS.gamma.toFixed(3)}));
}

// The film as drawn: its grey sharpened (an unsharp mask a CSS px wide, so the plates keep crisp edges
// and their soft halos don't turn to mud under the levels), then levelled; its red tendon taken out
// first and laid back on as the signal red, a little wider, so it reads to the fingertip at any size.
float redOf(vec3 c) { return clamp((c.r - max(c.g, c.b)) * 4.0, 0.0, 1.0); }
vec3 film(vec2 uv, vec2 px, float lit) {
  vec3 c = texture2D(uFilm, clamp(uv, 0.0, 1.0)).rgb;
  vec3 n = texture2D(uFilm, clamp(uv + vec2(px.x, 0.0), 0.0, 1.0)).rgb;
  vec3 s = texture2D(uFilm, clamp(uv - vec2(px.x, 0.0), 0.0, 1.0)).rgb;
  vec3 e = texture2D(uFilm, clamp(uv + vec2(0.0, px.y), 0.0, 1.0)).rgb;
  vec3 w = texture2D(uFilm, clamp(uv - vec2(0.0, px.y), 0.0, 1.0)).rgb;
  float red = max(redOf(c), 0.7 * max(max(redOf(n), redOf(s)), max(redOf(e), redOf(w))));
  if (lit > 0.01) {
    // met: the tendon is lit, a soft glow around it (3 CSS px out)
    vec2 q = px * 3.0;
    float halo = max(max(redOf(texture2D(uFilm, clamp(uv + vec2(q.x, 0.0), 0.0, 1.0)).rgb), redOf(texture2D(uFilm, clamp(uv - vec2(q.x, 0.0), 0.0, 1.0)).rgb)),
                     max(redOf(texture2D(uFilm, clamp(uv + vec2(0.0, q.y), 0.0, 1.0)).rgb), redOf(texture2D(uFilm, clamp(uv - vec2(0.0, q.y), 0.0, 1.0)).rgb)));
    red = max(red, 0.45 * halo * lit);
  }
  // grey: the darkest channel, so the red reads as paper here and comes back below
  float g = max(max(c.r, c.g), c.b);
  float blur = 0.25 * (max(max(n.r, n.g), n.b) + max(max(s.r, s.g), s.b) + max(max(e.r, e.g), e.b) + max(max(w.r, w.g), w.b));
  g = clamp(g + ${FILM_LEVELS.sharpen.toFixed(2)} * (g - blur), 0.0, 1.0);
  g = mix(g, 1.0, red); // under the tendon, paper: it is printed in red alone, never on a dark core
  vec3 grey = levels(vec3(g));
  // (a multiply factor against light paper: on the negative's dark plate it is printed light, in scene())
  vec3 light = uNeg > 0.5 ? vec3(0.953, 0.949, 0.933) : uPaper;
  return mix(grey, grey * uSignal / light, red);
}

// The machine as a multiply factor on the paper (1 = no change). It is generated like a diffusion
// model's previews (uGen over 20 beats): fine ink grain clustered on the hand's blurred silhouette
// denoises coarse to fine, from a blurred cloud through the hand's blurred structure into the frame,
// sweeping from the wrist to the fingertip. Behind the meeting's wave front it is met: its tendon lit,
// and a negative flash (dark body, bright lines) that trails the front and fades behind it.
vec3 machine(vec2 css, float behind, float flash) {
  vec2 rel = css - uFilmRect.xy;
  // the lean: the fingertip end moves toward the gap most, the arm less
  rel.x += uLean * pow(clamp(1.0 - rel.x / uFilmRect.z / 0.6, 0.0, 1.0), 2.0);
  vec2 uv = rel / uFilmRect.zw;
  float inBox = step(0.0, uv.x) * step(0.0, uv.y) * step(uv.x, 1.0) * step(uv.y, 1.0) * uFilmOk * step(0.0001, uGen);
  vec3 V = film(uv, 1.0 / uFilmRect.zw, behind);
  vec3 mk = uMaskOk > 0.5 ? texture2D(uMask, clamp(uv, 0.0, 1.0)).rgb : vec3(1.0);
  float inkV = 1.0 - min(V.r, min(V.g, V.b));
  vec3 m;
  if (uGen >= 1.0) {
    m = V;
    // hot: the hand itself turns dark (its 8 px blurred structure, so the shape stays a hand) with its
    // own lines bright, like a negative, then back
    float body = smoothstep(0.08, 0.55, mk.g);
    vec3 hot = mix(vec3(1.0), uNeg > 0.5 ? vec3(0.075) : uInk / uPaper, body * 0.9);
    hot = mix(hot, vec3(1.0), clamp(inkV * 2.2, 0.0, 1.0) * body);
    m = mix(m, hot, flash);
  } else {
    float along = clamp((uRobotWrist - uv.x) / (uRobotWrist - uRobotTip), 0.0, 1.0);
    float t = clamp((uGen * 1.4 - 0.1 - along * 0.4) / 0.9, 0.0, 1.0);   // this point's own progress
    float fine = 1.0 - dot(V, vec3(0.299, 0.587, 0.114));
    // from a hand-shaped haze (mk.b: the hand's ink blurred about 15 CSS px), through its 8 px structure,
    // to the frame itself: never the film's rectangle
    float est = t < 0.5 ? mix(mk.b * 0.5, mk.g * 0.75, t / 0.5) : mix(mk.g * 0.75, fine, (t - 0.5) / 0.5);
    // the noise: 1.5 px grain redrawn about 12 times a second, inside the haze, fading as it sharpens
    float n = hash2(floor(css / 1.5) + floor(uTime * 12.0) * 0.371) - 0.5;
    float grain = n * 1.3 * (1.0 - t) * smoothstep(0.06, 0.5, mk.b);
    // and no straight edge ever: the box's own edges feather out over 72 px, wider than the haze
    float edgePx = min(min(rel.x, rel.y), min(uFilmRect.z - rel.x, uFilmRect.w - rel.y));
    float a = clamp(est + grain, 0.0, 1.0) * mix(0.5, 1.0, t * t) * smoothstep(0.0, 0.08, uGen) * smoothstep(0.0, 72.0, edgePx);
    m = mix(mix(vec3(1.0), uNeg > 0.5 ? vec3(0.075) : uInk / uPaper, a), V, smoothstep(0.82, 1.0, t));
  }
  return mix(vec3(1.0), m, inBox);
}

// The spark between the fingertips: a fine jagged 1 px line, as coverage
float arc(vec2 p, float px1) {
  if (uArcA <= 0.0) return 0.0;
  float d = 1e4;
  for (int i = 0; i < 9; i++) {
    vec2 a = uArc[i], b = uArc[i + 1];
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
    d = min(d, length(pa - ba * h));
  }
  return clamp((0.5 - d) / px1 + 0.5, 0.0, 1.0) * uArcA;
}

// Paper: the page's own grain tile (scripts/paper-grain.py; base.css lays it in the hero as a mask over ink at
// --grain-opacity), the same sheet. The page draws it under the canvas; the canvas draws it only where the wave
// displaces the hero (gCover), and there it covers the page's grain instead of adding to it. uGrainOp is the
// opacity, 0 until the tile is on the GPU.
uniform sampler2D uGrain;
uniform float uGrainOp;
float gCover;
float paper(vec2 p) {
  return texture2D(uGrain, p / ${GRAIN_CSS_PX.toFixed(1)}).a * uGrainOp;
}

// The whole canvas at a point: the paper's grain, both hands, the met state behind the wave's front.
// css is where to look (displaced by the wave), at is the pixel itself. Premultiplied over the paper.
vec4 scene(vec2 css, vec2 at) {
  // the hands, only where their boxes are (the rest of the hero is paper)
  vec2 local = (uAdamInv * vec3(css, 1.0)).xy;
  // the lean: his fingertip moves toward the gap most, his arm less
  float alongA = clamp(local.x / (uTip.x * uAdamSize.x), 0.0, 1.0);
  local.x -= (uLean + uLeanA) * pow(alongA, 3.0);
  vec2 adam = vec2(0.0);
  gPaint = 0.0;
  if (local.x > -2.0 && local.y > -2.0 && local.x < uAdamSize.x + 2.0 && local.y < uAdamSize.y + 2.0) adam = adamInk(local);
  // the painted arm (hover): Michelangelo's paint wherever adamInk says it has come (gPaint), graded for skin
  // (scripts/fresco-grade.py), lifted a little to sit on the paper, and a little of the pointer's light on it
  float rk = gPaint;
  vec4 fresco = vec4(0.0);
  if (rk > 0.001 && uColourOk > 0.5) fresco = texture2D(uColour, clamp(local / uAdamSize, 0.0, 1.0));
  float a = adam.x;
  float pa = fresco.a * rk;
  float glow = 1.0 + ${PAINT.glow.toFixed(2)} * uLoupe.z * (1.0 - smoothstep(0.0, ${PAINT.glowPx.toFixed(1)}, distance(local, uLoupe.xy)));
  vec3 paint = mix(fresco.rgb / max(fresco.a, 1e-3), vec3(1.0), 0.06) * glow * uPaper;
  float behind = waveBehind(at);
  float flash = waveFlash(at);
  vec3 m = vec3(1.0);
  if (css.x > uFilmRect.x - 2.0 && css.y > uFilmRect.y - 2.0 && css.x < uFilmRect.x + uFilmRect.z + 2.0 && css.y < uFilmRect.y + uFilmRect.w + 2.0) m = machine(css, behind, flash);
  // the burin's cutting edge glows warm; behind the front Adam's ink warms, fading behind it
  vec3 inkNow = mix(uInk, uSignal, max(0.35 * adam.y, 0.4 * flash));
  vec3 filmT = uPaper * m;                         // the film multiplied onto the paper
  if (uNeg > 0.5) {
    // on the dark plate the film's ink prints light, like bone on a radiograph; its red stays red
    vec3 mm = clamp(m, 0.0, 1.0);
    float red = clamp(mm.r - max(mm.g, mm.b), 0.0, 1.0);
    filmT = mix(mix(uPaper, uInk, 1.0 - dot(mm, vec3(0.299, 0.587, 0.114))), uSignal, red);
    paint = paint / uPaper;                        // the fresco in its own colour, not multiplied into the dark
  }
  vec3 target = mix(filmT, paint, pa);             // the fresco under the cursor
  target = mix(target, inkNow, a);                // the engraving on top
  // the canvas covers the page wherever it draws, and inside the wave (gCover); there it carries the paper's grain
  // itself, displaced with everything else, in the share it covers, so the grain is never doubled or missing
  float alpha = max(max(max(a, gCover), pa), clamp((1.0 - min(m.r, min(m.g, m.b))) * 40.0, 0.0, 1.0));
  target = mix(target, uInk, paper(css) * alpha);
  return vec4(target - uPaper * (1.0 - alpha), alpha);
}

// Lays a colour over a premultiplied value at a coverage
vec4 over(vec4 c, vec3 colour, float k) {
  vec3 t = c.rgb + uPaper * (1.0 - c.a);           // what it shows over the paper
  t = mix(t, colour, k);
  float a = max(c.a, k);
  return vec4(t - uPaper * (1.0 - a), a);
}

void main() {
  vec2 at = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 css = at - waveShift(at); // the meeting's wave refracts the canvas, never the words
  float px1 = max(fwidth(at.x), 1e-4);
  float sm = waveSmear(at);
  gCover = smoothstep(0.15, 0.8, length(at - css) + 0.25 * sm);
  vec4 col;
  if (sm > 0.25) {
    // inside the swell the page is smeared along the wave's travel, and its channels part: red leads, blue
    // trails. Colour shows only where the band crosses an edge; over paper the channels agree.
    vec2 n = waveDir(at) * sm;
    vec4 t0 = scene(css - n, at), t1 = scene(css - 0.5 * n, at), t2 = scene(css, at), t3 = scene(css + 0.5 * n, at), t4 = scene(css + n, at);
    col = (t0 + t1 + t2 + t3 + t4) * 0.2;
    // each channel's samples lean with the travel by a share (WAVE.split): red ahead, blue behind
    float L = ${WAVE.split.toFixed(2)};
    col.r = mix(col.r, 0.1 * t1.r + 0.2 * t2.r + 0.3 * t3.r + 0.4 * t4.r, L);
    col.b = mix(col.b, 0.4 * t0.b + 0.3 * t1.b + 0.2 * t2.b + 0.1 * t3.b, L);
  } else {
    col = scene(css, at);
  }
  // the swell's faint light over the paper (its colour comes only from the channels above)
  col = over(col, vec3(1.0), waveLight(at));
  col = over(col, uSignal, arc(at, px1));          // the spark in the gap
  gl_FragColor = col;
}`;

const hexToRgb = (hex: string, fallback: number[]) => {
  const h = hex.trim();
  return /^#[0-9a-f]{6}$/i.test(h) ? [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) : fallback;
};

/* The payoff and the cursor (docs/HERO-STORYBOARD.md: the cursor is the bridge) */
const PAYOFF = {
  leanPx: 10, // how far each fingertip leans toward the gap at most
  minGap: 14, // px the fingertips always keep between them, room for the spark
  leanReach: 360, // px: the cursor's horizontal reach from the gap
  sparkReach: 40, // px: the cursor in the gap
  sparkFadeMs: 2 * 125,
  crackleGap: 24, // px: before contact, the spark starts crackling as the gap closes past this (v3.1)
  ctaLeanPx: 5, // E1: hovering or focusing the call to action leans the fingertips this far toward each other
  hoverLiftPx: 3, // hovering his arm, his index lifts this far toward the gap
  afterDragMs: 300, // after a drag ends, the cursor waits this long before it leans or sparks
};

type Clock = { prog: number; from: number; to: number; at: number; ms: number };
const newClock = (): Clock => ({ prog: 0, from: 0, to: 0, at: 0, ms: 0 });
/** Advances a 0 → 1 clock with an out-curve; returns how far through its run it is (1 when done). */
const tick = (c: Clock, now: number) => {
  const p = c.ms ? Math.min(1, (now - c.at) / c.ms) : 1;
  c.prog = c.from + (c.to - c.from) * (1 - Math.pow(1 - p, 3));
  return p;
};
/** Sends a clock to on (1) or off (0), over ms, or at once */
const steer = (c: Clock, on: boolean, ms: number, instant: boolean) => {
  const to = on ? 1 : 0;
  if (c.to === to && c.ms) return false;
  c.from = instant || !on ? to : c.prog;
  c.to = to;
  c.at = performance.now();
  c.ms = instant || !on ? 1 : ms;
  if (!on) c.prog = 0;
  return true;
};

export function HandsCanvas({ adam, film, video, tone, flow, colour, toneSize, tip, wrist, poster, mask, reveal, generate, warm, hold, interactive, onReady }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engraveClock = useRef(newClock());
  const genClock = useRef(newClock());
  const state = useRef({ warmAt: -1e9, warmMs: 1 });
  const kick = useRef<() => void>(() => {});
  const ready = useRef(onReady);
  ready.current = onReady;
  const holding = useRef(hold);
  holding.current = hold;
  const live = useRef(interactive);
  live.current = interactive;

  useEffect(() => {
    const el = canvas.current;
    const band = el?.parentElement; // the hero: the canvas lies behind all of it, under the words
    if (!el || !band) return;
    const gl = el.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl || !gl.getExtension("OES_standard_derivatives")) {
      ready.current?.();
      return;
    }
    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (import.meta.env.DEV && !gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      ready.current?.();
      return;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const U = {
      size: u("uSize"), dpr: u("uDpr"), ink: u("uInk"), paper: u("uPaper"), signal: u("uSignal"),
      tone: u("uTone"), toneOk: u("uToneOk"), adamInv: u("uAdamInv"), adamSize: u("uAdamSize"), light: u("uLight"),
      reveal: u("uReveal"), warm: u("uWarm"), tip: u("uTip"), wrist: u("uWrist"), rings: u("uRings"), period: u("uPeriod"), flowTex: u("uFlow"), sdf: u("uSdfCss"),
      contour: u("uContour"), mask: u("uMask"), maskOk: u("uMaskOk"),
      lean: u("uLean"), leanA: u("uLeanA"), loupe: u("uLoupe"), paint: u("uPaint"), colour: u("uColour"), colourOk: u("uColourOk"), grain: u("uGrain"), grainOp: u("uGrainOp"), neg: u("uNeg"), arc: u("uArc"), arcA: u("uArcA"), film: u("uFilm"), filmOk: u("uFilmOk"), filmRect: u("uFilmRect"), gen: u("uGen"),
      time: u("uTime"), robotWrist: u("uRobotWrist"), robotTip: u("uRobotTip"), wave: u("uWave"), wave2: u("uWave2"), wave3: u("uWave3"),
    };
    const css = getComputedStyle(film.current?.closest(".creation-in") ?? band); // the hands' own measurements
    let grainOp = 0.03; // --grain-opacity, read with the colours (the negative changes it)
    // the sheet's colours, read again when the X-ray negative swaps them (negative.ts)
    const colours = () => {
      const ink = hexToRgb(css.getPropertyValue("--ink"), [0.07, 0.08, 0.09]);
      const paper = hexToRgb(css.getPropertyValue("--paper"), [0.95, 0.95, 0.93]);
      grainOp = parseFloat(css.getPropertyValue("--grain-opacity")) || 0.03;
      gl.useProgram(prog);
      gl.uniform3f(U.ink, ink[0], ink[1], ink[2]);
      gl.uniform3f(U.paper, paper[0], paper[1], paper[2]);
      gl.uniform1f(U.neg, document.documentElement.hasAttribute("data-negative") ? 1 : 0);
    };
    colours();
    const signal = hexToRgb(css.getPropertyValue("--signal"), [0.82, 0.22, 0.1]);
    gl.uniform3f(U.signal, signal[0], signal[1], signal[2]);
    gl.uniform2f(U.tip, tip.x, tip.y);
    gl.uniform1f(U.wrist, wrist);
    gl.uniform1f(U.robotTip, parseFloat(css.getPropertyValue("--robot-tip-x")) || 0.03);
    gl.uniform1f(U.robotWrist, (parseFloat(css.getPropertyValue("--robot-tip-x")) || 0.03) + (parseFloat(css.getPropertyValue("--robot-hand")) || 0.42));
    gl.uniform1i(U.tone, 0);
    gl.uniform1i(U.film, 1);
    gl.uniform1i(U.mask, 2);
    gl.uniform1i(U.flowTex, 3);
    gl.uniform1i(U.colour, 4);
    gl.uniform1i(U.grain, 5);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const makeTex = (unit: number) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    const toneTex = makeTex(0);
    const filmTex = makeTex(1);
    const maskTex = makeTex(2);
    const flowTex = makeTex(3);
    const colourTex = makeTex(4);
    // The paper's grain: the page's own tile (already fetched by its stylesheet), repeated
    const grainTex = makeTex(5);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    let grainOk = false;
    const gi = new Image();
    gi.decoding = "async";
    gi.onload = () => {
      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D, grainTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.ALPHA, gl.ALPHA, gl.UNSIGNED_BYTE, gi);
      grainOk = true;
    };
    gi.src = GRAIN_URL;
    // The fresco's colour, for the window under the cursor: loaded only once a fine pointer moves over the
    // hero, so it never weighs on the first paint
    let colourOk = false;
    let colourAsked = false;
    const askColour = () => {
      if (colourAsked || !colour) return;
      colourAsked = true;
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        gl.activeTexture(gl.TEXTURE4);
        gl.bindTexture(gl.TEXTURE_2D, colourTex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); // no dark fringe where the cut-out's edge filters
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        colourOk = true;
        go();
      };
      img.src = colour;
    };
    let maskOk = false;
    if (mask) {
      const mi = new Image();
      mi.decoding = "async";
      mi.onload = () => {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, maskTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, mi);
        maskOk = true;
        go();
      };
      mi.src = mask;
    }
    let toneOk = false;
    let filmOk = false;
    let told = false;
    const hasVideo = Boolean(video.current);
    const needFilm = Boolean(poster || hasVideo);
    // The clock waits until both textures are on the GPU, the video's first frame included, so no upload
    // lands inside the animation.
    const tell = () => {
      if (!told && toneOk && (filmOk || !needFilm)) {
        told = true;
        ready.current?.();
      }
    };
    const upload = (unit: number, tex: WebGLTexture | null, src: TexImageSource) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    };
    // Adam needs both his textures, the tone and the flow, before he is drawn
    let adamWait = 2;
    const shape: { data: Uint8ClampedArray | null; w: number; h: number } = { data: null, w: 0, h: 0 };
    /** Is a point in his own CSS px on (or within 12 texture px of) his silhouette? (B: the signed distance) */
    const texel = (x: number, y: number, w: number, h: number) =>
      !shape.data || x < 0 || y < 0 || x >= w || y >= h ? -1 : (Math.floor((y / h) * shape.h) * shape.w + Math.floor((x / w) * shape.w)) * 4;
    /** within `px` texels of his silhouette (B: 0.5 + distance / 48, positive outside) */
    const onAdam = (x: number, y: number, w: number, h: number, px = 12) => {
      const i = texel(x, y, w, h);
      return i >= 0 && shape.data![i + 2] < (0.5 + px / (2 * SDF_RANGE)) * 255;
    };
    /** his geodesic distance from the shoulder at a point, 0..1 (G) */
    const geoAt = (x: number, y: number, w: number, h: number) => {
      const i = texel(x, y, w, h);
      return i >= 0 ? shape.data![i + 1] / 255 : 0.5;
    };
    const adamTex = (src: string, unit: number, tex: WebGLTexture | null) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        upload(unit, tex, img);
        if (unit === 0) {
          // his silhouette, kept on the CPU once, so the loupe knows when the cursor is on him
          const cv = document.createElement("canvas");
          cv.width = img.naturalWidth;
          cv.height = img.naturalHeight;
          const cx = cv.getContext("2d", { willReadFrequently: true });
          if (cx) {
            cx.drawImage(img, 0, 0);
            shape.data = cx.getImageData(0, 0, cv.width, cv.height).data;
            shape.w = cv.width;
            shape.h = cv.height;
          }
        }
        if (--adamWait === 0) {
          toneOk = true;
          tell();
          go();
        }
      };
      img.onerror = () => {
        toneOk = true; // nothing to wait for
        tell();
      };
      img.src = src;
    };
    adamTex(tone, 0, toneTex);
    adamTex(flow, 3, flowTex);
    let lastVideoTime = -1;
    let videoSize = "";
    // The first video frame allocates the texture (the costly upload); later frames reuse it.
    const uploadVideo = (v: HTMLVideoElement) => {
      const size = `${v.videoWidth}x${v.videoHeight}`;
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, filmTex);
      if (size === videoSize) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGB, gl.UNSIGNED_BYTE, v);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v);
      videoSize = size;
      lastVideoTime = v.currentTime;
    };
    const freshFilm = () => {
      const v = video.current;
      if (!v || v.readyState < 2 || v.currentTime === lastVideoTime) return;
      if (filmOk && holding.current) return; // keep frame 0 while the video seeks ahead
      uploadVideo(v);
      filmOk = true;
      tell();
    };
    // Before the clock: the video's frame 0 goes up once, inside the gate
    const firstFrame = () => {
      const v = video.current;
      if (!v || filmOk) return;
      uploadVideo(v);
      filmOk = true;
      tell();
      go();
    };
    const v0 = video.current;
    if (v0) {
      if (v0.readyState >= 2) firstFrame();
      else v0.addEventListener("loadeddata", firstFrame, { once: true });
    }
    // The poster stands in only when there is no video
    if (poster && !hasVideo) {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (!filmOk) {
          upload(1, filmTex, img);
          filmOk = true;
          tell();
        }
        go();
      };
      img.onerror = () => {
        // no first frame: don't hold the clock for it
        if (!told && toneOk) {
          told = true;
          ready.current?.();
        }
      };
      img.src = poster;
    }

    // Geometry, read from the page every frame: the canvas covers the band across the page's width and
    // down to wherever Adam's arm reaches; Adam is mapped through his reach; the film by its box.
    let dpr = 1;
    let cw = 0;
    let ch = 0;
    const place = () => {
      const b = band.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cw = b.width;
      ch = b.height;
      el.width = Math.round(cw * dpr);
      el.height = Math.round(ch * dpr);
      go();
    };
    // Adam is mapped through his pose at the reach now (reach.ts): one number, no transform read back
    const adamMap = (c: DOMRect) => {
      const box = adam.current?.parentElement?.parentElement; // .hand-scroll: his box at the contact pose
      const bandEl = box?.parentElement?.parentElement; // .creation-in
      if (!box || !bandEl) return null;
      const r = box.getBoundingClientRect();
      const ox = 0.746 * r.width; // his wrist: .hand-reach's transform origin in hero.css
      const oy = 0.17 * r.height;
      const fwd = adamPose(reachNow(), bandEl.clientWidth);
      const inv = fwd.inverse();
      // local = o + inv · (css + c − r − o)
      const sx = c.left - r.left - ox;
      const sy = c.top - r.top - oy;
      const tx = inv.a * sx + inv.c * sy + inv.e + ox;
      const ty = inv.b * sx + inv.d * sy + inv.f + oy;
      // and his fingertip, carried through the pose, in canvas px
      const tp = fwd.transformPoint(new DOMPoint(tip.x * r.width - ox, tip.y * r.height - oy));
      return {
        m: [inv.a, inv.b, 0, inv.c, inv.d, 0, tx, ty, 1],
        w: r.width,
        h: r.height,
        tip: { x: r.left - c.left + ox + tp.x, y: r.top - c.top + oy + tp.y },
      };
    };
    // The robot's fingertip, in canvas px: at its reach once the film plays, at rest before
    const robotTip = (c: DOMRect, f: DOMRect) => {
      const v = video.current;
      const playing = Boolean(v && (!v.paused || v.currentTime > 1)); // answered: playing, or held near the tip
      const k = (n: string) => parseFloat(css.getPropertyValue(n));
      return {
        x: f.left - c.left + k(playing ? "--robot-reach-x" : "--robot-tip-x") * f.width,
        y: f.top - c.top + k(playing ? "--robot-reach-y" : "--robot-tip-y") * f.height,
      };
    };

    // The light rides the page's spring toward the pointer; at rest it is above Adam's top-left.
    const spring = springFor(8 * 125);
    const light = { x: 0, y: 0, vx: 0, vy: 0, gx: 0, gy: 0, last: 0, init: false };
    // The cursor as the bridge: it leans the hands toward the gap (on the page spring) and, in the gap,
    // sparks between the fingertips
    const pointer = { x: -1e4, y: -1e4, on: false, holdUntil: 0 };
    const lean = { x: 0, v: 0 };
    // hovering his arm (fine pointers): the ink loupe follows the cursor, and his index lifts a little
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const loupe = { x: 0, y: 0, vx: 0, vy: 0, a: 0, on: false, init: false };
    // the painted arm: 0 engraved, 1 painted (spreading from d0 since t0), 2 being re-engraved
    const paint = { mode: 0, d0: 0.5, t0: 0, off: 0, block: false };
    if (import.meta.env.DEV) (window as unknown as { __paint: unknown }).__paint = paint; // for the proofs
    const leanA = { x: 0, v: 0 };
    // E1: hovering or focusing the hero's call to action leans both fingertips toward each other
    const cta = { on: false };
    const spark = { a: 0, frame: 0, pts: new Float32Array(20) };
    let frame = 0;
    let visible = true;
    let cancelled = false;
    const t0 = performance.now();
    const draw = (now: number) => {
      frame = 0;
      if (cancelled || !cw) return;
      const s = state.current;
      const pe = tick(engraveClock.current, now);
      const pg = tick(genClock.current, now);
      const p = Math.min(pe, pg);
      const wt = (now - s.warmAt) / s.warmMs;
      const warmV = wt < 0 || wt > 1 ? 0 : Math.min(1, wt * 5, (1 - wt) * 2);
      freshFilm();
      const wv0 = waveNow(now);
      const c = el.getBoundingClientRect();
      const map = adamMap(c);
      const f = film.current?.getBoundingClientRect();
      if (map && !light.init) {
        light.x = light.gx = LIGHT_AT_REST.x * map.w;
        light.y = light.gy = LIGHT_AT_REST.y * map.h;
        light.init = true;
      }
      const dt = light.last ? Math.min((now - light.last) / 1000, 1 / 30) : 1 / 60;
      light.last = now;
      for (let i = 0; i < 4; i++) {
        light.vx += ((light.gx - light.x) * spring.k - light.vx * spring.c) * (dt / 4);
        light.vy += ((light.gy - light.y) * spring.k - light.vy * spring.c) * (dt / 4);
        light.x += light.vx * (dt / 4);
        light.y += light.vy * (dt / 4);
      }
      const settled = Math.hypot(light.gx - light.x, light.gy - light.y) < 0.5 && Math.hypot(light.vx, light.vy) < 0.5;
      gl.viewport(0, 0, el.width, el.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.size, cw, ch);
      gl.uniform1f(U.dpr, dpr);
      if (map) {
        gl.uniformMatrix3fv(U.adamInv, false, map.m);
        gl.uniform2f(U.adamSize, map.w, map.h);
        gl.uniform1f(U.rings, rings(map.w, toneSize.width));
        gl.uniform1f(U.period, linePeriod(map.w, toneSize.width));
        gl.uniform1f(U.contour, contourWidth(map.w));
        gl.uniform1f(U.sdf, (2 * SDF_RANGE * map.w) / toneSize.width);
      }
      gl.uniform1f(U.toneOk, toneOk && map ? 1 : 0);
      gl.uniform2f(U.light, light.x, light.y);
      gl.uniform1f(U.reveal, engraveClock.current.prog);
      gl.uniform1f(U.warm, warmV);
      gl.uniform1f(U.filmOk, filmOk && f ? 1 : 0);
      gl.uniform1f(U.maskOk, maskOk ? 1 : 0);
      if (f) gl.uniform4f(U.filmRect, f.left - c.left, f.top - c.top, f.width, f.height);
      // the generation is linear in time, so each of its stages (noise, blur, sharp) gets its share
      gl.uniform1f(U.gen, genClock.current.ms > 1 && pg < 1 ? pg : genClock.current.prog);
      // The cursor: lean and spark, only once the meeting has played (interactive) on a fine pointer
      let tips: { a: { x: number; y: number }; r: { x: number; y: number } } | null = null;
      if (map && f) tips = { a: map.tip, r: robotTip(c, f) };
      let leanGoal = 0;
      let inGap = false;
      // before contact, the spark crackles once the closing gap is under 24 px, brighter as it shrinks
      const met = wv0.firedAt > 0 || wv0.r >= 1e5;
      const gapNow = tips ? Math.hypot(tips.r.x - tips.a.x, tips.r.y - tips.a.y) : 1e4;
      const crackle = !met && tips ? Math.max(0, 1 - gapNow / PAYOFF.crackleGap) : 0;
      if (tips && live.current && pointer.on && now > pointer.holdUntil) {
        const gx = (tips.a.x + tips.r.x) / 2;
        const gy = (tips.a.y + tips.r.y) / 2;
        const px = pointer.x - c.left;
        const py = pointer.y - c.top;
        // the fingertips lean in, but always leave room for the spark: never closer than minGap
        const room = Math.max(0, (Math.hypot(tips.r.x - tips.a.x, tips.r.y - tips.a.y) - PAYOFF.minGap) / 2);
        leanGoal = Math.min(PAYOFF.leanPx, room) * Math.pow(Math.max(0, 1 - Math.abs(px - gx) / PAYOFF.leanReach), 1.5);
        inGap = Math.hypot(px - gx, py - gy) < PAYOFF.sparkReach;
      }
      if (tips && cta.on) {
        const room = Math.max(0, (gapNow - PAYOFF.minGap) / 2);
        leanGoal = Math.max(leanGoal, Math.min(PAYOFF.ctaLeanPx, room));
      }
      // his arm under the cursor: the painted arm, the pointer's light on it and the index's lift
      let onArm = false;
      let near = false;
      let cursor = { x: 0, y: 0 };
      if (map && fine.matches && pointer.on && now > pointer.holdUntil) {
        const lx = map.m[0] * (pointer.x - c.left) + map.m[3] * (pointer.y - c.top) + map.m[6];
        const ly = map.m[1] * (pointer.x - c.left) + map.m[4] * (pointer.y - c.top) + map.m[7];
        cursor = { x: lx, y: ly };
        onArm = onAdam(lx, ly, map.w, map.h);
        near = onAdam(lx, ly, map.w, map.h, 40); // staying is looser than entering: the gaps between fingers

        if (onArm) {
          if (!loupe.init) {
            loupe.x = lx;
            loupe.y = ly;
            loupe.init = true;
          }
          for (let i = 0; i < 4; i++) {
            loupe.vx += ((lx - loupe.x) * LOUPE.k - loupe.vx * LOUPE.c) * (dt / 4);
            loupe.vy += ((ly - loupe.y) * LOUPE.k - loupe.vy * LOUPE.c) * (dt / 4);
            loupe.x += loupe.vx * (dt / 4);
            loupe.y += loupe.vy * (dt / 4);
          }
        }
      }
      loupe.a = onArm ? Math.min(1, loupe.a + dt / (LOUPE.openMs / 1000)) : Math.max(0, loupe.a - dt / (LOUPE.closeMs / 1000));
      if (loupe.a === 0) loupe.init = false;
      loupe.on = onArm;
      gl.uniform3f(U.loupe, loupe.x, loupe.y, loupe.a);
      // The painted arm: entering spreads the paint from the cursor along the arm (5 beats, ease-out);
      // leaving for 150 ms (or a drag's release) has the burin cut it back, the engrave-in front again
      if (paint.block && !near) paint.block = false;
      if (paint.mode !== 1 && onArm && colourOk && map && !paint.block) {
        paint.mode = 1;
        paint.d0 = geoAt(cursor.x, cursor.y, map.w, map.h);
        paint.t0 = now;
        paint.off = 0;
        const ec = engraveClock.current; // re-entering mid re-engrave: the lines are whole again under the new paint
        ec.prog = ec.from = ec.to = 1;
        ec.ms = 1;
      } else if (paint.mode === 1) {
        if (near && !paint.block) paint.off = 0;
        else if (!paint.off) paint.off = now;
        else if (now - paint.off > 150 || paint.block) {
          paint.mode = 2;
          const ec = engraveClock.current;
          ec.prog = ec.from = 0;
          ec.to = 1;
          ec.at = now;
          ec.ms = PAINT.reengraveMs;
        }
      } else if (paint.mode === 2 && engraveClock.current.prog >= 1) paint.mode = 0;
      const spread = paint.mode === 1 ? Math.min(1, (now - paint.t0) / PAINT.spreadMs) : 1;
      const reach = (1 - Math.pow(1 - spread, 2)) * (Math.max(paint.d0, 1 - paint.d0) + PAINT.feather); // ease-out, even enough to watch it travel
      gl.uniform4f(U.paint, paint.d0, reach, PAINT.feather, paint.mode);
      // the switch above may have just reset the burin: send its progress again, or this one frame would show
      // him fully engraved (painted -> re-engraving) or half cut (re-engraving -> painted)
      gl.uniform1f(U.reveal, engraveClock.current.prog);
      gl.uniform1f(U.colourOk, colourOk ? 1 : 0);
      gl.uniform1f(U.grainOp, grainOk ? grainOp : 0);
      for (let i = 0; i < 4; i++) {
        lean.v += ((leanGoal - lean.x) * 170 - lean.v * 26) * (dt / 4);
        lean.x += lean.v * (dt / 4);
        leanA.v += (((onArm ? PAYOFF.hoverLiftPx : 0) - leanA.x) * 170 - leanA.v * 26) * (dt / 4);
        leanA.x += leanA.v * (dt / 4);
      }
      gl.uniform1f(U.lean, lean.x);
      gl.uniform1f(U.leanA, leanA.x);
      spark.a = inGap ? 1 : Math.max(crackle * 0.8, spark.a - dt / (PAYOFF.sparkFadeMs / 1000));
      if (tips && spark.a > 0 && spark.frame++ % 4 === 0) {
        // a fine jagged line between the fingertips, redrawn every 4 frames (slow: copperplate, not a
        // Tesla coil), from just inside one fingertip to just inside the other. After contact the robot's
        // is at rest through its loop, moved by the lean as the shader moves it there (0.9 of it at the tip)
        const rest = met && f ? { x: f.left - c.left + parseFloat(css.getPropertyValue("--robot-tip-x")) * f.width, y: tips.r.y } : tips.r;
        const ax = tips.a.x + lean.x - 2, ay = tips.a.y, bx = rest.x - lean.x * 0.9 + 3, by = rest.y;
        const nx = -(by - ay), ny = bx - ax, nl = Math.hypot(nx, ny) || 1;
        const bow = (Math.random() - 0.5) * 7; // the spark arcs one way or the other each time it is redrawn
        for (let i = 0; i < 10; i++) {
          const t = i / 9;
          const j = i === 0 || i === 9 ? 0 : Math.sin(Math.PI * t) * bow + (Math.random() - 0.5) * 2.5;
          spark.pts[i * 2] = ax + (bx - ax) * t + (nx / nl) * j;
          spark.pts[i * 2 + 1] = ay + (by - ay) * t + (ny / nl) * j;
        }
      }
      gl.uniform2fv(U.arc, spark.pts);
      gl.uniform1f(U.arcA, spark.a);
      gl.uniform1f(U.time, (now - t0) / 1000);
      const wv = wv0;
      setWaveUniforms(gl, U, c, wv);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      const v = video.current;
      const leaning = Math.abs(lean.x - leanGoal) > 0.05 || Math.abs(lean.v) > 0.05 || Math.abs(leanA.x - (loupe.on ? PAYOFF.hoverLiftPx : 0)) > 0.05 || Math.abs(leanA.v) > 0.05;
      const louping =
        (loupe.on && (Math.abs(loupe.vx) + Math.abs(loupe.vy) > 0.5)) || (loupe.a > 0 && loupe.a < 1) || (paint.mode === 1 && (spread < 1 || paint.off > 0)) || paint.mode === 2;
      const moving = p < 1 || (wt >= 0 && wt <= 1) || !settled || wv.active || Boolean(v && !v.paused) || !toneOk || leaning || louping || spark.a > 0;
      if (moving && visible) frame = requestAnimationFrame(draw);
      else light.last = 0;
    };
    const go = () => {
      if (!frame && visible && !cancelled) frame = requestAnimationFrame(draw);
    };
    kick.current = go;

    const ro = new ResizeObserver(place);
    ro.observe(band);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      go();
    });
    io.observe(el);
    const hero = el.closest(".hero") ?? document.body;
    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.on = e.pointerType === "mouse" || e.pointerType === "pen";
      if (pointer.on && fine.matches) askColour();
      const map = adamMap(el.getBoundingClientRect());
      const reach = adam.current?.parentElement?.parentElement?.getBoundingClientRect();
      if (!map || !reach) return;
      // the light from above the page, toward the pointer, in Adam's own px
      light.gx = e.clientX - reach.left;
      light.gy = e.clientY - reach.top - 0.3 * map.h;
      go();
    };
    const onLeave = () => {
      pointer.on = false;
      const a = adam.current?.getBoundingClientRect();
      if (a) {
        light.gx = LIGHT_AT_REST.x * a.width;
        light.gy = LIGHT_AT_REST.y * a.height;
      }
      go();
    };
    // a drag on Adam's hand has just ended: the cursor is in the gap, but it waits before leaning or sparking
    const onUp = () => {
      pointer.holdUntil = performance.now() + PAYOFF.afterDragMs;
      if (paint.mode === 1) paint.block = true; // a drag's release re-engraves him, until the cursor leaves and comes back
      window.setTimeout(go, PAYOFF.afterDragMs + 16);
    };
    hero.addEventListener("pointermove", onMove as EventListener);
    hero.addEventListener("pointerleave", onLeave);
    hero.addEventListener("pointerup", onUp);
    const ctaEl = hero.querySelector<HTMLElement>("#hero-cta");
    const ctaOn = (e: Event) => {
      cta.on = e.type === "pointerenter" || (e.type === "focus" && (e.target as HTMLElement).matches(":focus-visible"));
      go();
    };
    const ctaEvents = ["pointerenter", "pointerleave", "focus", "blur"];
    ctaEvents.forEach((t) => ctaEl?.addEventListener(t, ctaOn));
    const offWave = onWave(go);
    const offReach = onReach(go);
    // the X-ray negative: new colours, drawn now (inside the view transition's update, where no frame comes)
    const onNegative = () => {
      colours();
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      if (visible && !cancelled) draw(performance.now());
    };
    window.addEventListener("wog:negative", onNegative);
    const v = video.current;
    v?.addEventListener("play", go);
    v?.addEventListener("seeked", go);
    v?.addEventListener("loadeddata", go);
    return () => {
      cancelled = true;
      if (frame) cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      offWave();
      offReach();
      window.removeEventListener("wog:negative", onNegative);
      hero.removeEventListener("pointermove", onMove as EventListener);
      hero.removeEventListener("pointerleave", onLeave);
      hero.removeEventListener("pointerup", onUp);
      ctaEvents.forEach((t) => ctaEl?.removeEventListener(t, ctaOn));
      v?.removeEventListener("play", go);
      v?.removeEventListener("seeked", go);
      v?.removeEventListener("loadeddata", go);
      v0?.removeEventListener("loadeddata", firstFrame);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tone, flow, poster]);

  // The engrave-in and the generation, from the hero's timeline, each on its own clock
  useEffect(() => {
    if (steer(engraveClock.current, reveal.on, reveal.ms, reveal.instant)) kick.current();
  }, [reveal.on, reveal.ms, reveal.instant]);
  useEffect(() => {
    if (steer(genClock.current, generate.on, generate.ms, generate.instant)) kick.current();
  }, [generate.on, generate.ms, generate.instant]);

  useEffect(() => {
    if (!warm.on) return;
    const s = state.current;
    s.warmAt = performance.now();
    s.warmMs = warm.ms;
    kick.current();
  }, [warm.on, warm.ms]);

  return <canvas ref={canvas} className="hands-canvas" aria-hidden="true" />;
}
