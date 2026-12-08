import { useEffect, useRef } from "react";
import { Section, SectionHead } from "../components/Section";
import { CLOSE } from "../content";

/*
 * "Close the gap" (DIRECTION.md, Close the gap). The hero's two fingertips, close up, and the only place on
 * the page where they touch. The verb is close, and the scroll does it:
 *
 *   the stage enters at the bottom      the tips are apart by the hero's gap x 3
 *   the stage's middle reaches the      they have closed, linearly with the scroll, and touch there;
 *   viewport's middle                   a 6 px red point lights where they meet, and stays
 *   scrolling back                      reopens the gap and dims the point
 *
 * CSS drives it with a view timeline (close.css), through one registered number, --close, from 0 to 1.
 * Where the browser has no scroll-driven animations, this script sets --close from the scroll instead.
 * Reduced motion: no `motion` class, so --close stays 1: touching, the point lit.
 * Pictures: scripts/tips-bake.py (Adam's engraving and the X-ray poster, cropped round each tip).
 */
export function CloseGap() {
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stage.current;
    if (!el || !document.documentElement.classList.contains("motion")) return;
    if (CSS.supports("animation-timeline: view()")) return;
    let frame = 0;
    const set = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // cover 0% (the top enters at the bottom) to cover 50% (the middle at the viewport's middle)
      const p = (vh - r.top) / ((vh + r.height) / 2);
      el.style.setProperty("--close", String(Math.min(1, Math.max(0, p))));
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
  }, []);

  return (
    <Section id="close" labelledBy="close-title">
      <SectionHead eyebrow={CLOSE.name} title={CLOSE.title} titleId="close-title" className="close-head" />
      <figure className="tips" role="img" aria-label={CLOSE.figure}>
        <div ref={stage} className="tips-stage">
          <picture className="tips-hand tips-adam">
            <source media="(max-width: 640px)" srcSet="/media/tips-adam-sm.webp" />
            <img src="/media/tips-adam.webp" alt="" loading="lazy" decoding="async" />
          </picture>
          <picture className="tips-hand tips-xray">
            <source media="(max-width: 640px)" srcSet="/media/tips-xray-sm.webp" />
            <img src="/media/tips-xray.webp" alt="" loading="lazy" decoding="async" />
          </picture>
          <span className="tips-point" />
        </div>
      </figure>
    </Section>
  );
}
