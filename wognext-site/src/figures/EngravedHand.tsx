import { useEffect, useRef, useState } from "react";
import { reducedMotion, springFor } from "../motion";
import { WAVE_GLSL, onWave, setWaveUniforms, waveNow } from "./wave";

/**
 * Adam's hand as a copperplate engraving, drawn live by a fragment shader (DIRECTION.md, Hero).
 * It reads a baked tone texture (scripts/engrave-bake.py): R = darkness, G = coverage, B = the signed
 * distance to the silhouette, from which the contour is drawn as one clean line.
 * Line spacing goes by device pixels (see spacing) and lines are antialiased in screen space, so they stay crisp at any size.
 *   reveal   the line threshold sweeps from the arm's end to the fingertip (the engrave-in)
 *   warm     the lines near the fingertip thicken for a moment (the spark)
 *   light    the pointer lights a soft normal from the tone, moving density up to ±15 %; it rests
 *            lit from the top-left
 * Without WebGL, or under reduced motion, it shows the baked engraving at rest instead.
 */
type Props = {
  tone: string; // the baked tone texture
  still: string; // the baked engraving at rest
  width: number; // the cut-out's own size, for the box's ratio
  height: number;
  tip: { x: number; y: number }; // the fingertip, as shares of the picture
  wrist: number; // the wrist's x, as a share of the picture: the tone falls off to its left
  reveal: { on: boolean; ms: number; instant: boolean };
  warm: { on: boolean; ms: number };
  /** Called once it can draw (its tone has loaded), or once it knows it can't: the hero's clock waits for it. */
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
uniform sampler2D uTone;
uniform vec2 uSize;      // the canvas in CSS px
uniform float uDpr;
uniform vec2 uLight;     // the light's position, in CSS px of the canvas
uniform float uReveal;   // 0 -> 1: how far the engrave-in has run
uniform float uWarm;     // 0 -> 1 -> 0 at the spark
uniform vec2 uTip;       // the fingertip, as shares of the picture
uniform float uWrist;
uniform float uContour;  // the contour's half-width in CSS px    // the wrist's x, as a share of the picture
uniform vec3 uInk;
uniform float uPeriod;   // the line spacing in CSS px
uniform float uSdfCss;   // CSS px of distance per unit of the texture's distance channel

${WAVE_GLSL}

float hash1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float noise1(float x) { float i = floor(x), f = fract(x); return mix(hash1(i), hash1(i + 1.0), f * f * (3.0 - 2.0 * f)); }

float lines(float u, float w) {
  float f = abs(fract(u) - 0.5) * 2.0;     // 0 on a line's centre, 1 between lines
  float aa = max(fwidth(u) * 2.0, 1e-4);    // a pixel's worth, in the same units
  // A line thinner than a pixel fades with its width, so a width of 0 leaves no ink at all.
  return clamp((w - f) / aa + 0.5, 0.0, 1.0) * clamp(w / aa, 0.0, 1.0);
}

void main() {
  vec2 css = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  css -= waveShift(css); // the meeting's wave carries the engraving with it
  vec2 uv = css / uSize;
  vec3 t = texture2D(uTone, uv).rgb;
  float dark = t.r;
  float dist = (t.b - 0.5) * uSdfCss;               // CSS px to the silhouette, positive outside
  float px1 = max(fwidth(dist), 1e-4);              // one device pixel, in CSS px
  if (dist > 1.5) { gl_FragColor = vec4(0.0); return; }
  float cover = clamp(0.5 - dist / px1, 0.0, 1.0);
  // The engraved contour: one line on the silhouette, 1.25 CSS px wide (0.75 of that on a phone-sized hand)
  float contour = clamp((uContour - abs(dist)) / px1 + 0.5, 0.0, 1.0);

  // Light: a soft normal from the tone, lit from the light's position above the page.
  vec2 px = 2.5 / uSize;
  float dx = texture2D(uTone, uv + vec2(px.x, 0.0)).r - texture2D(uTone, uv - vec2(px.x, 0.0)).r;
  float dy = texture2D(uTone, uv + vec2(0.0, px.y)).r - texture2D(uTone, uv - vec2(0.0, px.y)).r;
  vec3 n = normalize(vec3(dx * 8.0, dy * 8.0, 1.0));
  vec3 L = normalize(vec3(uLight - css, 0.6 * max(uSize.x, uSize.y)));
  float lit = clamp((dot(n, L) - L.z) * 2.5, -0.15, 0.15);
  float d = clamp(dark * (1.0 - lit), 0.0, 1.0);

  // The spark: density rises near the fingertip (+10 %).
  float near = 1.0 - smoothstep(0.0, 0.16 * uSize.x, distance(css, uTip * uSize));
  d = clamp(d * (1.0 + 0.10 * uWarm * near), 0.0, 1.0);
  // The arm leads the eye to the hand: density x 0.7 at the picture's left end, rising to 1 at the wrist.
  d *= mix(0.7, 1.0, clamp(uv.x / uWrist, 0.0, 1.0));

  float PERIOD = uPeriod;
  float a1 = radians(-14.0), a2 = a1 + radians(58.0);
  float u1 = dot(css, vec2(cos(a1), sin(a1))) / PERIOD + 1.6 * d;

  // The engrave-in, a burin front: it travels from the shoulder to the fingertip, uneven (each line
  // starts a little early or late, and the front itself wanders), and each line grows along its own
  // direction from its top as the front reaches it.
  float along = uv.x / uTip.x;
  float line = floor(u1);
  float lead = 0.10 * hash1(line) + 0.08 * noise1(along * 7.0 + 3.1);
  float local = (uReveal * 1.3 - along - lead) / 0.14;              // 0 → 1 as the front crosses this line
  float down = dot(css, vec2(-sin(a1), cos(a1))) / uSize.y;          // how far down its own line, 0 → 1
  float gate = clamp((local - down) / 0.12, 0.0, 1.0);
  float u2 = dot(css, vec2(cos(a2), sin(a2))) / (PERIOD * 1.15) + 1.0 * d;
  // Ink never covers more than about 0.72: the first set is at most 0.6 of its spacing, the cross-hatch
  // at most 0.3, so the deepest shadow is dense hatching with paper between the lines, never solid.
  float ink = max(lines(u1, 0.6 * clamp(d * 1.15, 0.0, 1.0) * gate), lines(u2, 0.3 * clamp((d - 0.5) * 2.2, 0.0, 1.0) * gate));
  ink = max(ink * cover, contour * gate) * 0.92;
  gl_FragColor = vec4(uInk * ink, ink); // premultiplied, onto the paper
}`;

export function EngravedHand({ tone, still, width, height, tip, wrist, reveal, warm, onReady }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  // The baked engraving is fetched only when the shader can't draw: reduced motion, or no WebGL.
  const [fallback, setFallback] = useState(() => reducedMotion());
  // What the render loop reads, outside React.
  const state = useRef({ reveal: 0, revealFrom: 0, revealAt: 0, revealMs: 0, revealTo: 0, warmAt: -1e9, warmMs: 0 });
  const kick = useRef<() => void>(() => {});
  const ready = useRef(onReady);
  ready.current = onReady;
  useEffect(() => {
    if (live || fallback) ready.current?.();
  }, [live, fallback]);

  useEffect(() => {
    const el = canvas.current;
    if (!el || reducedMotion()) return;
    const gl = el.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl || !gl.getExtension("OES_standard_derivatives")) {
      setFallback(true);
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
      setFallback(true);
      return;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (name: string) => gl.getUniformLocation(prog, name);
    const U = {
      size: u("uSize"), dpr: u("uDpr"), light: u("uLight"), reveal: u("uReveal"),
      warm: u("uWarm"), tip: u("uTip"), ink: u("uInk"), period: u("uPeriod"), sdf: u("uSdfCss"), wrist: u("uWrist"), contour: u("uContour"),
      wave: u("uWave"), wave2: u("uWave2"),
    };
    const inkHex = getComputedStyle(el).getPropertyValue("--ink").trim() || "#121417";
    const rgb = [1, 3, 5].map((i) => parseInt(inkHex.slice(i, i + 2), 16) / 255);
    gl.uniform3f(U.ink, rgb[0], rgb[1], rgb[2]);
    gl.uniform2f(U.tip, tip.x, tip.y);
    gl.uniform1f(U.wrist, wrist);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    let cancelled = false;
    let frame = 0;
    let w = 0;
    let h = 0;
    let dpr = 1;
    // The light rides the page's spring toward the pointer; at rest it is above the top-left.
    const spring = springFor(8 * 125);
    const light = { x: 0, y: 0, vx: 0, vy: 0, gx: 0, gy: 0, last: 0 };
    const rest = () => {
      light.gx = -0.25 * w;
      light.gy = -0.35 * h;
    };
    let visible = true;
    let near = false;

    const draw = (now: number) => {
      frame = 0;
      if (cancelled || !w) return;
      const s = state.current;
      // engrave-in
      const rt = s.revealMs ? Math.min(1, (now - s.revealAt) / s.revealMs) : 1;
      const eased = 1 - Math.pow(1 - rt, 3);
      s.reveal = s.revealFrom + (s.revealTo - s.revealFrom) * eased;
      // the warm: up over 1 beat, held, down over the rest
      const wt = (now - s.warmAt) / s.warmMs;
      const warmV = wt < 0 || wt > 1 ? 0 : Math.min(1, wt * 5, (1 - wt) * 2);
      // the light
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
      gl.uniform2f(U.size, w, h);
      gl.uniform1f(U.period, spacing(w));
      gl.uniform1f(U.contour, w < 560 ? 0.625 * 0.75 : 0.625);
      gl.uniform1f(U.sdf, (2 * SDF_RANGE * w) / width);
      gl.uniform1f(U.dpr, dpr);
      gl.uniform2f(U.light, light.x, light.y);
      gl.uniform1f(U.reveal, s.reveal);
      gl.uniform1f(U.warm, warmV);
      const wv = waveNow(now);
      setWaveUniforms(gl, U, el.getBoundingClientRect(), wv);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      // Only render while something moves.
      const moving = rt < 1 || (wt >= 0 && wt <= 1) || !settled || wv.active;
      if (moving && visible) frame = requestAnimationFrame(draw);
      else light.last = 0;
    };
    const go = () => {
      if (!frame && visible) frame = requestAnimationFrame(draw);
    };
    kick.current = go;

    const resize = () => {
      const r = el.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = el.clientWidth || r.width;
      h = el.clientHeight || r.height;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      if (!near) {
        rest();
        if (!light.x && !light.y) {
          light.x = light.gx;
          light.y = light.gy;
        }
      }
      go();
    };
    const ro = new ResizeObserver(resize);

    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (cancelled) return;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      ro.observe(el);
      setLive(true);
    };
    img.onerror = () => setFallback(true);
    img.src = tone;

    // The pointer moves the light while it is over the hero, and lets it go back to rest when it leaves.
    const hero = el.closest(".hero") ?? document.body;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      near = true;
      light.gx = e.clientX - r.left;
      light.gy = e.clientY - r.top - 0.3 * h; // from above the page, toward the pointer
      go();
    };
    const onLeave = () => {
      near = false;
      rest();
      go();
    };
    hero.addEventListener("pointermove", onMove as EventListener);
    const offWave = onWave(go);
    hero.addEventListener("pointerleave", onLeave);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      go();
    });
    io.observe(el);

    return () => {
      cancelled = true;
      if (frame) cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      hero.removeEventListener("pointermove", onMove as EventListener);
      offWave();
      hero.removeEventListener("pointerleave", onLeave);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tone]);

  // The engrave-in, from the hero's timeline.
  useEffect(() => {
    const s = state.current;
    const to = reveal.on ? 1 : 0;
    if (s.revealTo === to && s.revealMs) return;
    s.revealFrom = reveal.instant ? to : s.reveal;
    s.revealTo = to;
    s.revealAt = performance.now();
    s.revealMs = reveal.instant || !reveal.on ? 1 : reveal.ms;
    if (!reveal.on) s.reveal = 0;
    kick.current();
  }, [reveal.on, reveal.ms, reveal.instant]);

  useEffect(() => {
    if (!warm.on) return;
    const s = state.current;
    s.warmAt = performance.now();
    s.warmMs = warm.ms;
    kick.current();
  }, [warm.on, warm.ms]);

  return (
    <div className="engraved" data-live={live || undefined} style={{ aspectRatio: `${width} / ${height}` }}>
      <canvas ref={canvas} className="engraved-canvas" aria-hidden="true" />
      {fallback && <img className="engraved-still" src={still} alt="" width={width} height={height} decoding="async" />}
    </div>
  );
}
