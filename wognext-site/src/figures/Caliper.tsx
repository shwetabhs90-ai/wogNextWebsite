import { useEffect, useMemo, useRef, useState } from "react";
import { RollingNumber } from "../components/RollingNumber";
import { CLOSE } from "../content";
import { BEAT, springLinear } from "../motion";
import { beat, curve } from "./workline-motion";
import { useNear } from "./workline-near";
import "./workline.css";

/*
 * FIG. 7, the caliper ("Close the gap"). The scroll closes it as the visitor brings it into place: the
 * slider starts as the card's top edge enters the viewport, and follows the scroll until 3 h of gap are
 * left, as the card's centre reaches the centre of the visible area under the header (where the eye
 * is, at any viewport height). There the last 3 h are pulled shut on their own, accelerating, like a
 * magnet or a lock clicking, and the touch lands:
 *   the slider recoils (a 4 px dent, springing back 1.5 px open, at rest in 4 beats) and the contact
 *   faces bloom about 8 px past their edges and pull back into their steady red over 5 beats;
 *   the payoff, "+50 hours back" at h2 size with "+50" in red, rolls up from +0 on the hero's drums
 *   in the card's bare upper right (a phone: centred above the caliper), running past and settling
 *   back; the corner readout, the instrument's dial, reads "+50 h back";
 *   the hint becomes "Closed", and the band underlines "Training closes it." (onClose).
 * Scrolling back pulls the slider open again smoothly, fades the payoff out and restores the readout
 * and hint quietly; the next close rolls the payoff again.
 * Once shut, a tap or Space (or Enter) on the caliper plays the snap again: the slider opens 10 h along
 * the beam (2 beats, --ease-out), with the faces plain, the payoff gone and the readout at 10 h, then is
 * pulled shut (1.5 beats, the pull's curve) and the touch lands as before: recoil, bloom and payoff.
 *
 * CSS moves the slider with a view timeline on the card (close.css); where the browser has none, this
 * script moves it from the scroll instead. Under reduced motion (no `motion` class) it shows the closed,
 * rewarded state.
 */
type Art = typeof import("./caliper-art");

/** The gap left, in hours, when the card has fully arrived: the pull closes the rest. */
const SNAP_HOURS = 3;
/** The pull: accelerating into the jaw (there is no ease-in token; this is its curve). */
const PULL = { beats: 1.5, easing: "cubic-bezier(0.55, 0, 0.9, 0.35)" };
/** Arrived: the card centred under the header, within 1.5 px (the page scrolls in whole pixels). */
const ARRIVED_PX = 1.5;
/** How far back the scroll has to go before the jaws reopen, so they never flicker at the line. */
const REOPEN_BELOW = 0.97;

/**
 * The recoil, over 4 beats: a damped spring's offset along the beam as a share of the dent (the first
 * trough is -1), from the touch to rest. Its damping comes from the bounce: the rebound comes back open
 * by 1.5 px for a 4 px dent, so successive extremes fall by 0.375; two cycles leave under 0.1 px.
 */
const RECOIL = (() => {
  const steps = 40;
  const cycles = 2;
  const w = Math.PI * 2 * cycles;
  const tau = Math.PI / Math.log(4 / 1.5) / w;
  const raw = Array.from({ length: steps + 1 }, (_, i) => -Math.exp(-i / steps / tau) * Math.sin((w * i) / steps));
  const trough = -Math.min(...raw);
  return raw.map((v) => v / trough);
})();
/** At 1440 px one world unit along the beam is about 2.3 CSS px: the dent is about 4 px there. */
const DENT = 1.75;
/** How far the flash blooms past the jaw faces, in the drawing's units (about 8 CSS px at 1440). */
const BLOOM = 9;
/** The replayed snap: how far a tap opens the jaws, in hours, and how long it takes to open. */
const RESNAP = { hours: 10, beats: 2 };

/**
 * The payoff's drums roll over --dur-reveal (6 beats, the drums' token) on a spring set through
 * --roll-ease, as Savings sets its own: this one is underdamped, so the number runs past and settles
 * back (about a 16 % overshoot, peaking near 2.4 beats, settled by 6).
 */
const ROLL_EASE = springLinear(144, 12, 6 * BEAT);

const still = () => typeof document !== "undefined" && !document.documentElement.classList.contains("motion");

export function Caliper({ hours, onClose }: { hours: number; onClose?: () => void }) {
  const card = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const near = useNear(stage);
  const [art, setArt] = useState<Art | null>(null);
  const [gap, setGap] = useState(hours);
  // The reward: 0 none; 1 shown at "+0"; 2 rolled up to the hours. `jump` lands it without rolling.
  const [reward, setReward] = useState(() => (still() ? 2 : 0));
  const [jump, setJump] = useState(false);
  // Shut and ready to be tapped: the caliper takes focus and a tap replays the snap.
  const [tap, setTap] = useState(false);
  const resnapRef = useRef<(() => void) | null>(null);
  // A fine pointer reads the tap in the hint; on touch the hint stays short.
  const [fine] = useState(() => typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (still()) closeRef.current?.();
  }, []);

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
    const box = card.current;
    if (!el || !box || !art || still()) return;
    const css = CSS.supports("animation-timeline: view()");
    const sliders = Array.from(el.querySelectorAll<SVGGElement>('[data-part="slider"]'));
    // The header covers the top of the viewport: the visible area is under it (as close.css's inset).
    const headerH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 0;
    // One world unit along the beam, on screen (OPEN is the full travel, 2 units an hour).
    const unit = { x: art.OPEN.x / (art.OPEN.hours * 2), y: art.OPEN.y / (art.OPEN.hours * 2) };
    const along = (u: number) => `translate(${(unit.x * u).toFixed(2)}px, ${(unit.y * u).toFixed(2)}px)`;
    const rest = SNAP_HOURS * 2; // world units the scroll leaves open
    let frame = 0;
    let shut = false;
    let pulls: Animation[] = [];
    let snap: Animation[] = [];

    const touch = () => {
      const recoil = RECOIL.map((u) => ({ transform: along(u * DENT) }));
      for (const g of sliders) g.animate(recoil, { duration: 4 * beat(), composite: "add" });
      const red = getComputedStyle(el).getPropertyValue("--signal").trim();
      const glow = (near: number, far: number, lift: number) => ({ filter: `drop-shadow(0 0 ${near}px ${red}) drop-shadow(0 0 ${far}px ${red}) brightness(${lift})` });
      for (const face of el.querySelectorAll(".cl-contact")) {
        // It blooms out within a beat, then pulls back into the line.
        face.animate([{ ...glow(0, 0, 1.2) }, { ...glow(BLOOM / 2, BLOOM, 1.4), offset: 0.2, easing: curve("--ease-out") }, { ...glow(0, 0, 1) }], { duration: 5 * beat(), easing: "linear" });
      }
    };
    const reward = (instant: boolean) => {
      el.dataset.shut = "";
      setTap(true);
      setGap(0);
      setJump(instant);
      setReward(1);
      // A frame at "+0", then the drums roll up to the hours.
      requestAnimationFrame(() => requestAnimationFrame(() => setReward(2)));
      closeRef.current?.();
    };
    // Shut: the last 3 h are pulled closed, then the touch; `instant` when the page opens already past.
    const close = (instant: boolean) => {
      shut = true;
      pulls = sliders.map((g) => g.animate([{ transform: along(0) }, { transform: along(-rest) }], { duration: instant ? 0 : PULL.beats * beat(), easing: PULL.easing, composite: "add", fill: "forwards" }));
      if (instant) return reward(true);
      pulls[0].onfinish = () => {
        if (!shut) return;
        touch();
        reward(false);
      };
    };
    // Reopen: the pull runs back, smoothly; the readout and hint go back quietly.
    const open = () => {
      shut = false;
      for (const a of snap) a.cancel();
      snap = [];
      setTap(false);
      for (const a of pulls) {
        a.onfinish = () => a.cancel();
        a.reverse();
      }
      pulls = [];
      delete el.dataset.shut;
      setReward(0);
      setJump(false);
    };

    // A tap on the shut caliper: open 10 h, pull shut, and the touch lands again. Added on top of the
    // pull, so the scroll can still take over (open() cancels it).
    const resnap = () => {
      if (!shut || snap.length) return;
      const wide = RESNAP.hours * 2;
      const opening = RESNAP.beats / (RESNAP.beats + PULL.beats);
      delete el.dataset.shut;
      setReward(0);
      setJump(false);
      setGap(RESNAP.hours);
      snap = sliders.map((g) =>
        g.animate(
          [
            { transform: along(0), easing: curve("--ease-out") },
            { transform: along(wide), offset: opening, easing: PULL.easing },
            { transform: along(0) },
          ],
          { duration: (RESNAP.beats + PULL.beats) * beat(), composite: "add" },
        ),
      );
      snap[0].onfinish = () => {
        snap = [];
        if (!shut) return;
        touch();
        reward(false);
      };
    };
    resnapRef.current = resnap;

    const set = (first = false) => {
      frame = 0;
      const r = box.getBoundingClientRect();
      const vh = window.innerHeight;
      // From the card's top entering at the bottom to its centre at the centre of the visible area.
      const reach = (vh - headerH()) / 2 + r.height / 2;
      const p = Math.min(1, Math.max(0, (vh - r.top) / reach));
      if (!css) {
        const left = (1 - p) * (art.OPEN.hours * 2 - rest) + rest; // world units open, before the pull
        for (const g of sliders) g.style.transform = along(left);
      }
      if (!shut && vh - r.top >= reach - ARRIVED_PX) close(first);
      else if (shut && p < REOPEN_BELOW) open();
      if (!shut) setGap(Math.round(SNAP_HOURS + (hours - SNAP_HOURS) * (1 - p)));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(() => set());
    };
    set(true);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      for (const a of pulls) a.cancel();
      for (const a of snap) a.cancel();
      resnapRef.current = null;
    };
  }, [art, hours]);

  const travel = art ? ({ "--cl-x": `${art.OPEN.x}px`, "--cl-y": `${art.OPEN.y}px`, "--cl-rest": SNAP_HOURS / art.OPEN.hours } as React.CSSProperties) : undefined;
  const [sign, num] = CLOSE.payoff.number.split("{n}");
  const [before, after] = CLOSE.back.split("{n}");

  return (
    <figure ref={card} className="plate figure-card cl-card" style={travel} data-rewarded={reward > 0 || undefined} aria-label="Fig. 7, Caliper">
      <div className="figure-corners" aria-hidden="true">
        <span className="label">Fig. 7</span>
        <span className="label">Caliper</span>
      </div>
      {/* The payoff: the touch's headline. Decorative here; the figure's label says it. */}
      <p className="cl-payoff" aria-hidden="true" style={{ ["--roll-ease" as string]: ROLL_EASE }}>
        <span className="cl-payoff-number">
          {sign}
          <RollingNumber text={String(hours)} rest={reward < 2} jump={jump} />
          {num}
        </span>
        <span className="cl-payoff-unit">{CLOSE.payoff.unit}</span>
      </p>
      <div
        ref={stage}
        className="cl"
        data-shut={still() ? "" : undefined}
        data-tap={tap || undefined}
        tabIndex={tap ? 0 : undefined}
        onClick={() => resnapRef.current?.()}
        onKeyDown={(e) => {
          if (e.key !== " " && e.key !== "Enter") return;
          e.preventDefault();
          resnapRef.current?.();
        }}
        role={tap ? "button" : "img"}
        aria-label={tap ? CLOSE.closedName : `A vernier caliper on its stand. As the card comes into view its slider closes the gap between its jaws from ${hours} hours to none; at the touch the jaws light red and the readout shows ${hours} hours back.`}
        dangerouslySetInnerHTML={html}
      />
      <div className="figure-corners" aria-hidden="true">
        <span className="label">{reward ? (tap && fine ? CLOSE.closedTap : CLOSE.closedHint) : CLOSE.hint}</span>
        <span className="number figure-value">
          {reward ? (
            <>
              {before}
              <RollingNumber text={String(hours)} rest={reward < 2} jump={jump} />
              {after}
            </>
          ) : (
            CLOSE.gap.replace("{n}", String(gap))
          )}
        </span>
      </div>
    </figure>
  );
}
