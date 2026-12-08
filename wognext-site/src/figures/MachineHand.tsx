import { useEffect, useRef, useState, type RefObject } from "react";
import { reducedMotion } from "../motion";
import { WAVE_GLSL, onWave, setWaveUniforms, waveNow } from "./wave";

/**
 * The machine's hand, generated (docs/HERO-STORYBOARD.md, v2): in its half of the band an ink-on-paper
 * mosaic churns, settles toward the X-ray's first frame in finer and finer cells, and resolves into it.
 * From then on the same surface draws the video, frame by frame, so the meeting's wave can carry it.
 * The canvas is multiplied onto the paper, like the film: white disappears, ink and red stay.
 */
type Props = {
  video: RefObject<HTMLVideoElement | null>;
  poster?: string; // the film's first frame, until the video has one of its own
  generate: { on: boolean; ms: number; instant: boolean };
  onLive?: (live: boolean) => void;
  /** Called once it has its first frame to draw from, or once it knows it can't: the hero's clock waits for it. */
  onReady?: () => void;
};

const VERT = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform sampler2D uImg;
uniform vec2 uSize;     // CSS px
uniform float uDpr;
uniform float uProg;    // 0 → 1: the mosaic resolving
uniform float uTime;    // s, for the churn
uniform vec3 uInk;
${WAVE_GLSL}

float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main() {
  vec2 css = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  css -= waveShift(css);
  vec2 uv = clamp(css / uSize, 0.0, 1.0);
  if (uProg >= 1.0) { gl_FragColor = vec4(texture2D(uImg, uv).rgb, 1.0); return; }

  // Each 18 px cell resolves on its own clock: it churns, then shows the frame in 9, then 4.5 px
  // cells, then the frame itself.
  const float C = 18.0;
  float r = hash2(floor(css / C));
  float q = clamp((uProg - r * 0.5) / 0.5, 0.0, 1.0);
  if (q >= 0.92) { gl_FragColor = vec4(texture2D(uImg, uv).rgb, 1.0); return; }
  float size = q < 0.45 ? C : (q < 0.72 ? C * 0.5 : C * 0.25);
  vec2 cell = floor(css / size);
  vec3 target = texture2D(uImg, clamp((cell + 0.5) * size / uSize, 0.0, 1.0)).rgb;
  float ink = 1.0 - dot(target, vec3(0.299, 0.587, 0.114));
  if (q < 0.45) {
    // the churn: tints flicker about twelve times a second, dense where the hand will be and faint on
    // the empty paper, so the hand is hinted in the noise; it leans toward the frame as the cell ripens
    float n = hash2(cell + floor(uTime * 12.0) * 0.37);
    float where = 0.12 + 0.88 * smoothstep(0.04, 0.35, ink);
    ink = mix(n * 0.7 * where * smoothstep(0.0, 0.08, uProg), ink, q / 0.45 * 0.7);
  }
  ink = floor(ink * 5.0 + 0.5) / 5.0; // five ink tints
  // the churn fades toward the edges of its half, so it never reads as a box
  float edge = smoothstep(0.0, 0.12, uv.x) * smoothstep(0.0, 0.06, 1.0 - uv.x) * smoothstep(0.0, 0.14, uv.y) * smoothstep(0.0, 0.14, 1.0 - uv.y);
  ink *= mix(edge, 1.0, q);
  gl_FragColor = vec4(mix(vec3(1.0), uInk, ink * 0.9), 1.0);
}`;

export function MachineHand({ video, poster, generate, onLive, onReady }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  const state = useRef({ from: 0, to: 0, at: 0, ms: 0, prog: 0 });
  const kick = useRef<() => void>(() => {});
  const ready = useRef(onReady);
  ready.current = onReady;

  useEffect(() => onLive?.(live), [live, onLive]);

  useEffect(() => {
    const el = canvas.current;
    if (!el || reducedMotion()) return;
    const gl = el.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) {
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
    setLive(true); // this surface draws the machine from here on; the video element only feeds it
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const U = { size: u("uSize"), dpr: u("uDpr"), prog: u("uProg"), time: u("uTime"), ink: u("uInk"), wave: u("uWave"), wave2: u("uWave2") };
    const inkHex = getComputedStyle(el).getPropertyValue("--ink").trim() || "#121417";
    const rgb = [1, 3, 5].map((i) => parseInt(inkHex.slice(i, i + 2), 16) / 255);
    gl.uniform3f(U.ink, rgb[0], rgb[1], rgb[2]);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    let hasImage = false;
    let lastVideoTime = -1;
    const upload = (src: TexImageSource) => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
      if (!hasImage) ready.current?.();
      hasImage = true;
    };
    // The frame: the video's own once it has one, otherwise the poster (the same first frame).
    const freshFrame = () => {
      const v = video.current;
      if (v && v.readyState >= 2) {
        if (v.currentTime !== lastVideoTime || !hasImage) {
          upload(v);
          lastVideoTime = v.currentTime;
        }
        return true;
      }
      return hasImage;
    };
    if (poster) {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (!hasImage) upload(img);
        go();
      };
      img.onerror = () => ready.current?.();
      img.src = poster;
    } else if (!video.current) ready.current?.();

    let w = 0;
    let h = 0;
    let dpr = 1;
    let frame = 0;
    let visible = true;
    let cancelled = false;
    const t0 = performance.now();
    const draw = (now: number) => {
      frame = 0;
      if (cancelled || !w) return;
      const s = state.current;
      const p = s.ms ? Math.min(1, (now - s.at) / s.ms) : 1;
      s.prog = s.from + (s.to - s.from) * p;
      const ready = freshFrame();
      gl.viewport(0, 0, el.width, el.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const wv = waveNow(now);
      if (ready && s.prog > 0) {
        gl.uniform2f(U.size, w, h);
        gl.uniform1f(U.dpr, dpr);
        gl.uniform1f(U.prog, s.prog);
        gl.uniform1f(U.time, (now - t0) / 1000);
        setWaveUniforms(gl, U, el.getBoundingClientRect(), wv);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      const v = video.current;
      const playing = Boolean(v && !v.paused);
      if ((p < 1 || playing || wv.active || !ready) && visible) frame = requestAnimationFrame(draw);
    };
    const go = () => {
      if (!frame && visible) frame = requestAnimationFrame(draw);
    };
    kick.current = go;
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      go();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      go();
    });
    io.observe(el);
    const offWave = onWave(go);
    const v = video.current;
    const onPlay = () => go();
    v?.addEventListener("play", onPlay);
    v?.addEventListener("seeked", onPlay);
    v?.addEventListener("loadeddata", onPlay);
    return () => {
      cancelled = true;
      if (frame) cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      offWave();
      v?.removeEventListener("play", onPlay);
      v?.removeEventListener("seeked", onPlay);
      v?.removeEventListener("loadeddata", onPlay);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poster]);

  // The generation, from the hero's timeline.
  useEffect(() => {
    const s = state.current;
    const to = generate.on ? 1 : 0;
    if (s.to === to && s.ms) return;
    s.from = generate.instant || !generate.on ? to : s.prog;
    s.to = to;
    s.at = performance.now();
    s.ms = generate.instant || !generate.on ? 1 : generate.ms;
    if (!generate.on) s.prog = 0;
    kick.current();
  }, [generate.on, generate.ms, generate.instant]);

  return <canvas ref={canvas} className="film-generated" data-live={live || undefined} aria-hidden="true" />;
}
