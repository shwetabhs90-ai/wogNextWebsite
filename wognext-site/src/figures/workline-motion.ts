// Motion for How it works (DIRECTION.md, Motion, items 4 and 6): the step panel's crossfade, its table
// rows arriving one by one, and numbers counting up. Curves come from the motion tokens in tokens.css
// (--ease-out, --ease-in-out), read at run time, with DIRECTION's values until they are set.
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

export const MOTION = {
  panel: 200, // the step panel's crossfade, ms
  row: 600, // a table row settling, ms
  rowRise: 8, // px a row settles by
  stagger: 40, // between rows, ms
  count: 900, // a number counting up, ms
} as const;

const FALLBACK: Record<string, string> = {
  "--ease-out": "cubic-bezier(0.22, 1, 0.36, 1)",
  "--ease-in-out": "cubic-bezier(0.65, 0, 0.35, 1)",
};

/** A motion token's curve, as CSS text (for the Web Animations API). */
export function curve(token: "--ease-out" | "--ease-in-out") {
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return value || FALLBACK[token];
}

/** The same curve as a function of 0..1, for things drawn by script (counting numbers). */
export function curveFn(token: "--ease-out" | "--ease-in-out") {
  const m = curve(token).match(/cubic-bezier\(([^)]+)\)/);
  const [x1, y1, x2, y2] = (m ? m[1] : FALLBACK[token].slice(13, -1)).split(",").map(Number);
  const at = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  const slope = (a: number, b: number, t: number) => 3 * a * (1 - t) ** 2 + 6 * (b - a) * t * (1 - t) + 3 * (1 - b) * t * t;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const d = slope(x1, x2, t);
      if (Math.abs(d) < 1e-6) break;
      t -= (at(x1, x2, t) - x) / d;
    }
    return at(y1, y2, Math.min(1, Math.max(0, t)));
  };
}

export const stillMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** True from the first time the element is a fifth in view. */
export function useSeen(ref: RefObject<Element | null>) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, seen]);
  return seen;
}

/**
 * The step panel: it crossfades when the step changes, and its table's rows settle in one by one
 * when the table first comes into view and again on every switch. Rows wait out of sight (data-wait)
 * until then, so they never flash in and out.
 */
export function usePanelMotion(panel: RefObject<HTMLElement | null>, step: number, seen: boolean) {
  const first = useRef(true);
  useLayoutEffect(() => {
    const el = panel.current;
    if (!el || stillMotion()) return;
    if (!seen) {
      el.setAttribute("data-wait", "");
      return;
    }
    el.removeAttribute("data-wait");
    if (!first.current) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.panel, easing: curve("--ease-in-out") });
    first.current = false;
    const easing = curve("--ease-out");
    el.querySelectorAll<HTMLElement>(".step-table tbody tr, .step-table tfoot tr").forEach((row, i) => {
      row.animate(
        [
          { opacity: 0, transform: `translateY(${MOTION.rowRise}px)` },
          { opacity: 1, transform: "none" },
        ],
        { duration: MOTION.row, delay: i * MOTION.stagger, easing, fill: "backwards" },
      );
    });
  }, [panel, step, seen]);
}

/**
 * A number that counts up from zero the first time `go` turns true, over 900 ms on --ease-out. With
 * `fresh` false it has counted before (a table shown again) and shows its value at once.
 */
export function useCount(value: number, go: boolean, fresh = true) {
  const [shown, setShown] = useState(() => (fresh && typeof window !== "undefined" && !stillMotion() ? 0 : value));
  const done = useRef(!fresh);
  useEffect(() => {
    if (stillMotion()) {
      setShown(value);
      return;
    }
    if (!go || done.current) {
      if (done.current) setShown(value);
      return;
    }
    done.current = true;
    const ease = curveFn("--ease-out");
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const share = Math.min(1, (now - start) / MOTION.count);
      setShown(Math.round(value * ease(share)));
      if (share < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, go]);
  return shown;
}
