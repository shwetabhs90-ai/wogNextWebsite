import { useEffect, useRef, useState } from "react";
import { ButtonLink } from "../components/Button";
import { Section, SectionHead } from "../components/Section";
import { CLOSE, PLAN_HREF, PLAN_LABEL } from "../content";
import { Caliper } from "../figures/Caliper";
import { TOTAL_SAVED } from "../workline.model";

/*
 * "Close the gap" (DIRECTION.md, Close the gap). The verb is close, and the scroll does it: FIG. 7, a
 * vernier caliper, closes its jaws as the band comes to the middle of the screen, and its readout counts
 * the gap down from the example team's 50 hours a week to none (src/figures/Caliper.tsx). The lead says
 * what closes it, and the page's main action follows the card.
 */
/**
 * True while another main (red) button, outside the header, is on screen: the band's button then steps
 * down to the outline, so a screen never shows two red buttons (the Contact form's send sits below it).
 */
function useOtherMain(own: React.RefObject<HTMLElement | null>) {
  const [other, setOther] = useState(false);
  useEffect(() => {
    const visible = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
      }
      setOther(visible.size > 0);
    });
    document.querySelectorAll(".btn-main").forEach((el) => {
      if (el !== own.current && !el.closest(".header") && !el.closest("#close")) io.observe(el);
    });
    return () => io.disconnect();
  }, [own]);
  return other;
}

export function CloseGap() {
  const action = useRef<HTMLAnchorElement>(null);
  const other = useOtherMain(action);
  return (
    <Section id="close" labelledBy="close-title">
      <SectionHead eyebrow={CLOSE.name} title={CLOSE.title} titleId="close-title" lead={CLOSE.lead} className="close-head" />
      <Caliper hours={TOTAL_SAVED} />
      <div className="close-action">
        <ButtonLink ref={action} href={PLAN_HREF} variant={other ? "second" : "main"} arrow>
          {PLAN_LABEL}
        </ButtonLink>
      </div>
    </Section>
  );
}
