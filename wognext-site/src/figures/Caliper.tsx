import { useEffect, useMemo, useRef, useState } from "react";
import { beat, curve, curveFn } from "./workline-motion";
import { useNear } from "./workline-near";
import "./workline.css";

/*
 * FIG. 7, the caliper ("Close the gap"). The scroll closes it: as the band's stage enters at the
 * bottom of the viewport the jaws stand open by the full gap, and as its middle reaches the viewport's
 * middle the slider has closed. Most of the way it follows the scroll; the last 15 % of the travel
 * takes the last 30 % of the scroll on --ease-out, a hand easing the slider shut. The contact faces
 * light at the touch, and the readout counts the gap down from 50 h (the example team's hours saved a
 * week) to 0 h. Scrolling back reopens it.
 *
 * CSS moves the slider with a view timeline (close.css); where the browser has none, this script
 * moves it from the scroll instead. The readout and the lit faces follow the same curve here. Under
 * reduced motion (no `motion` class) it rests closed: "GAP 0 h" in red, the faces lit.
 *
 * The touch, once per close: the slider recoils, denting 2 units into the fixed jaw on a spring and
 * settling in 3 beats (added on top of where the scroll holds it), and the contact faces flash and
 * decay to their steady red over 5 beats. Scrolling back reopens it quietly.
 */

/** The recoil: a damped spring's offset along the beam, in world units, from 0 to its 2-unit dent and back. */
const RECOIL = (() => {
  const steps = 24;
  const raw = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps; // share of the 3 beats
    return -Math.exp(-t / 0.22) * Math.sin(t * Math.PI * 2 * 1.6);
  });
  const peak = Math.min(...raw);
  return raw.map((v) => (v / peak) * -2);
})();
type Art = typeof import("./caliper-art");

/** The share of the travel the slider has closed at scroll progress p (0..1). */
const LINEAR = 0.7; // the scroll share that follows the scroll exactly
const REACH = 0.85; // the travel share closed by then
function closedAt(p: number, ease: (t: number) => number) {
  if (p <= LINEAR) return (REACH * Math.max(0, p)) / LINEAR;
  return REACH + (1 - REACH) * ease(Math.min(1, (p - LINEAR) / (1 - LINEAR)));
}

export function Caliper({ hours }: { hours: number }) {
  const stage = useRef<HTMLDivElement>(null);
  const near = useNear(stage);
  const [art, setArt] = useState<Art | null>(null);
  const [gap, setGap] = useState(0);

  useEffect(() => {
    if (!near || art) return;
    let alive = true;
    import("./caliper-art").then((m) => alive && setArt(m));
    return () => {
      alive = false;
    };
  }, [near, art]);

  const html = useMemo(() => (art ? { __html: art.CALIPER_SVG } : undefined), [art]);

  useEffect(() => {
    const el = stage.current;
    if (!el || !art || !document.documentElement.classList.contains("motion")) return;
    const css = CSS.supports("animation-timeline: view()");
    const sliders = Array.from(el.querySelectorAll<SVGGElement>('[data-part="slider"]'));
    const ease = curveFn("--ease-out");
    let frame = 0;
    let last = -1;
    // One world unit along the beam, on screen (OPEN is the full travel, 2 units an hour).
    const unit = { x: art.OPEN.x / (art.OPEN.hours * 2), y: art.OPEN.y / (art.OPEN.hours * 2) };
    const touch = () => {
      const recoil = RECOIL.map((u) => ({ transform: `translate(${(unit.x * u).toFixed(2)}px, ${(unit.y * u).toFixed(2)}px)` }));
      for (const g of sliders) g.animate(recoil, { duration: 3 * beat(), composite: "add" });
      const red = getComputedStyle(el).getPropertyValue("--signal").trim();
      for (const face of el.querySelectorAll(".cl-contact")) {
        face.animate([{ filter: `drop-shadow(0 0 4px ${red}) brightness(1.35)` }, { filter: `drop-shadow(0 0 0 ${red}) brightness(1)` }], {
          duration: 5 * beat(),
          easing: curve("--ease-out"),
        });
      }
    };
    const set = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // cover 0% (the stage's top enters at the bottom) to cover 50% (its middle at the viewport's middle)
      const p = Math.min(1, Math.max(0, (vh - r.top) / ((vh + r.height) / 2)));
      const closed = closedAt(p, ease);
      if (!css) {
        const open = 1 - closed;
        for (const g of sliders) g.style.transform = `translate(${(art.OPEN.x * open).toFixed(2)}px, ${(art.OPEN.y * open).toFixed(2)}px)`;
      }
      // The gap in whole hours, reading 0 only when the jaws touch.
      const h = closed >= 0.999 ? 0 : Math.max(1, Math.ceil(hours * (1 - closed) - 1e-6));
      if (h !== last) {
        // The touch plays when the jaws close, not when the page opens on them already shut.
        if (h === 0 && last > 0) touch();
        last = h;
        setGap(h);
        if (h === 0) el.dataset.shut = "";
        else delete el.dataset.shut;
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(set);
    };
    set();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [art, hours]);

  const travel = art ? ({ "--cl-x": `${art.OPEN.x}px`, "--cl-y": `${art.OPEN.y}px` } as React.CSSProperties) : undefined;

  return (
    <figure className="plate figure-card cl-card" aria-label="Fig. 7, Caliper">
      <div className="figure-corners" aria-hidden="true">
        <span className="label">Fig. 7</span>
        <span className="label">Caliper</span>
      </div>
      <div
        ref={stage}
        className="cl"
        data-shut=""
        style={travel}
        role="img"
        aria-label={`A vernier caliper on its stand. As you scroll, its slider closes the gap between its jaws from ${hours} hours to none, and the jaws' faces light red where they meet.`}
        dangerouslySetInnerHTML={html}
      />
      <div className="figure-corners" aria-hidden="true">
        <span className="label">Scroll to close</span>
        <span className="number figure-value">GAP {gap} h</span>
      </div>
    </figure>
  );
}
