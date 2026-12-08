import { useEffect, useRef, useState } from "react";
import { arrivingFast, reducedMotion } from "./motion";

/**
 * When a section's moving part comes into view (DIRECTION.md, Motion). "waiting" until then; "now"
 * plays its arrival; "still" shows the final state at once: reduced motion, a fast scroll or a jump.
 */
export type Arrival = "waiting" | "now" | "still";

/** An element taller than this share of the viewport arrives once it fills that much of it. */
const FILLS = 0.6;
/** Ratios the observer reports at, so a tall element is checked as it scrolls in, not only at the end. */
const STEPS = Array.from({ length: 21 }, (_, i) => i / 20);

/**
 * Arrives when `threshold` of the element is in view (15 % by default, docs/EDIT-1.md: neon's check) or
 * when it fills 60 % of the viewport's height, whichever comes first, so an element much taller than the
 * screen still arrives. Early enough that a reader never waits on a blank or zeroed state.
 */
export function useArrival<T extends Element>(threshold = 0.15) {
  const ref = useRef<T>(null);
  const [arrival, setArrival] = useState<Arrival>(() => (reducedMotion() ? "still" : "waiting"));
  useEffect(() => {
    const el = ref.current;
    if (!el || arrival !== "waiting") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        const view = entry.rootBounds?.height || window.innerHeight;
        const whole = entry.intersectionRatio >= threshold - 0.01;
        const fills = entry.intersectionRect.height >= FILLS * view;
        if (!whole && !fills) return;
        io.disconnect();
        setArrival(arrivingFast() ? "still" : "now");
      },
      { threshold: STEPS },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [arrival, threshold]);
  return [ref, arrival] as const;
}
