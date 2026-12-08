import { useEffect, useRef, useState } from "react";
import { ButtonLink } from "../components/Button";
import { Section, SectionHead } from "../components/Section";
import { CLOSE, PLAN_HREF, PLAN_LABEL } from "../content";
import { Caliper } from "../figures/Caliper";
import { TOTAL_SAVED } from "../workline.model";

/*
 * "Close the gap" (DIRECTION.md, Close the gap). The verb is close, and the scroll does it: FIG. 7, a
 * vernier caliper, closes its jaws as its card comes into view, snaps shut, and its readout counts
 * the gap down and pays back the example team's 50 hours a week (src/figures/Caliper.tsx). The lead says
 * what closes it; when the jaws touch, "Training closes it." is underlined in red, drawn left to right
 * (--dur-grow), and the underline stays. The page's main action follows the card.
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
  const [marked, setMarked] = useState(false);
  const at = CLOSE.lead.lastIndexOf(CLOSE.leadMark);
  const lead =
    at < 0 ? (
      CLOSE.lead
    ) : (
      <>
        {CLOSE.lead.slice(0, at)}
        <span className="close-mark" data-drawn={marked || undefined}>
          {CLOSE.leadMark}
        </span>
        {CLOSE.lead.slice(at + CLOSE.leadMark.length)}
      </>
    );
  return (
    <Section id="close" labelledBy="close-title">
      <SectionHead eyebrow={CLOSE.name} title={CLOSE.title} titleId="close-title" lead={lead} className="close-head" />
      <Caliper hours={TOTAL_SAVED} onClose={() => setMarked(true)} />
      <div className="close-action">
        <ButtonLink ref={action} href={PLAN_HREF} variant={other ? "second" : "main"} arrow>
          {PLAN_LABEL}
        </ButtonLink>
      </div>
    </Section>
  );
}
