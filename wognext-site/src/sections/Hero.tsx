/* ─────────────────────────────────────────────────────────
 * HERO STORYBOARD: THE MEETING (docs/HERO-STORYBOARD.md)
 *
 * Read top to bottom. Each value is ms after first paint.
 * Words and buttons are clickable from 0.
 *
 *   Tempo: one beat = 125ms. Every value below is a whole number of beats.
 *
 *     0ms   paper; two hairlines grow from both viewport edges toward the centre (the horizon)
 *   125ms   label fades in
 *   250ms   h1 line 1 rises out of its mask (4 beats); line 2 follows one beat later
 *   500ms   lead, buttons and note fade up 8px
 *   500ms   the hands arrive: Adam engraves in wrist → fingertip while sliding in 120px;
 *           the X-ray develops (ink 0 → 1) while sliding in 120px (8 beats); the horizon lines fade
 *  1500ms   hands at rest, gap open. Stillness for 4 beats (the held breath)
 *  2000ms   Adam's index lifts toward the gap (hand pivots 1.6° about the wrist, 5px forward)
 *  2250ms   the machine answers: the film plays from its red-leaving-board frame at 1.5× speed
 *  4500ms   the red reaches the tip. SPARK: one 1.5px red ring expands from the gap's midpoint (0 → 40px, 6 beats)
 *  4500ms   the engraving near Adam's fingertip warms for 5 beats (line density +10% at the tip)
 *  4625ms   PAYOFF 1: "pay off" underlines itself in red, left → right (4 beats)
 *  4750ms   PAYOFF 2: under the gap, "+50 hours a week" counts up 0 → 50 (8 beats), caption below it
 *  5750ms   PAYOFF 3: the main button answers once (arrow slides 4px out and back, fill deepens 6%)
 *  6250ms   the underline settles from red to ink (6 beats); the film's loop takes over at 1×
 *
 *  after:   each loop, when the red reaches the tip: a smaller spark ring (no recount)
 *           scrolling away parts the hands 24px each
 * ───────────────────────────────────────────────────────── */
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { ButtonLink } from "../components/Button";
import { EngravedHand } from "../figures/EngravedHand";
import { FILM_EXISTS, Film } from "../components/Film";
import { HERO, PLAN_HREF, PLAN_LABEL } from "../content";
import { reducedMotion, springLinear } from "../motion";
import { TOTAL_SAVED } from "../workline.model";

const BEAT = 125; // ms; the page's one tempo (--beat)
const TIMING = {
  horizon: 0 * BEAT, // hairlines grow from both edges toward the centre
  label: 1 * BEAT, // label fades in
  headline: 2 * BEAT, // h1 line 1 rises; line 2 one beat later
  call: 4 * BEAT, // lead, buttons and note fade up
  handsArrive: 4 * BEAT, // both hands slide in; Adam cut in; X-ray develops
  handsRest: 12 * BEAT, // hands at rest, the gap open, stillness
  humanReaches: 16 * BEAT, // Adam's index lifts toward the gap
  machineAnswers: 18 * BEAT, // film plays from the red-leaves-board frame at 1.5×
  spark: 36 * BEAT, // red at the tip (synced to the video's own time); ring from the gap
  tipWarms: 36 * BEAT, // engraving density rises near Adam's fingertip (with the shader)
  promiseMarks: 37 * BEAT, // "pay off" underline draws in red
  hoursCount: 38 * BEAT, // "+50 hours a week" counts up under the gap
  buttonAnswers: 46 * BEAT, // main button's arrow and fill respond once
  settle: 50 * BEAT, // underline red → ink; film loop at 1×
};

/* Hairline horizon: two lines from the viewport edges toward the gap */
const HORIZON = { growMs: 7 * BEAT, stopShort: 0.06, fadeAtMs: TIMING.handsArrive + 3 * BEAT, fadeMs: 4 * BEAT };
/* Headline */
const HEADLINE = { riseMs: 4 * BEAT, lineStagger: 1 * BEAT };
/* Lead, buttons and note */
const CALL = { offsetY: "var(--settle)" /* 8 px */, ms: 4 * BEAT, stagger: 1 * BEAT };
/* The two hands */
const HANDS = { slidePx: 120, slideMs: 8 * BEAT, developMs: 8 * BEAT };
/* Adam's reach (human initiative) */
const REACH = { pivotDeg: 1.6, forwardPx: 5, ms: 5 * BEAT, token: "var(--dur-settle)" /* the same 5 beats */ };
/* The machine's answer */
const ANSWER = { startAt: 2.3, rate: 1.5 };
/** Seconds into the film when its red reaches the tip, measured at 1×. From 2.3 s at 1.5× that is
 *  2.27 s after play, which lands on the 36-beat spark. */
const RED_AT_TIP = 5.7;
/* The spark at the gap */
const SPARK = { ringTo: 40, ms: 6 * BEAT, fadeFrom: 0.9, loopRingTo: 24 };
/* Payoff */
const PROMISE = { drawMs: 4 * BEAT, settleToInkMs: 6 * BEAT };
const HOURS = { value: TOTAL_SAVED, countMs: 8 * BEAT };
const BUTTON = { arrowPx: 4, ms: 3 * BEAT };

const STAGES = [
  "idle",
  "horizon",
  "label",
  "headline",
  "call",
  "handsRest",
  "humanReaches",
  "machineAnswers",
  "spark",
  "promiseMarks",
  "hoursCount",
  "buttonAnswers",
  "settle",
] as const;
type Stage = (typeof STAGES)[number];
const FINAL = STAGES.length - 1;
const at = (s: Stage) => STAGES.indexOf(s);

/**
 * The point halfway between the two fingertips as they are when the red arrives, in the band's own
 * pixels: Adam's tip carried through his reach (the computed transform about its origin), and the
 * robot's tip at its reach in the film (or at rest when only the poster shows).
 */
function gapMidpoint(band: HTMLElement, filmPlays: boolean) {
  const adam = band.querySelector<HTMLElement>(".creation-adam .hand-reach");
  const film = band.querySelector<HTMLElement>(".creation-film .hand-enter");
  if (!adam || !film) return null;
  const css = getComputedStyle(band);
  const n = (name: string) => parseFloat(css.getPropertyValue(name));
  const b = band.getBoundingClientRect();
  // Adam's box without his reach: his parent isn't transformed once the hands have arrived.
  const a = (adam.parentElement ?? adam).getBoundingClientRect();
  const st = getComputedStyle(adam);
  const [ox, oy] = st.transformOrigin.split(" ").map(parseFloat);
  const m = new DOMMatrix(st.transform === "none" ? undefined : st.transform);
  const tip = m.transformPoint(new DOMPoint(n("--hand-tip-x") * a.width - ox, n("--hand-tip-y") * a.height - oy));
  const adamX = a.left + ox + tip.x;
  const adamY = a.top + oy + tip.y;
  const f = film.getBoundingClientRect();
  const robotX = f.left + n(filmPlays ? "--robot-reach-x" : "--robot-tip-x") * f.width;
  const robotY = f.top + n(filmPlays ? "--robot-reach-y" : "--robot-tip-y") * f.height;
  return { x: (adamX + robotX) / 2 - b.left, y: (adamY + robotY) / 2 - b.top };
}

/* Adam's arm, upper arm to fingertip, engraved live from a baked tone texture (scripts/engrave-bake.py); the tip matches
   --hand-tip-x and --hand-tip-y in hero.css */
const ADAM = {
  tone: "/media/adam-arm-tone.png",
  still: "/media/adam-arm-engrave.webp",
  width: 1544,
  height: 446,
  tip: { x: 0.9981, y: 0.4417 },
  wrist: 0.746, // --adam-hand in hero.css is the tip minus this
};
/* The engraving near his fingertip warms at the spark */
const WARM = { ms: 5 * BEAT };

/**
 * One screen, built like the fresco around the gap: the headline, the two hands meeting at the
 * centre, the hours they give back, then the call.
 */
export function Hero() {
  const [stage, setStage] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const [still, setStill] = useState(false);
  const [run, setRun] = useState(0); // bumped by the dev replay
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const cta = useRef<HTMLAnchorElement>(null);
  const hoursDigits = useRef<HTMLSpanElement>(null);
  const reached = (s: Stage) => stage >= at(s);

  const fireRing = useCallback((to: number) => {
    const el = ring.current;
    const band = root.current?.querySelector<HTMLElement>(".creation-in");
    if (!el || !band) return;
    const at = gapMidpoint(band, FILM_EXISTS);
    const svg = el.ownerSVGElement;
    if (svg && at) {
      svg.style.left = `${at.x}px`;
      svg.style.top = `${at.y}px`;
    }
    // It grows with the page's out-curve; its ink stays strong while it grows, then lets go.
    el.animate([{ transform: "scale(0)" }, { transform: `scale(${to / SPARK.ringTo})` }], {
      duration: SPARK.ms,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      fill: "forwards",
    });
    el.animate([{ opacity: SPARK.fadeFrom }, { opacity: 0 }], {
      duration: SPARK.ms,
      easing: "cubic-bezier(0.55, 0, 1, 0.45)",
      fill: "forwards",
    });
  }, []);

  // The one timeline: a timeout per stage, from TIMING.
  useEffect(() => {
    const isStill = reducedMotion();
    setStill(isStill);
    setSkipped(false);
    if (isStill) {
      setStage(FINAL);
      return;
    }
    setStage(0);
    (window as unknown as { __heroT0: number }).__heroT0 = performance.now();
    const times: Record<Exclude<Stage, "idle">, number> = {
      horizon: TIMING.horizon,
      label: TIMING.label,
      headline: TIMING.headline,
      call: TIMING.call,
      handsRest: TIMING.handsRest,
      humanReaches: TIMING.humanReaches,
      machineAnswers: TIMING.machineAnswers,
      spark: TIMING.spark,
      promiseMarks: TIMING.promiseMarks,
      hoursCount: TIMING.hoursCount,
      buttonAnswers: TIMING.buttonAnswers,
      settle: TIMING.settle,
    };
    const ids = Object.entries(times).map(([name, ms]) => window.setTimeout(() => setStage(at(name as Stage)), Math.max(ms, 16)));

    // Anything the visitor does before the settle jumps to the final state over 200 ms.
    const skip = () => {
      ids.forEach(clearTimeout);
      setSkipped(true);
      setStage(FINAL);
    };
    const opts = { once: true, passive: true } as const;
    window.addEventListener("wheel", skip, opts);
    window.addEventListener("touchmove", skip, opts);
    window.addEventListener("keydown", skip, opts);
    window.addEventListener("pointerdown", skip, opts);
    const done = window.setTimeout(() => {
      ["wheel", "touchmove", "keydown", "pointerdown"].forEach((e) => window.removeEventListener(e, skip));
    }, TIMING.settle);
    return () => {
      ids.forEach(clearTimeout);
      clearTimeout(done);
      ["wheel", "touchmove", "keydown", "pointerdown"].forEach((e) => window.removeEventListener(e, skip));
    };
  }, [run]);

  // The machine: held on frame 0 while it develops, then driven; back to 1× at the settle.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (stage < at("machineAnswers")) {
      v.pause();
      v.currentTime = 0;
    } else if (stage === at("machineAnswers") && !skipped) {
      v.currentTime = ANSWER.startAt;
      v.playbackRate = ANSWER.rate;
      v.play().catch(() => {});
    } else if (stage === FINAL) {
      v.playbackRate = 1;
      if (v.paused && !still) v.play().catch(() => {});
    }
  }, [stage, skipped, still]);

  // The spark: from the video's own time when it exists, otherwise on the beat.
  useEffect(() => {
    if (still) return;
    const v = video.current as (HTMLVideoElement & { requestVideoFrameCallback?: (cb: (now: number, meta: { mediaTime: number }) => void) => number }) | null;
    if (v && v.requestVideoFrameCallback && FILM_EXISTS) {
      let last = 0;
      let first = true;
      let id = 0;
      const watch = (_: number, meta: { mediaTime: number }) => {
        if (last < RED_AT_TIP && meta.mediaTime >= RED_AT_TIP && !v.paused) {
          if (first && !skipped) setStage((s) => Math.max(s, at("spark")));
          fireRing(first && !skipped ? SPARK.ringTo : SPARK.loopRingTo);
          first = false;
        }
        last = meta.mediaTime;
        id = v.requestVideoFrameCallback!(watch);
      };
      id = v.requestVideoFrameCallback(watch);
      return () => (v as unknown as { cancelVideoFrameCallback?: (id: number) => void }).cancelVideoFrameCallback?.(id);
    }
    if (stage === at("spark") && !skipped) fireRing(SPARK.ringTo); // until the film lands
  }, [stage, skipped, still, fireRing]);

  // The hours count up under the gap.
  useEffect(() => {
    const el = hoursDigits.current;
    if (!el) return;
    if (stage < at("hoursCount")) {
      el.textContent = "0";
      return;
    }
    if (stage === at("hoursCount") && !skipped) {
      const t0 = performance.now();
      let id = 0;
      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / HOURS.countMs);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(HOURS.value * eased));
        if (p < 1) id = requestAnimationFrame(step);
      };
      id = requestAnimationFrame(step);
      return () => cancelAnimationFrame(id);
    }
    el.textContent = String(HOURS.value);
  }, [stage, skipped]);

  // The main button answers once.
  useEffect(() => {
    if (stage !== at("buttonAnswers") || skipped) return;
    const btn = cta.current;
    if (!btn) return;
    const deep = getComputedStyle(document.documentElement).getPropertyValue("--signal-hover").trim();
    const base = getComputedStyle(btn).backgroundColor;
    btn.animate([{ backgroundColor: base }, { backgroundColor: deep }, { backgroundColor: base }], { duration: BUTTON.ms, easing: "ease-in-out" });
    btn.querySelector(".btn-arrow")?.animate([{ transform: "none" }, { transform: `translateX(${BUTTON.arrowPx}px)` }, { transform: "none" }], {
      duration: BUTTON.ms,
      easing: "ease-in-out",
    });
  }, [stage, skipped]);

  // Development: ?replay shows a button that plays the opening again.
  const replayable = import.meta.env.DEV && typeof window !== "undefined" && window.location.search.includes("replay");

  const [line1, line2] = HERO.title;
  const promiseAt = line2.indexOf(HERO.promise);
  const timing = {
    "--hz-grow": `${HORIZON.growMs}ms`,
    "--hz-stop": HORIZON.stopShort,
    "--hz-fade-at": `${HORIZON.fadeAtMs - TIMING.handsArrive}ms`, // after the hands set off
    "--hz-fade": `${HORIZON.fadeMs}ms`,
    "--hl-rise": `${HEADLINE.riseMs}ms`,
    "--hl-stagger": `${HEADLINE.lineStagger}ms`,
    "--call-ms": `${CALL.ms}ms`,
    "--call-stagger": `${CALL.stagger}ms`,
    "--call-y": CALL.offsetY,
    "--hands-ms": `${HANDS.slideMs}ms`,
    "--hands-slide": `${HANDS.slidePx}px`,
    "--develop-ms": `${HANDS.developMs}ms`,
    "--promise-ms": `${PROMISE.drawMs}ms`,
    "--reach-ms": REACH.token,
    "--reach-ease": springLinear(170, 26, REACH.ms), // the page spring (--spring-stiffness, --spring-damping)
    "--reach": `translateX(${REACH.forwardPx}px) rotate(${-REACH.pivotDeg}deg)`,
    "--promise-ink-ms": `${PROMISE.settleToInkMs}ms`,
  } as CSSProperties;

  return (
    <section
      ref={root}
      className="hero"
      aria-labelledby="hero-title"
      style={timing}
      data-stage={STAGES[stage]}
      data-skipped={skipped || undefined}
      data-still={still || undefined}
      data-horizon={reached("horizon") || undefined}
      data-label={reached("label") || undefined}
      data-headline={reached("headline") || undefined}
      data-call={reached("call") || undefined}
      data-hands={reached("call") || undefined}
      data-reached={reached("humanReaches") || undefined}
      data-marked={reached("promiseMarks") || undefined}
      data-hours={reached("hoursCount") || undefined}
      data-settled={reached("settle") || undefined}
    >
      <div className="container hero-head">
        <p className="label hero-label">{HERO.label}</p>
        <h1 id="hero-title" className="display">
          <span className="display-line">
            <span>{line1}</span>
          </span>
          <span className="display-line">
            <span>
              {line2.slice(0, promiseAt)}
              <span className="promise">{HERO.promise}</span>
              {line2.slice(promiseAt + HERO.promise.length)}
            </span>
          </span>
        </h1>
      </div>

      {/* Full bleed. Each hand is placed from its measured fingertip and sized so the two hands are
          the same length, wrist to tip; the tips meet at the band's centre with a small gap. */}
      <div className="creation" role="img" aria-label={HERO.alt}>
        <div className="creation-in">
          <span className="horizon horizon-left" aria-hidden="true" />
          <span className="horizon horizon-right" aria-hidden="true" />
          <div className="creation-adam">
            <div className="hand-scroll">
              <div className="hand-enter">
                <div className="hand-reach">
                  <EngravedHand
                    {...ADAM}
                    reveal={{ on: reached("call"), ms: HANDS.slideMs, instant: skipped }}
                    warm={{ on: reached("spark") && !skipped, ms: WARM.ms }} // tipWarms is the spark's beat
                  />
                </div>
              </div>
            </div>
          </div>
          <div className="creation-film">
            <div className="hand-scroll">
              <div className="hand-enter">
                <Film ref={video} still={still} />
              </div>
            </div>
          </div>
          <svg className="spark" viewBox="-48 -48 96 96" aria-hidden="true">
            <circle ref={ring} r={SPARK.ringTo} />
          </svg>
          {still && <span className="spark-point" aria-hidden="true" />}
        </div>
      </div>

      <p className="hero-hours">
        <span className="hours-value">
          <span aria-hidden="true">
            {HERO.hours.split("{n}")[0]}
            <span ref={hoursDigits}>0</span>
            {HERO.hours.split("{n}")[1]}
          </span>
          <span className="visually-hidden">{HERO.hours.replace("{n}", String(HOURS.value))}</span>
        </span>
        <span className="hours-caption">{HERO.hoursCaption}</span>
      </p>

      <div className="container hero-foot">
        <p className="lead">{HERO.lead}</p>
        <div className="hero-actions">
          <ButtonLink id="hero-cta" ref={cta} href={PLAN_HREF}>
            {PLAN_LABEL}
          </ButtonLink>
          <ButtonLink href={HERO.second.href} variant="second">
            {HERO.second.label}
          </ButtonLink>
        </div>
        <p className="hero-note">{HERO.note}</p>
      </div>

      {replayable && (
        <button type="button" className="hero-replay" onClick={() => setRun((r) => r + 1)}>
          Replay
        </button>
      )}
    </section>
  );
}
