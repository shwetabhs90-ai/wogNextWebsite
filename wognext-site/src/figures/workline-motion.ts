// Motion for How it works and the Services stations (DIRECTION.md, Motion): the step panel's crossfade,
// the totals counting, the tab underline's spring, and the beat everything is timed in. Curves and the
// beat come from the motion tokens in tokens.css, read at run time (DIRECTION's values stand in until a
// token is there).
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

/** A motion token's value in ms (or px), read at run time from tokens.css. */
function token(name: string, fallback: number) {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const n = parseFloat(raw);
  if (!Number.isFinite(n)) return fallback;
  return raw.endsWith("ms") || raw.endsWith("px") ? n : raw.endsWith("s") ? n * 1000 : n;
}

/** The page's one tempo, --beat (DIRECTION.md, Motion), in ms: every time here is a whole number of beats. */
export const beat = () => token("--beat", 125);

/** The timings this file uses, in beats. */
export const MOTION = {
  panel: () => beat(), // the step panel's crossfade: one beat
  count: () => 6 * beat(), // a total counting up: six beats
};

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

// How fast the page is scrolling, so content that arrives during a fast scroll (or an anchor jump)
// can skip its entrance and simply be there.
let lastY = 0;
let lastAt = 0;
let speed = 0;
if (typeof window !== "undefined") {
  window.addEventListener(
    "scroll",
    () => {
      const now = performance.now();
      const dt = now - lastAt;
      if (dt > 0 && dt < 200) speed = (Math.abs(window.scrollY - lastY) / dt) * 1000;
      else speed = 0;
      lastY = window.scrollY;
      lastAt = now;
    },
    { passive: true },
  );
}
/** True when an element came into view by a jump or a fast scroll: it should just appear. */
export function arrivedFast(el: Element) {
  const top = el.getBoundingClientRect().top;
  return speed > 1800 || top < window.innerHeight * 0.55;
}

/** A step switch crossfades the panel, one beat. Nothing else in the panel moves (DIRECTION.md, Motion). */
export function usePanelMotion(panel: RefObject<HTMLElement | null>, step: number) {
  const lastStep = useRef(step);
  useLayoutEffect(() => {
    const el = panel.current;
    if (!el || stillMotion() || step === lastStep.current) return;
    lastStep.current = step;
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.panel(), easing: curve("--ease-in-out") });
  }, [panel, step]);
}

/**
 * The step tabs' 2 px underline: one bar that slides and stretches to the selected tab on the spring
 * (--spring-stiffness, --spring-damping). It is moved by transform only.
 */
export function useTabUnderline(tabs: RefObject<HTMLElement | null>, bar: RefObject<HTMLElement | null>, step: number) {
  const state = useRef({ x: 0, w: 0, vx: 0, vw: 0, frame: 0, placed: false });
  useLayoutEffect(() => {
    const list = tabs.current;
    const el = bar.current;
    if (!list || !el) return;
    const s = state.current;
    const base = el.offsetWidth || 1;
    const target = () => {
      const tab = list.querySelectorAll<HTMLElement>('[role="tab"]')[step];
      return tab ? { x: tab.offsetLeft, w: tab.offsetWidth } : { x: 0, w: 0 };
    };
    const write = () => {
      el.style.transform = `translateX(${s.x.toFixed(2)}px) scaleX(${(s.w / base).toFixed(4)})`;
    };
    const place = () => {
      const t = target();
      s.x = t.x;
      s.w = t.w;
      s.vx = s.vw = 0;
      write();
    };
    if (!s.placed || stillMotion()) {
      s.placed = true;
      place();
    } else {
      const k = token("--spring-stiffness", 170);
      const c = token("--spring-damping", 26);
      let last = 0;
      const tick = (now: number) => {
        const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
        last = now;
        const t = target();
        for (let i = 0; i < 4; i++) {
          const h = dt / 4;
          s.vx += (k * (t.x - s.x) - c * s.vx) * h;
          s.vw += (k * (t.w - s.w) - c * s.vw) * h;
          s.x += s.vx * h;
          s.w += s.vw * h;
        }
        write();
        const settled = Math.abs(t.x - s.x) < 0.2 && Math.abs(t.w - s.w) < 0.2 && Math.abs(s.vx) < 1 && Math.abs(s.vw) < 1;
        if (settled) place();
        s.frame = settled ? 0 : requestAnimationFrame(tick);
      };
      cancelAnimationFrame(s.frame);
      s.frame = requestAnimationFrame(tick);
    }
    // A resize (or the web font arriving) moves the tabs: the bar goes straight to its tab.
    const ro = new ResizeObserver(() => {
      if (!s.frame) place();
    });
    ro.observe(list);
    return () => ro.disconnect();
  }, [tabs, bar, step]);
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
    const length = MOTION.count();
    let frame = 0;
    const tick = (now: number) => {
      const share = Math.min(1, (now - start) / length);
      setShown(Math.round(value * ease(share)));
      if (share < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, go]);
  return shown;
}
