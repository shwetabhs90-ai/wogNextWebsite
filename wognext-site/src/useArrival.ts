import { useEffect, useRef, useState } from "react";
import { arrivingFast, reducedMotion } from "./motion";

/**
 * When a section's moving part comes into view (DIRECTION.md, Motion). "waiting" until then; "now"
 * plays its arrival; "still" shows the final state at once: reduced motion, a fast scroll or a jump.
 */
export type Arrival = "waiting" | "now" | "still";

export function useArrival<T extends Element>(threshold = 1) {
  const ref = useRef<T>(null);
  const [arrival, setArrival] = useState<Arrival>(() => (reducedMotion() ? "still" : "waiting"));
  useEffect(() => {
    const el = ref.current;
    if (!el || arrival !== "waiting") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        setArrival(arrivingFast() ? "still" : "now");
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [arrival, threshold]);
  return [ref, arrival] as const;
}
