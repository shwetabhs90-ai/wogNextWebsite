/* ─────────────────────────────────────────────────────────
 * HERO STORYBOARD v3.1: THE VISITOR MAKES THE MEETING (docs/HERO-STORYBOARD.md, v3 and v3.1)
 * One beat = 125ms. Words and buttons are static and readable from 0: nobody waits to read.
 *
 *  by itself:
 *     0ms   paper (a faint grain), words in place; Adam held back, the gap wide (about 140 px at 1440)
 *     0ms   Adam ENGRAVES in (16 beats); the machine GENERATES out of its grain cloud (20 beats)
 *  2500ms   both hands present; the video takes over from frame 0
 *  2750ms   the machine answers: red runs down its finger at 2x and HOLDS just short of the tip
 *  ~4.3 s   READY: the tip glows and breathes; under the gap, "01 · Your team has the tools" and the hint
 *
 *  the reach, the visitor's (reach.ts: one number, 0 → 1, on the page spring):
 *           scroll through the hero (desktop: a 60 vh pin, 45 % of it the reach; phones: no pin, the hero
 *           scrolling out), or drag Adam's hand, or the button in the gap (Enter, Space, →; a tap on touch)
 *  0 → 1    his arm travels to the gap, the last 15 % slowing; his index lifts over the last 30 %;
 *           the step line turns to "02 · We train them on their own work"; under a 24 px gap the spark crackles
 *  1        CONTACT, latched once: the film plays on, the wave leaves the gap and carries the hero into its
 *           met state; "pay off" underlined and "+50 hours a week" uncovered by the same front
 *  +22 bts  at rest; the film loops at 1x; the cursor leans and sparks
 *
 *  back up: the arm eases back, the gap reopens, what was earned stays; under reach 0.6 the spark re-arms
 *           and the next crossing rings it (a drag or the button keeps the gap closed for good)
 *  early scroll: the arrival finishes at once first; a half-drawn arm never moves
 * ───────────────────────────────────────────────────────── */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from "react";
import { ButtonLink } from "../components/Button";
import { RollingNumber } from "../components/RollingNumber";
import { FILM_EXISTS, Film, useFilm } from "../components/Film";
import { HERO, PLAN_HREF, PLAN_LABEL } from "../content";
import { HandsCanvas } from "../figures/HandsCanvas";
import { REACH, adamPose, bridge, enableReach, isBridged, onReach, reachGoal, resetReach, setDragReach, setScrollReach, travelPx } from "../figures/reach";
import { endWave, fireWave, onWave, resetWave, waveNow, wavePath } from "../figures/wave";
import { BEAT, reducedMotion, springLinear } from "../motion";
import { TOTAL_SAVED } from "../workline.model";

const TIMING = {
  arrive: 0 * BEAT, // Adam engraves in and the machine generates, together
  present: 20 * BEAT, // both hands present; the video takes over from frame 0
  prefetch: 21 * BEAT, // the film seeks to its start one beat early (the canvas holds frame 0), so it plays on the beat
  answers: 22 * BEAT, // the film plays from its red-leaves-board frame at 2×, and holds short of the tip
  settleAfter: 22 * BEAT, // after contact: the pull and the wave's 20 beats, then at rest
};

/* The two hands arrive in their own crafts, in parallel; neither slides */
const ENGRAVE = { ms: 16 * BEAT };
const GENERATE = { ms: 20 * BEAT };
/* Adam's lift, as the still frame shows it (in motion reach.ts poses him) */
const LIFT = { pivotDeg: REACH.lift.pivotDeg, forwardPx: REACH.lift.forwardPx, ms: 5 * BEAT, token: "var(--dur-settle)" };
/* The machine's answer */
const ANSWER = { startAt: 2.2, rate: 2 };
/** Seconds into the film when its red reaches the tip, measured at 1× */
const RED_AT_TIP = 5.7;
/** It holds a little before that, ready: a paused video overshoots by a frame or two (v3.1) */
const HOLD = RED_AT_TIP - 0.15;
/* The loop's small spark */
const SPARK = { ringTo: 40, ms: 6 * BEAT, fadeFrom: 0.9, loopRingTo: 24 };
/* The clock starts once the hands can draw (their images loaded), and never later than this */
const READY = { maxWaitMs: 12 * BEAT };
/* The engraving near his fingertip warms at contact */
const WARM = { ms: 5 * BEAT };
/* The runway: desktop pins the hero for 60 % of the viewport's height, the first 45 % of it the reach.
   Phones don't pin; the touch must land where the eye is (the art director, as for the caliper): the reach
   runs from scroll 0 until the hands' centre is 40 % down the visible height under the header, but never
   in less than 150 px of scroll (on a 390 x 844 phone that point is only 17 px away) and never so far that
   the hands start to pass under the header */
const RUNWAY = { pinVh: 0.6, reachShare: 0.75, phoneEye: 0.4, phoneMinPx: 150, phoneClearPx: 16, step2: 0.4, hintGone: 0.15 };
const HOURS = TOTAL_SAVED;

const STAGES = ["idle", "arrive", "present", "answers", "ready", "contact", "settle"] as const;
type Stage = (typeof STAGES)[number];
const FINAL = STAGES.length - 1;
const at = (s: Stage) => STAGES.indexOf(s);

/** The meeting has happened: told to the rest of the page once per load (the icon session swaps the favicon
 *  on it; docs/EGGS.md). At contact, or on load when the hero is still. */
let metTold = false;
function tellMet() {
  if (metTold) return;
  metTold = true;
  window.dispatchEvent(new CustomEvent("wog:met"));
}

/** Still: reduced motion, or the visitor asked to save data. No WebGL, no video, no pin: the met frame. */
const stillWanted = () =>
  reducedMotion() || Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

const headerHeight = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 64;

/**
 * The point halfway between the two fingertips at contact, in client px: Adam's tip at his contact pose
 * (reach.ts, reach 1) and the robot's tip at its reach in the film (or at rest when only the poster shows).
 */
function gapMidpoint(band: HTMLElement, filmPlays: boolean) {
  const box = band.querySelector<HTMLElement>(".creation-adam .hand-scroll");
  const film = band.querySelector<HTMLElement>(".creation-film .film");
  if (!box || !film) return null;
  const css = getComputedStyle(band);
  const n = (name: string) => parseFloat(css.getPropertyValue(name));
  const a = box.getBoundingClientRect();
  const ox = 0.746 * a.width;
  const oy = 0.17 * a.height;
  const tip = adamPose(1, band.clientWidth).transformPoint(new DOMPoint(n("--hand-tip-x") * a.width - ox, n("--hand-tip-y") * a.height - oy));
  const adamX = a.left + ox + tip.x;
  const adamY = a.top + oy + tip.y;
  const f = film.getBoundingClientRect();
  const robotX = f.left + n(filmPlays ? "--robot-reach-x" : "--robot-tip-x") * f.width;
  const robotY = f.top + n(filmPlays ? "--robot-reach-y" : "--robot-tip-y") * f.height;
  return { x: (adamX + robotX) / 2, y: (adamY + robotY) / 2 };
}

const PHONE = typeof window !== "undefined" && window.innerWidth <= 640;

/* Adam's arm, upper arm to fingertip: engraved from a baked tone texture (scripts/engrave-bake.py), or
   the baked engraving itself when still. The tip matches --hand-tip-x and --hand-tip-y in hero.css. */
const ADAM = {
  // phones load the engraving's textures at half size (97 KB against 199; 7fd72d5): the same fields, so
  // width and height stay the full size the shader's scales are in
  tone: PHONE ? "/media/adam-arm-tone-sm.webp" : "/media/adam-arm-tone.webp",
  flow: PHONE ? "/media/adam-arm-flow-sm.webp" : "/media/adam-arm-flow.webp",
  colour: "/media/adam-arm-colour.webp", // the fresco's own colour, under the cursor (art-in/adam-arm.png)
  still: "/media/adam-arm-engrave.webp",
  width: 1544,
  height: 446,
  tip: { x: 0.9981, y: 0.4428 },
  wrist: 0.746, // --adam-hand in hero.css is the tip minus this
};

function useMedia(query: string) {
  const [match, setMatch] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const set = () => setMatch(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, [query]);
  return match;
}

/**
 * One screen, built like the fresco around the gap: the headline, the two hands meeting at the
 * centre, the hours they give back, then the call. The visitor closes the gap.
 */
export function Hero() {
  const [stage, setStage] = useState(0);
  const [hurried, setHurried] = useState(false); // early scroll: the arrival finished at once
  const [still, setStill] = useState(() => typeof window !== "undefined" && stillWanted());
  const [run, setRun] = useState(0); // bumped by the dev replay
  const [pinned, setPinned] = useState(false);
  // The canvas reports when it can draw; the timeline waits for it (or READY.maxWaitMs).
  const [clock, setClock] = useState(false);
  const finePointer = useMedia("(hover: hover) and (pointer: fine)");
  const onReady = useCallback(() => setClock(true), []);
  useEffect(() => {
    const id = window.setTimeout(() => setClock(true), READY.maxWaitMs);
    return () => clearTimeout(id);
  }, []);
  const root = useRef<HTMLElement>(null);
  const runway = useRef<HTMLDivElement>(null);
  const adamBox = useRef<HTMLDivElement>(null);
  const filmBox = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const met = useRef(false);
  const armed = useRef(false);
  const stageRef = useRef(stage);
  stageRef.current = stage;
  const { poster, small } = useFilm(); // the film swaps to its small cut under 640 px
  const reached = (s: Stage) => stage >= at(s);

  const band = () => root.current?.querySelector<HTMLElement>(".creation-in") ?? null;

  const fireRing = useCallback((to: number) => {
    const el = ring.current;
    const b = band();
    if (!el || !b) return;
    const p = gapMidpoint(b, FILM_EXISTS);
    const svg = el.ownerSVGElement;
    if (svg && p) {
      const r = b.getBoundingClientRect();
      svg.style.left = `${p.x - r.left}px`;
      svg.style.top = `${p.y - r.top}px`;
    }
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

  // Contact, latched once: the film plays on from its hold, and the wave leaves the gap and has covered
  // the hero by the end of its 2.5 s. Fires even off screen (a fast fling still leaves the hero met).
  const contact = useCallback(() => {
    if (met.current) return;
    met.current = true;
    tellMet();
    setStage((s) => Math.max(s, at("contact")));
    const v = video.current;
    if (v) {
      v.playbackRate = 1;
      v.play().catch(() => {});
    }
    const b = band();
    const hero = root.current;
    const p = b && gapMidpoint(b, FILM_EXISTS);
    if (!hero || !p) return endWave();
    fireWave(p.x, p.y, hero.getBoundingClientRect());
  }, []);

  // The one timeline, up to the machine's answer: a timeout per stage, from TIMING.
  useEffect(() => {
    const isStill = stillWanted();
    setStill(isStill);
    met.current = false;
    armed.current = false;
    resetWave();
    resetReach();
    if (isStill) {
      met.current = true;
      tellMet();
      setStage(FINAL);
      endWave();
      return;
    }
    setStage(0);
    setHurried(false);
    if (!clock) return;
    (window as unknown as { __heroT0: number }).__heroT0 = performance.now();
    const times: Partial<Record<Stage, number>> = { arrive: TIMING.arrive, present: TIMING.present, answers: TIMING.answers };
    const ids = Object.entries(times).map(([name, ms]) =>
      window.setTimeout(() => setStage((s) => Math.max(s, at(name as Stage))), Math.max(ms, 16)),
    );
    return () => ids.forEach(clearTimeout);
  }, [run, clock]);

  // The rest after contact
  useEffect(() => {
    if (stage !== at("contact")) return;
    const id = window.setTimeout(() => setStage((s) => Math.max(s, FINAL)), TIMING.settleAfter);
    return () => clearTimeout(id);
  }, [stage]);

  // The machine: held on frame 0 while it settles; one beat before it plays it seeks to its start while the
  // canvas keeps showing frame 0, so the seek costs no time; then it answers at 2× and holds short of the tip.
  const ready = useCallback(() => {
    const v = video.current;
    if (v && !met.current) {
      v.pause();
      if (Math.abs(v.currentTime - HOLD) > 0.2) v.currentTime = HOLD;
    }
    setStage((s) => Math.max(s, at("ready")));
  }, []);
  useEffect(() => {
    const v = video.current;
    if (still) return;
    if (stage < at("answers")) {
      if (!v) return;
      v.pause();
      if (stage < at("present") && v.currentTime !== 0) v.currentTime = 0; // a seek even to the same frame costs a decode
      if (stage === at("present")) {
        const id = window.setTimeout(() => {
          v.currentTime = ANSWER.startAt;
        }, TIMING.prefetch - TIMING.present);
        return () => clearTimeout(id);
      }
    } else if (stage === at("answers")) {
      if (!v || !FILM_EXISTS) return void ready();
      if (Math.abs(v.currentTime - ANSWER.startAt) > 0.05) v.currentTime = ANSWER.startAt;
      v.playbackRate = ANSWER.rate;
      // iOS Low Power Mode refuses to play: go straight to the hold frame (the tip glow is the page's own)
      v.play().catch(() => ready());
      const rvfc = (v as HTMLVideoElement & { requestVideoFrameCallback?: unknown }).requestVideoFrameCallback;
      if (!rvfc) {
        const id = window.setTimeout(ready, ((HOLD - ANSWER.startAt) / ANSWER.rate) * 1000);
        return () => clearTimeout(id);
      }
    } else if (stage === FINAL && v) {
      v.playbackRate = 1;
      if (v.paused) v.play().catch(() => {});
    }
  }, [stage, still, ready]);

  // The film's own time: the hold before contact; after it, each loop's red at the tip rings the spark.
  // One watcher per video element (it reads the stage through a ref).
  useEffect(() => {
    if (still || !FILM_EXISTS) return;
    const v = video.current as (HTMLVideoElement & { requestVideoFrameCallback?: (cb: (now: number, meta: { mediaTime: number }) => void) => number }) | null;
    if (!v || !v.requestVideoFrameCallback) return;
    let last = v.currentTime;
    let id = 0;
    const watch = (_: number, meta: { mediaTime: number }) => {
      if (!met.current && stageRef.current === at("answers") && !v.paused && meta.mediaTime >= HOLD) ready();
      else if (met.current && last < RED_AT_TIP && meta.mediaTime >= RED_AT_TIP && !v.paused && stageRef.current === FINAL) fireRing(SPARK.loopRingTo);
      last = meta.mediaTime;
      id = v.requestVideoFrameCallback!(watch);
    };
    id = v.requestVideoFrameCallback(watch);
    return () => (v as unknown as { cancelVideoFrameCallback?: (id: number) => void }).cancelVideoFrameCallback?.(id);
  }, [still, run, small, fireRing, ready]); // a new video element when the film swaps

  // Reach may move once the machine is ready (or the arrival was hurried by an early scroll)
  useEffect(() => {
    enableReach(!still && stage >= at("ready"));
  }, [stage, still]);

  // Early scroll finishes the arrival first: the engraving and the generation complete at once, the film
  // goes to its hold, and only then does the arm move.
  const hurry = useCallback(() => {
    if (stageRef.current >= at("ready") || met.current) return;
    setHurried(true);
    ready();
  }, [ready]);

  // The reach as drawn: contact latches here, the repeat spark re-arms, the line under the gap changes
  useEffect(() => {
    if (still) return;
    return onReach((r) => {
      if (!met.current && r >= REACH.contactAt) contact();
      else if (met.current) {
        if (r < REACH.rearmBelow && !isBridged()) armed.current = true;
        else if (armed.current && r >= REACH.contactAt) {
          armed.current = false;
          fireRing(SPARK.loopRingTo);
        }
      }
      // the line under the gap and the hint change in place: nothing re-renders while the arm moves
      const hero = root.current;
      const now = HERO.steps[r >= RUNWAY.step2 ? 1 : 0];
      const n = hero?.querySelector<HTMLElement>(".hero-step-n");
      const text = hero?.querySelector<HTMLElement>(".hero-step-text");
      if (n && n.textContent !== now.n) n.textContent = now.n;
      if (text && text.textContent !== now.text) text.textContent = now.text;
      hero?.querySelector<HTMLElement>(".hero-hint")?.toggleAttribute("data-gone", r >= RUNWAY.hintGone);
    });
  }, [still, contact, fireRing]);

  // The runway: pin on desktop when the hero fits under the header, none on phones
  useEffect(() => {
    if (still) return void setPinned(false);
    const measure = () => {
      const hero = root.current;
      if (!hero) return;
      setPinned(window.innerWidth > 640 && hero.offsetHeight <= window.innerHeight - headerHeight() + 1);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [still, run]);
  // The scroll's reach, from a passive listener: the page is never scrolled for the visitor
  useEffect(() => {
    if (still) return;
    const onScroll = () => {
      const wrap = runway.current;
      const hero = root.current;
      if (!wrap || !hero) return;
      const start = wrap.getBoundingClientRect().top + window.scrollY - headerHeight(); // the hero meets the header
      const into = window.scrollY - start;
      let run = RUNWAY.pinVh * window.innerHeight * RUNWAY.reachShare;
      if (!pinned) {
        const bandEl = band();
        const b = bandEl?.getBoundingClientRect();
        const head = headerHeight();
        if (b) {
          const gapY = b.top + b.height / 2 + window.scrollY - start - head; // the gap, from where the runway starts
          const eye = RUNWAY.phoneEye * (window.innerHeight - head);
          const clear = b.top + window.scrollY - start - head - RUNWAY.phoneClearPx; // the band's top still under the header
          run = Math.min(Math.max(gapY - eye, RUNWAY.phoneMinPx), Math.max(clear, 60));
        } else run = RUNWAY.phoneMinPx;
      }
      wrap.dataset.run = String(Math.round(run)); // px of scroll from the gap's opening to the touch (for the proofs)
      const r = into / run;
      if (r > 0.02) hurry();
      setScrollReach(r);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [still, pinned, hurry]);

  // The drag (fine pointers): Adam's hand follows the pointer to the right; short of contact it springs back
  // to the scroll's reach; into contact, the gap stays closed
  const drag = useRef<{ x: number; from: number; travel: number } | null>(null);
  const onGrab = (e: RPointerEvent<HTMLDivElement>) => {
    if (still || met.current || e.button !== 0) return;
    hurry();
    const b = band();
    if (!b) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, from: reachGoal(), travel: travelPx(b.clientWidth) };
    e.currentTarget.dataset.dragging = "";
  };
  const onDrag = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const r = d.from + (e.clientX - d.x) / d.travel;
    if (r >= 1) {
      drag.current = null;
      delete e.currentTarget.dataset.dragging;
      bridge();
      return;
    }
    setDragReach(r);
  };
  const onDrop = (e: RPointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    drag.current = null;
    delete e.currentTarget.dataset.dragging;
    setDragReach(0);
  };
  // The bridge: the button in the gap (Enter, Space, →; a tap on touch). After contact it rings the spark.
  const onBridge = () => {
    if (still) return;
    if (met.current) return fireRing(SPARK.loopRingTo);
    hurry();
    bridge();
  };

  // The words are never displaced. The wave's own front (each side on its own radius) clips them, so its
  // band uncovers the underline under "pay off" and the hours as it passes.
  useEffect(() => {
    const hero = root.current;
    if (!hero) return;
    const revealed = () => Array.from(hero.querySelectorAll<HTMLElement>(".hero-hours, .promise"));
    let frame = 0;
    const paint = (now: number) => {
      frame = 0;
      const w = waveNow(now);
      for (const el of revealed()) {
        const r = el.getBoundingClientRect();
        // the underline is drawn below "pay off" (hero.css, .promise::after), so its circle is placed from there
        const top = el.classList.contains("promise") ? r.bottom + 0.06 * parseFloat(getComputedStyle(el).fontSize) : r.top;
        el.style.setProperty("--wave-r", `${Math.min(w.r, 1e5)}px`); // read by scripts/hero-contact.mjs
        el.style.setProperty("--wave-clip", wavePath(w, r.left, top));
      }
      hero.toggleAttribute("data-after", w.r >= 1e5);
      if (w.active) frame = requestAnimationFrame(paint);
    };
    const go = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    go();
    const off = onWave(go);
    return () => {
      off();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [run]);

  // Development: ?replay shows a button that plays the opening again.
  const replayable = import.meta.env.DEV && typeof window !== "undefined" && window.location.search.includes("replay");

  const [line1, line2] = HERO.title;
  const promiseAt = line2.indexOf(HERO.promise);
  const timing = {
    "--reach-ms": LIFT.token,
    "--reach-ease": springLinear(170, 26, LIFT.ms), // the page spring (--spring-stiffness, --spring-damping)
    "--reach": `translateX(${LIFT.forwardPx}px) rotate(${-LIFT.pivotDeg}deg)`,
  } as CSSProperties;
  const isMet = reached("contact");

  return (
    <div ref={runway} className="hero-runway" data-pin={pinned || undefined}>
      <section
        ref={root}
        className="hero"
        aria-labelledby="hero-title"
        style={timing}
        data-stage={STAGES[stage]}
        data-skipped={hurried || undefined}
        data-still={still || undefined}
        data-ready={(reached("ready") && !isMet) || undefined}
      >
        <div className="container hero-head">
          <p className="label">{HERO.label}</p>
          <h1 id="hero-title" className="display">
            <span className="display-line">{line1}</span>
            <span className="display-line">
              {line2.slice(0, promiseAt)}
              <span className="promise">{HERO.promise}</span>
              {line2.slice(promiseAt + HERO.promise.length)}
            </span>
          </h1>
        </div>

        {/* Full bleed. Each hand keeps its place as a box, placed from its measured fingertip at contact; the
            canvas draws Adam held back by the reach. When still, the boxes show the baked engraving and the
            film's poster, met. */}
        <div className="creation">
          <div className="creation-in">
            <div className="creation-figure" role="img" aria-label={HERO.alt}>
              <div className="creation-adam">
                <div className="hand-scroll">
                  <div className="hand-reach">
                    <div ref={adamBox} className="engraved" style={{ aspectRatio: `${ADAM.width} / ${ADAM.height}` }}>
                      {still && <img className="engraved-still" src={ADAM.still} alt="" width={ADAM.width} height={ADAM.height} decoding="async" />}
                    </div>
                  </div>
                </div>
              </div>
              <div className="creation-film">
                <div ref={filmBox} className="hand-scroll">
                  <Film ref={video} still={still} />
                  {!still && <span className="tip-glow" aria-hidden="true" />}
                </div>
              </div>
              <svg className="spark" viewBox="-48 -48 96 96" aria-hidden="true">
                <circle ref={ring} r={SPARK.ringTo} />
              </svg>
              {still && <span className="spark-point" aria-hidden="true" />}
            </div>
            {!still && (
              <>
                {/* the rail his fingertip travels, his hand to drag along it (fine pointers), and the button in
                    the gap that bridges it (Enter, Space, →; a tap on touch) */}
                <span className="reach-rail" aria-hidden="true" />
                <div className="reach-grab" aria-hidden="true" onPointerDown={onGrab} onPointerMove={onDrag} onPointerUp={onDrop} onPointerCancel={onDrop} />
                <button
                  type="button"
                  className="gap-bridge"
                  aria-label={HERO.bridge}
                  onClick={onBridge}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowRight") {
                      e.preventDefault();
                      onBridge();
                    }
                  }}
                />
              </>
            )}
          </div>
        </div>

        {/* Under the gap: the line that tells the story while the gap closes, then the payoff: "+50" in the
            hour counter's drums, rolling up as the wave uncovers it */}
        <div className="hero-payoff">
          {!still && (
            <p className="hero-steps" aria-hidden={isMet || undefined}>
              <span className="small hero-step">
                <span className="hero-step-n">{HERO.steps[0].n}</span>
                <span className="hero-step-text">{HERO.steps[0].text}</span>
              </span>
              <span className="fine hero-hint" data-on={reached("ready") || undefined}>
                {finePointer ? HERO.hint.fine : HERO.hint.touch}
              </span>
            </p>
          )}
          <p className="hero-hours">
            <span className="hours-line" aria-hidden="true">
              <span className="hours-big">
                {HERO.hours.split("{n}")[0]}
                <RollingNumber text={String(HOURS)} rest={!isMet} jump={still} />
              </span>
              <span className="hours-unit">{HERO.hours.split("{n}")[1].trim()}</span>
            </span>
            <span className="visually-hidden">{HERO.hours.replace("{n}", String(HOURS))}</span>
            <span className="hours-caption">{HERO.hoursCaption}</span>
          </p>
        </div>

        <div className="container hero-foot">
          <p className="lead">{HERO.lead}</p>
          <div className="hero-actions">
            <ButtonLink id="hero-cta" href={PLAN_HREF}>
              {PLAN_LABEL}
            </ButtonLink>
            <ButtonLink href={HERO.second.href} variant="second">
              {HERO.second.label}
            </ButtonLink>
          </div>
          <p className="hero-note">{HERO.note}</p>
        </div>

        {/* One canvas behind the whole hero, under the words: the paper grain, both hands and the wave */}
        {!still && (
          <HandsCanvas
            adam={adamBox}
            film={filmBox}
            video={video}
            tone={ADAM.tone}
            flow={ADAM.flow}
            colour={ADAM.colour}
            toneSize={ADAM}
            tip={ADAM.tip}
            wrist={ADAM.wrist}
            poster={poster}
            mask="/media/hero-wide-mask.webp"
            reveal={{ on: reached("arrive") || hurried, ms: ENGRAVE.ms, instant: hurried }}
            generate={{ on: reached("arrive") || hurried, ms: GENERATE.ms, instant: hurried }}
            warm={{ on: isMet, ms: WARM.ms }}
            hold={!reached("answers")}
            interactive={stage === FINAL && finePointer}
            onReady={onReady}
          />
        )}

        {replayable && (
          <button type="button" className="hero-replay" onClick={() => setRun((r) => r + 1)}>
            Replay
          </button>
        )}
      </section>
      {/* the pinned hero's runway: the reach, then a short hold */}
      <div className="hero-spacer" aria-hidden="true" />
    </div>
  );
}
