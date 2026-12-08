import { Section, SectionHead } from "../components/Section";
import { CLOSE } from "../content";
import { Caliper } from "../figures/Caliper";
import { TOTAL_SAVED } from "../workline.model";

/*
 * "Close the gap" (DIRECTION.md, Close the gap). The verb is close, and the scroll does it: FIG. 7, a
 * vernier caliper, closes its jaws as the band comes to the middle of the screen, and its readout counts
 * the gap down from the example team's 50 hours a week to none (src/figures/Caliper.tsx).
 */
export function CloseGap() {
  return (
    <Section id="close" labelledBy="close-title">
      <SectionHead eyebrow={CLOSE.name} title={CLOSE.title} titleId="close-title" className="close-head" />
      <Caliper hours={TOTAL_SAVED} />
    </Section>
  );
}
