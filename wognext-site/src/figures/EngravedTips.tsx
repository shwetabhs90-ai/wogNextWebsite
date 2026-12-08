import { useEffect, useRef, useState } from "react";
import { ENGRAVE_GLSL, LIGHT_AT_REST, SDF_RANGE, contourWidth, spacing } from "./engrave";

/**
 * Adam's hand for "Close the gap", engraved live by the hero's own program (src/figures/engrave.ts) at the
 * size it is shown, so its lines stay a few CSS px apart and crisp at any width and pixel density.
 *
 * The canvas fills its box, which shows a window of Adam's whole arm: `crop` gives that window in shares of
 * his picture. It draws once, at rest (fully engraved, the light above his top-left as in the hero), and again
 * only when its size or the screen's density changes; the band's scroll moves the box, not the drawing.
 * Without WebGL it shows the baked engraving (`fallback`, from scripts/tips-bake.py).
 */
type Props = {
  tone: string;
  toneSize: { width: number; height: number };
  tip: { x: number; y: number }; // the fingertip, shares of the whole picture
  wrist: number; // the wrist's x, share of the whole picture
  crop: { x: number; y: number; w: number; h: number }; // the window this box shows, shares of the picture
  fallback: { src: string; small: string };
};

const VERT = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec3 uInk;
uniform vec2 uPx;       // the canvas in device px
uniform float uDpr;
uniform vec2 uOrigin;   // the canvas's top-left in Adam's own CSS px
${ENGRAVE_GLSL}
void main() {
  vec2 css = vec2(gl_FragCoord.x, uPx.y - gl_FragCoord.y) / uDpr + uOrigin;
  float ink = adamInk(css).x;
  gl_FragColor = vec4(uInk * ink, ink); // premultiplied: ink on a clear canvas, the paper shows through
}`;

function inkColour(el: Element) {
  const probe = document.createElement("span");
  probe.style.color = "var(--ink)";
  el.appendChild(probe);
  const m = getComputedStyle(probe).color.match(/\d+(\.\d+)?/g)?.map(Number) ?? [18, 20, 23];
  probe.remove();
  return [m[0] / 255, m[1] / 255, m[2] / 255] as const;
}

export function EngravedTips({ tone, toneSize, tip, wrist, crop, fallback }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const gl = el.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl || !gl.getExtension("OES_standard_derivatives")) {
      setFailed(true);
      return;
    }
    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn("EngravedTips:", gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setFailed(true);
      return;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    gl.uniform3fv(u("uInk"), inkColour(el));
    gl.uniform1i(u("uTone"), 0);
    gl.uniform2f(u("uTip"), tip.x, tip.y);
    gl.uniform1f(u("uWrist"), wrist);
    gl.uniform1f(u("uReveal"), 1);
    gl.uniform1f(u("uWarm"), 0);

    let toneOk = false;
    let cancelled = false;
    const draw = () => {
      if (cancelled || !toneOk) return;
      const r = el.getBoundingClientRect();
      const box = { w: el.offsetWidth || r.width, h: el.offsetHeight || r.height };
      if (!box.w || !box.h) return;
      const dpr = window.devicePixelRatio || 1;
      el.width = Math.round(box.w * dpr);
      el.height = Math.round(box.h * dpr);
      gl.viewport(0, 0, el.width, el.height);
      // The whole arm at this box's scale, and where the box sits on it
      const arm = { w: box.w / crop.w, h: box.h / crop.h };
      gl.uniform2f(u("uPx"), el.width, el.height);
      gl.uniform1f(u("uDpr"), el.width / box.w);
      gl.uniform2f(u("uOrigin"), crop.x * arm.w, crop.y * arm.h);
      gl.uniform2f(u("uAdamSize"), arm.w, arm.h);
      gl.uniform2f(u("uLight"), LIGHT_AT_REST.x * arm.w, LIGHT_AT_REST.y * arm.h);
      gl.uniform1f(u("uPeriod"), spacing(arm.w));
      gl.uniform1f(u("uContour"), contourWidth(arm.w));
      gl.uniform1f(u("uSdfCss"), (2 * SDF_RANGE * arm.w) / toneSize.width);
      gl.uniform1f(u("uToneOk"), 1);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (cancelled) return;
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      toneOk = true;
      draw();
    };
    img.onerror = () => setFailed(true);

    // Load and draw only when the band is near; redraw when the box or the screen's density changes
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        img.src = tone;
      },
      { rootMargin: "100% 0px" },
    );
    near.observe(el);
    const sized = new ResizeObserver(() => draw());
    sized.observe(el);
    let dprQuery = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    const onDpr = () => {
      dprQuery.removeEventListener("change", onDpr);
      dprQuery = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      dprQuery.addEventListener("change", onDpr);
      draw();
    };
    dprQuery.addEventListener("change", onDpr);
    const lost = (e: Event) => {
      e.preventDefault();
      setFailed(true);
    };
    el.addEventListener("webglcontextlost", lost);
    return () => {
      cancelled = true;
      near.disconnect();
      sized.disconnect();
      dprQuery.removeEventListener("change", onDpr);
      el.removeEventListener("webglcontextlost", lost);
      // The context goes with the canvas; losing it here would hand a dead context to a re-run of this effect
    };
  }, [tone, toneSize.width, tip.x, tip.y, wrist, crop.x, crop.y, crop.w, crop.h]);

  if (failed) {
    return (
      <picture className="tips-art">
        <source media="(max-width: 640px)" srcSet={fallback.small} />
        <img src={fallback.src} alt="" loading="lazy" decoding="async" />
      </picture>
    );
  }
  return <canvas ref={canvas} className="tips-art" aria-hidden="true" />;
}
