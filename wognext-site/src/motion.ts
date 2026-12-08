// The page's motion switch (DIRECTION.md, Motion). Nothing is hidden unless motion is on:
// `startMotion` adds the `motion` class to <html> before the first paint, and only when the visitor
// hasn't asked for reduced motion. Without it (or without script) the page is simply complete.

/** One beat: every duration on the page is a whole number of them (--beat in tokens.css). */
export const BEAT = 125;

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Call before the first render. */
export function startMotion() {
  if (reducedMotion()) return;
  document.documentElement.classList.add("motion");
}

/**
 * A critically damped spring that comes to rest in `ms`: the drums and the readouts share it, so
 * they roll as one. (About 7.4 natural periods in radians brings it within half a percent.)
 */
export function springFor(ms: number) {
  const w = 7.4 / (ms / 1000);
  return { k: w * w, c: 2 * w };
}

/** A spring as a CSS linear() curve over `ms`, for one-shot moves and transitions. */
export function springLinear(k: number, c: number, ms: number) {
  const w = Math.sqrt(k);
  const z = c / (2 * w);
  const pts: string[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = (ms / 1000) * (i / 24);
    const d = Math.sqrt(Math.max(0, 1 - z * z));
    const x =
      z >= 1
        ? 1 - (1 + w * t) * Math.exp(-w * t)
        : 1 - Math.exp(-z * w * t) * (Math.cos(w * d * t) + (z / d) * Math.sin(w * d * t));
    pts.push((i === 24 ? 1 : x).toFixed(3));
  }
  return `linear(${pts.join(", ")})`;
}

// A section that arrives during a fast scroll or an anchor jump shows its final state (DIRECTION.md,
// Motion, Rules). Jumps: hash links, and scrolls the page makes itself (call markJump first).
let jumpUntil = 0;
let lastY = 0;
let lastT = 0;
let speed = 0; // px per ms
export const markJump = () => {
  jumpUntil = performance.now() + 1000;
};
if (typeof window !== "undefined") {
  addEventListener("hashchange", markJump);
  addEventListener(
    "click",
    (e) => {
      if ((e.target as Element | null)?.closest?.('a[href^="#"]')) markJump();
    },
    true,
  );
  addEventListener(
    "scroll",
    () => {
      const t = performance.now();
      const dt = t - lastT;
      speed = dt > 0 && dt < 200 ? Math.abs(scrollY - lastY) / dt : 0;
      lastY = scrollY;
      lastT = t;
    },
    { passive: true },
  );
}
/** True when something arriving now should simply be there: a jump, or a scroll faster than 3 px/ms. */
export const arrivingFast = () => {
  const now = performance.now();
  return now < jumpUntil || (now - lastT < 150 && speed > 3);
};
