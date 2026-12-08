import { useEffect, useRef, type RefObject } from "react";
import { springFor } from "../motion";
import { WAVE_GLSL, onWave, setWaveUniforms, waveNow } from "./wave";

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
  toneSize: { width: number; height: number };
  tip: { x: number; y: number }; // Adam's fingertip, shares of his picture
  wrist: number; // Adam's wrist x, share of his picture
  poster?: string; // the film's first frame, until the video has one
  reveal: { on: boolean; ms: number; instant: boolean }; // the engrave-in and the mosaic, on one clock
  warm: { on: boolean; ms: number };
  /** Keep showing the frame already drawn (the video may seek ahead while the hand settles) */
  hold: boolean;
  onReady?: () => void;
};

/** The distance channel covers this many texture pixels each side of the silhouette (engrave-bake.py). */
const SDF_RANGE = 24;

/**
 * Line spacing in CSS px, by device pixels: fewer, bolder lines read as engraving, and 3 px at 1x is
 * grey. Under 1.5 DPR 4 px, under 2.5 3 px, else 2.5 px; a hand narrower than 560 px takes 0.75 of
 * that (never under 2 px), so it keeps enough lines to describe its form.
 */
function spacing(handWidth: number) {
  const dpr = window.devicePixelRatio || 1;
  const p = dpr < 1.5 ? 4 : dpr < 2.5 ? 3 : 2.5;
  return handWidth < 560 ? Math.max(2, p * 0.75) : p;
}

const VERT = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 uSize;      // the canvas, CSS px
uniform float uDpr;
uniform vec3 uInk;
uniform vec3 uPaper;
uniform vec3 uSignal;
// Adam
uniform sampler2D uTone;
uniform float uToneOk;
uniform mat3 uAdamInv;   // canvas CSS px -> Adam's own CSS px (through his reach)
uniform vec2 uAdamSize;
uniform vec2 uLight;     // in Adam's CSS px
uniform float uReveal;   // 0 -> 1: the engrave-in
uniform float uWarm;
uniform vec2 uTip;
uniform float uWrist;
uniform float uPeriod;
uniform float uSdfCss;
uniform float uContour;
// The machine
uniform sampler2D uFilm;
uniform float uFilmOk;
uniform vec4 uFilmRect;  // in canvas CSS px
uniform float uGen;      // 0 -> 1: the mosaic settling into the first frame
uniform float uTime;
uniform float uRobotWrist; // share of the film's width
uniform float uRobotTip;
${WAVE_GLSL}

float hash1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise1(float x) { float i = floor(x), f = fract(x); return mix(hash1(i), hash1(i + 1.0), f * f * (3.0 - 2.0 * f)); }

float lines(float u, float w) {
  float f = abs(fract(u) - 0.5) * 2.0;     // 0 on a line's centre, 1 between lines
  float aa = max(fwidth(u) * 2.0, 1e-4);    // a pixel's worth, in the same units
  // A line thinner than a pixel fades with its width, so a width of 0 leaves no ink at all.
  return clamp((w - f) / aa + 0.5, 0.0, 1.0) * clamp(w / aa, 0.0, 1.0);
}

// Adam's ink coverage at a point in his own CSS px
float adamInk(vec2 css) {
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
  float lit = clamp((dot(n, L) - L.z) * 2.5, -0.15, 0.15);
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

  // Ink never covers more than about 0.72: dense hatching with paper between the lines
  float ink = max(lines(u1, 0.6 * clamp(d * 1.15, 0.0, 1.0) * gate), lines(u2, 0.3 * clamp((d - 0.5) * 2.2, 0.0, 1.0) * gate));
  return max(ink * cover, contour * gate) * 0.92 * inBox;
}

// The machine as a multiply factor on the paper (1 = no change)
vec3 machine(vec2 css) {
  vec2 uv = (css - uFilmRect.xy) / uFilmRect.zw;
  float inBox = step(0.0, uv.x) * step(0.0, uv.y) * step(uv.x, 1.0) * step(uv.y, 1.0) * uFilmOk * step(0.0001, uGen);
  vec3 V = texture2D(uFilm, clamp(uv, 0.0, 1.0)).rgb;
  // The grid: 12 px cells, each an ink alpha from 0.05 to 0.42 by the frame's tone under it
  const float C = 12.0;
  vec2 cell = floor((css - uFilmRect.xy) / C);
  vec2 cuv = clamp((cell + 0.5) * C / uFilmRect.zw, 0.0, 1.0);
  float dark = 1.0 - dot(texture2D(uFilm, cuv).rgb, vec3(0.299, 0.587, 0.114));
  float level = floor(clamp(dark * 1.4, 0.0, 1.0) * 4.0 + 0.5) / 4.0;
  float appear = smoothstep(0.0, 0.25, uGen * 1.6 - 0.2 * hash2(cell + 7.0));
  float a = (0.05 + 0.37 * level) * appear;
  // it settles from the wrist to the fingertip; until then it shimmers gently, never a flicker
  float along = clamp((uRobotWrist - cuv.x) / (uRobotWrist - uRobotTip), 0.0, 1.0);
  float settle = clamp((uGen * 1.3 - along - 0.12 * hash2(cell)) / 0.3, 0.0, 1.0);
  a += 0.03 * sin(uTime * 5.0 + hash2(cell) * 6.283) * (1.0 - settle) * appear;
  // the grid fades at the film's edges, so it never draws a box
  float edge = smoothstep(0.0, 0.06, uv.x) * smoothstep(0.0, 0.04, 1.0 - uv.x) * smoothstep(0.0, 0.12, uv.y) * smoothstep(0.0, 0.12, 1.0 - uv.y);
  a = clamp(a, 0.0, 0.42) * mix(edge, 1.0, level);
  vec3 mosaic = mix(vec3(1.0), uInk / uPaper, a);
  vec3 m = mix(mosaic, V, uGen >= 1.0 ? 1.0 : settle);
  return mix(vec3(1.0), m, inBox);
}

void main() {
  vec2 css = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 at = css;
  css -= waveShift(css); // the meeting's wave displaces the canvas, never the words
  float a = adamInk((uAdamInv * vec3(css, 1.0)).xy);
  vec3 m = machine(css);
  // the crest warms the drawings' own ink red as it passes, never the paper between them
  float crest = waveCrest(at);
  vec3 inkNow = mix(uInk, uSignal, crest);
  m = mix(m, m * mix(vec3(1.0), uSignal / uPaper, 1.0 - min(m.r, min(m.g, m.b))), crest);
  vec3 target = mix(uPaper * m, inkNow, a);        // the film multiplied onto the paper, the engraving on top
  float alpha = max(a, clamp((1.0 - min(m.r, min(m.g, m.b))) * 40.0, 0.0, 1.0));
  gl_FragColor = vec4(target - uPaper * (1.0 - alpha), alpha); // premultiplied: paper wherever nothing is drawn
}`;

const hexToRgb = (hex: string, fallback: number[]) => {
  const h = hex.trim();
  return /^#[0-9a-f]{6}$/i.test(h) ? [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) : fallback;
};

export function HandsCanvas({ adam, film, video, tone, toneSize, tip, wrist, poster, reveal, warm, hold, onReady }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef({ prog: 0, from: 0, to: 0, at: 0, ms: 0, warmAt: -1e9, warmMs: 1 });
  const kick = useRef<() => void>(() => {});
  const ready = useRef(onReady);
  ready.current = onReady;
  const holding = useRef(hold);
  holding.current = hold;

  useEffect(() => {
    const el = canvas.current;
    const band = el?.parentElement;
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
      reveal: u("uReveal"), warm: u("uWarm"), tip: u("uTip"), wrist: u("uWrist"), period: u("uPeriod"), sdf: u("uSdfCss"),
      contour: u("uContour"), film: u("uFilm"), filmOk: u("uFilmOk"), filmRect: u("uFilmRect"), gen: u("uGen"),
      time: u("uTime"), robotWrist: u("uRobotWrist"), robotTip: u("uRobotTip"), wave: u("uWave"), wave2: u("uWave2"),
    };
    const css = getComputedStyle(band);
    const ink = hexToRgb(css.getPropertyValue("--ink"), [0.07, 0.08, 0.09]);
    const paper = hexToRgb(css.getPropertyValue("--paper"), [0.95, 0.95, 0.93]);
    gl.uniform3f(U.ink, ink[0], ink[1], ink[2]);
    gl.uniform3f(U.paper, paper[0], paper[1], paper[2]);
    const signal = hexToRgb(css.getPropertyValue("--signal"), [0.82, 0.22, 0.1]);
    gl.uniform3f(U.signal, signal[0], signal[1], signal[2]);
    gl.uniform2f(U.tip, tip.x, tip.y);
    gl.uniform1f(U.wrist, wrist);
    gl.uniform1f(U.robotTip, parseFloat(css.getPropertyValue("--robot-tip-x")) || 0.03);
    gl.uniform1f(U.robotWrist, (parseFloat(css.getPropertyValue("--robot-tip-x")) || 0.03) + (parseFloat(css.getPropertyValue("--robot-hand")) || 0.42));
    gl.uniform1i(U.tone, 0);
    gl.uniform1i(U.film, 1);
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
    const toneImg = new Image();
    toneImg.decoding = "async";
    toneImg.onload = () => {
      upload(0, toneTex, toneImg);
      toneOk = true;
      tell();
      go();
    };
    toneImg.onerror = () => {
      toneOk = true; // nothing to wait for
      tell();
    };
    toneImg.src = tone;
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
      const a = adam.current?.parentElement?.parentElement?.getBoundingClientRect(); // his box before the reach
      const f = film.current?.getBoundingClientRect();
      let top = 0;
      let bottom = b.height;
      if (a) {
        top = Math.min(top, a.top - b.top);
        bottom = Math.max(bottom, a.bottom - b.top);
      }
      if (f) {
        top = Math.min(top, f.top - b.top);
        bottom = Math.max(bottom, f.bottom - b.top);
      }
      top = Math.floor(top - 16);
      bottom = Math.ceil(bottom + 16);
      el.style.top = `${top}px`;
      el.style.height = `${bottom - top}px`;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cw = b.width;
      ch = bottom - top;
      el.width = Math.round(cw * dpr);
      el.height = Math.round(ch * dpr);
      go();
    };
    const adamMap = (c: DOMRect) => {
      const reach = adam.current?.parentElement; // .hand-reach
      const box = reach?.parentElement; // .hand-scroll: his box before the reach
      if (!reach || !box) return null;
      const r = box.getBoundingClientRect();
      const st = getComputedStyle(reach);
      const [ox, oy] = st.transformOrigin.split(" ").map(parseFloat);
      const inv = new DOMMatrix(st.transform === "none" ? undefined : st.transform).inverse();
      // local = o + inv · (css + c − r − o)
      const sx = c.left - r.left - ox;
      const sy = c.top - r.top - oy;
      const tx = inv.a * sx + inv.c * sy + inv.e + ox;
      const ty = inv.b * sx + inv.d * sy + inv.f + oy;
      return { m: [inv.a, inv.b, 0, inv.c, inv.d, 0, tx, ty, 1], w: r.width, h: r.height };
    };

    // The light rides the page's spring toward the pointer; at rest it is above Adam's top-left.
    const spring = springFor(8 * 125);
    const light = { x: 0, y: 0, vx: 0, vy: 0, gx: 0, gy: 0, last: 0, init: false };
    let frame = 0;
    let visible = true;
    let cancelled = false;
    const t0 = performance.now();
    const draw = (now: number) => {
      frame = 0;
      if (cancelled || !cw) return;
      const s = state.current;
      const p = s.ms ? Math.min(1, (now - s.at) / s.ms) : 1;
      s.prog = s.from + (s.to - s.from) * (1 - Math.pow(1 - p, 3));
      const wt = (now - s.warmAt) / s.warmMs;
      const warmV = wt < 0 || wt > 1 ? 0 : Math.min(1, wt * 5, (1 - wt) * 2);
      freshFilm();
      const c = el.getBoundingClientRect();
      const map = adamMap(c);
      const f = film.current?.getBoundingClientRect();
      if (map && !light.init) {
        light.x = light.gx = -0.25 * map.w;
        light.y = light.gy = -0.35 * map.h;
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
        gl.uniform1f(U.period, spacing(map.w));
        gl.uniform1f(U.contour, map.w < 560 ? 0.625 * 0.75 : 0.625);
        gl.uniform1f(U.sdf, (2 * SDF_RANGE * map.w) / toneSize.width);
      }
      gl.uniform1f(U.toneOk, toneOk && map ? 1 : 0);
      gl.uniform2f(U.light, light.x, light.y);
      gl.uniform1f(U.reveal, s.prog);
      gl.uniform1f(U.warm, warmV);
      gl.uniform1f(U.filmOk, filmOk && f ? 1 : 0);
      if (f) gl.uniform4f(U.filmRect, f.left - c.left, f.top - c.top, f.width, f.height);
      gl.uniform1f(U.gen, s.prog);
      gl.uniform1f(U.time, (now - t0) / 1000);
      const wv = waveNow(now);
      setWaveUniforms(gl, U, c, wv);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      const v = video.current;
      const moving = p < 1 || (wt >= 0 && wt <= 1) || !settled || wv.active || Boolean(v && !v.paused) || !toneOk;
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
      const map = adamMap(el.getBoundingClientRect());
      const reach = adam.current?.parentElement?.parentElement?.getBoundingClientRect();
      if (!map || !reach) return;
      // the light from above the page, toward the pointer, in Adam's own px
      light.gx = e.clientX - reach.left;
      light.gy = e.clientY - reach.top - 0.3 * map.h;
      go();
    };
    const onLeave = () => {
      const a = adam.current?.getBoundingClientRect();
      if (a) {
        light.gx = -0.25 * a.width;
        light.gy = -0.35 * a.height;
      }
      go();
    };
    hero.addEventListener("pointermove", onMove as EventListener);
    hero.addEventListener("pointerleave", onLeave);
    const offWave = onWave(go);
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
      hero.removeEventListener("pointermove", onMove as EventListener);
      hero.removeEventListener("pointerleave", onLeave);
      v?.removeEventListener("play", go);
      v?.removeEventListener("seeked", go);
      v?.removeEventListener("loadeddata", go);
      v0?.removeEventListener("loadeddata", firstFrame);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tone, poster]);

  // The engrave-in and the mosaic, from the hero's timeline
  useEffect(() => {
    const s = state.current;
    const to = reveal.on ? 1 : 0;
    if (s.to === to && s.ms) return;
    s.from = reveal.instant || !reveal.on ? to : s.prog;
    s.to = to;
    s.at = performance.now();
    s.ms = reveal.instant || !reveal.on ? 1 : reveal.ms;
    if (!reveal.on) s.prog = 0;
    kick.current();
  }, [reveal.on, reveal.ms, reveal.instant]);

  useEffect(() => {
    if (!warm.on) return;
    const s = state.current;
    s.warmAt = performance.now();
    s.warmMs = warm.ms;
    kick.current();
  }, [warm.on, warm.ms]);

  return <canvas ref={canvas} className="hands-canvas" aria-hidden="true" />;
}
