/* ─────────────────────────────────────────────────────────
 * HERO STORYBOARD v2: THE MEETING (one canvas) (docs/HERO-STORYBOARD.md)
 * One beat = 125ms. Words and buttons are static and readable from 0: nobody waits to read.
 *
 *     0ms   paper (a faint grain), words in place
 *     0ms   Adam ENGRAVES in: lines grow from the shoulder to the fingertip, burin front glowing (16 beats)
 *     0ms   the machine GENERATES: 24 px ink cells churn (6 beats), then refine 24 → 12 → 6 px → the
 *           image, resolving from the wrist to the fingertip (20 beats in all)
 *  2500ms   both hands present; the video takes over from frame 0
 *  2500ms   stillness (2 beats)
 *  2750ms   Adam's index lifts toward the gap (spring); the machine answers: red runs down its finger (video, 2x)
 *  4500ms   CONTACT (film time 5.7 s): the page pulls toward the gap for 1 beat, then the wave leaves it
 *           (20 beats, leaning away from Adam): a thick swell refracts and smears the grain and both hands,
 *           warm on its leading edge and ink-blue on its trailing one; behind it the met state (the X-ray's
 *           negative flash and lit tendon, Adam warming); the same circle uncovers the underline under
 *           "pay off" and "+50 hours a week"
 *  7250ms   at rest; the film loops at 1x; the engraving's pointer light is live
 *
 *  after:   each loop, when the red reaches the tip: a small spark ring
 * ───────────────────────────────────────────────────────── */
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { ButtonLink } from "../components/Button";
import { RollingNumber } from "../components/RollingNumber";
import { FILM_EXISTS, Film, useFilm } from "../components/Film";
import { HERO, PLAN_HREF, PLAN_LABEL } from "../content";
import { HandsCanvas } from "../figures/HandsCanvas";
import { endWave, fireWave, onWave, resetWave, waveNow } from "../figures/wave";
import { BEAT, reducedMotion, springLinear } from "../motion";
import { TOTAL_SAVED } from "../workline.model";

const TIMING = {
  arrive: 0 * BEAT, // Adam engraves in and the machine generates, together
  present: 20 * BEAT, // both hands present; the video takes over from frame 0
  prefetch: 21 * BEAT, // the film seeks to its start one beat early (the canvas holds frame 0), so it plays on the beat
  humanReaches: 22 * BEAT, // after 2 beats of stillness: Adam's index lifts toward the gap
  machineAnswers: 22 * BEAT, // the film plays from its red-leaves-board frame at 2×
  contact: 36 * BEAT, // red at the tip (synced to the video's own time): the page pulls, then the wave leaves
  settle: 58 * BEAT, // the wave (1 beat's pull, 20 beats' travel) has covered the hero; at rest, the film loops at 1×
};

/* The two hands arrive in their own crafts, in parallel; neither slides */
const ENGRAVE = { ms: 16 * BEAT };
const GENERATE = { ms: 20 * BEAT };
/* Adam's reach (human initiative) */
const REACH = { pivotDeg: 1.6, forwardPx: 5, ms: 5 * BEAT, token: "var(--dur-settle)" /* the same 5 beats */ };
/* The machine's answer */
const ANSWER = { startAt: 2.2, rate: 2 };
/** Seconds into the film when its red reaches the tip, measured at 1×. From 2.2 s at 2× that is
 *  1.75 s after play (2750 ms), which lands on the 36-beat contact. */
const RED_AT_TIP = 5.7;
/* The loop's small spark */
const SPARK = { ringTo: 40, ms: 6 * BEAT, fadeFrom: 0.9, loopRingTo: 24 };
/* The clock starts once the hands can draw (their images loaded), and never later than this */
const READY = { maxWaitMs: 12 * BEAT };
/* The engraving near his fingertip warms at contact */
const WARM = { ms: 5 * BEAT };
const HOURS = TOTAL_SAVED;

const STAGES = ["idle", "arrive", "present", "humanReaches", "contact", "settle"] as const;
type Stage = (typeof STAGES)[number];
const FINAL = STAGES.length - 1;
const at = (s: Stage) => STAGES.indexOf(s);

/** Still: reduced motion, or the visitor asked to save data. No WebGL, no video: the final frame. */
const stillWanted = () =>
  reducedMotion() || Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

/**
 * The point halfway between the two fingertips as they are when the red arrives, in client px:
 * Adam's tip carried through his reach (the computed transform about its origin), and the robot's tip
 * at its reach in the film (or at rest when only the poster shows).
 */
function gapMidpoint(band: HTMLElement, filmPlays: boolean) {
  const adam = band.querySelector<HTMLElement>(".creation-adam .hand-reach");
  const film = band.querySelector<HTMLElement>(".creation-film .film");
  if (!adam || !film) return null;
  const css = getComputedStyle(band);
  const n = (name: string) => parseFloat(css.getPropertyValue(name));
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
  return { x: (adamX + robotX) / 2, y: (adamY + robotY) / 2 };
}

/* Adam's arm, upper arm to fingertip: engraved from a baked tone texture (scripts/engrave-bake.py), or
   the baked engraving itself when still. The tip matches --hand-tip-x and --hand-tip-y in hero.css. */
const ADAM = {
  tone: "/media/adam-arm-tone.png",
  flow: "/media/adam-arm-flow.png",
  still: "/media/adam-arm-engrave.webp",
  width: 1544,
  height: 446,
  tip: { x: 0.9981, y: 0.4428 },
  wrist: 0.746, // --adam-hand in hero.css is the tip minus this
};

/**
 * One screen, built like the fresco around the gap: the headline, the two hands meeting at the
 * centre, the hours they give back, then the call.
 */
export function Hero() {
  const [stage, setStage] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const [still, setStill] = useState(() => typeof window !== "undefined" && stillWanted());
  const [run, setRun] = useState(0); // bumped by the dev replay
  // The canvas reports when it can draw; the timeline waits for it (or READY.maxWaitMs).
  const [clock, setClock] = useState(false);
  const skippedEarly = useRef(false); // the visitor acted before the clock started
  const replayFrom = useRef(0); // ms into the storyboard a replay starts from
  // The cursor is the bridge, on a fine pointer once the meeting has played; on touch a tap replays it
  const [finePointer, setFinePointer] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const set = () => setFinePointer(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);
  const tapStart = useRef<{ x: number; y: number } | null>(null);
  const onReady = useCallback(() => setClock(true), []);
  useEffect(() => {
    const id = window.setTimeout(() => setClock(true), READY.maxWaitMs);
    return () => clearTimeout(id);
  }, []);
  const root = useRef<HTMLElement>(null);
  const adamBox = useRef<HTMLDivElement>(null);
  const filmBox = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const ring = useRef<SVGCircleElement>(null);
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

  // Contact: the wave leaves the gap and has covered the hero by the end of its 2.5 s.
  const contact = useCallback(() => {
    const b = band();
    const hero = root.current;
    if (!b || !hero) return;
    const p = gapMidpoint(b, FILM_EXISTS);
    if (!p) return;
    fireWave(p.x, p.y, hero.getBoundingClientRect());
  }, []);

  // The one timeline: a timeout per stage, from TIMING.
  useEffect(() => {
    const isStill = stillWanted();
    setStill(isStill);
    setSkipped(false);
    if (isStill) {
      setStage(FINAL);
      endWave();
      return;
    }
    const events = ["wheel", "touchmove", "keydown", "pointerdown"];
    if (skippedEarly.current) {
      setSkipped(true);
      setStage(FINAL);
      endWave();
      return;
    }
    // A replay (a tap on the hands, on touch) starts from the stillness beat, not from the paper
    const from = replayFrom.current;
    replayFrom.current = 0;
    resetWave();
    setStage(from ? at("present") : 0);
    if (!clock) {
      // Waiting for the hands' images: acting now still means "show me the end"
      const early = () => {
        skippedEarly.current = true;
        setSkipped(true);
        setStage(FINAL);
        endWave();
      };
      events.forEach((e) => window.addEventListener(e, early, { once: true, passive: true }));
      return () => events.forEach((e) => window.removeEventListener(e, early));
    }
    (window as unknown as { __heroT0: number }).__heroT0 = performance.now() - from;
    const times: Record<Exclude<Stage, "idle">, number> = {
      arrive: TIMING.arrive,
      present: TIMING.present,
      humanReaches: TIMING.humanReaches,
      contact: TIMING.contact,
      settle: TIMING.settle,
    };
    const ids = Object.entries(times)
      .filter(([, ms]) => !from || ms > from) // a replay skips what it starts after
      .map(([name, ms]) => window.setTimeout(() => setStage((s) => Math.max(s, at(name as Stage))), Math.max(ms - from, 16)));

    // Anything the visitor does before the settle: everything goes to its final state at once.
    const skip = () => {
      ids.forEach(clearTimeout);
      setSkipped(true);
      setStage(FINAL);
      endWave();
    };
    events.forEach((e) => window.addEventListener(e, skip, { once: true, passive: true }));
    const done = window.setTimeout(() => events.forEach((e) => window.removeEventListener(e, skip)), TIMING.settle - from);
    return () => {
      ids.forEach(clearTimeout);
      clearTimeout(done);
      events.forEach((e) => window.removeEventListener(e, skip));
    };
  }, [run, clock]);

  // The machine: held on frame 0 while it settles, then driven; back to 1× at the settle. One beat before
  // it plays, it seeks to its start while the canvas keeps showing frame 0, so the seek costs no time.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (stage < at("humanReaches")) {
      v.pause();
      if (stage < at("present") && v.currentTime !== 0) v.currentTime = 0; // a seek even to the same frame costs a decode
      if (stage === at("present") && !skipped) {
        const id = window.setTimeout(() => {
          v.currentTime = ANSWER.startAt;
        }, TIMING.prefetch - TIMING.present);
        return () => clearTimeout(id);
      }
    } else if (stage === at("humanReaches") && !skipped) {
      if (Math.abs(v.currentTime - ANSWER.startAt) > 0.05) v.currentTime = ANSWER.startAt;
      v.playbackRate = ANSWER.rate;
      v.play().catch(() => {});
    } else if (stage === FINAL) {
      v.playbackRate = 1;
      if (v.paused && !still) v.play().catch(() => {});
    }
  }, [stage, skipped, still]);

  // Contact from the video's own time when it exists; each later loop sparks. One watcher for the whole
  // run (it reads the skip through a ref): re-registering it as the stage changes would cancel it on the
  // very beat the red arrives.
  const skippedRef = useRef(skipped);
  skippedRef.current = skipped;
  useEffect(() => {
    if (still || !FILM_EXISTS) return;
    const v = video.current as (HTMLVideoElement & { requestVideoFrameCallback?: (cb: (now: number, meta: { mediaTime: number }) => void) => number }) | null;
    if (!v || !v.requestVideoFrameCallback) return;
    let last = v.currentTime; // from where the film is now: a replay must see the red arrive again
    let first = true;
    let id = 0;
    const watch = (_: number, meta: { mediaTime: number }) => {
      if (last < RED_AT_TIP && meta.mediaTime >= RED_AT_TIP && !v.paused) {
        if (first && !skippedRef.current) {
          v.playbackRate = 1; // 2× only until the red reaches the tip
          setStage((s) => Math.max(s, at("contact")));
          contact();
        } else fireRing(SPARK.loopRingTo);
        first = false;
      }
      last = meta.mediaTime;
      id = v.requestVideoFrameCallback!(watch);
    };
    id = v.requestVideoFrameCallback(watch);
    return () => (v as unknown as { cancelVideoFrameCallback?: (id: number) => void }).cancelVideoFrameCallback?.(id);
  }, [still, run, small, fireRing, contact]); // a new video element when the film swaps to its small cut

  // Without the film (or without requestVideoFrameCallback), contact is on the beat
  useEffect(() => {
    const v = video.current as (HTMLVideoElement & { requestVideoFrameCallback?: unknown }) | null;
    if (still || skipped || stage !== at("contact")) return;
    if (FILM_EXISTS && v?.requestVideoFrameCallback) return;
    contact();
  }, [stage, skipped, still, contact]);

  // The words are never displaced. The wave's own circle (its centre drifting away from Adam as it grows)
  // clips them, so its band uncovers the underline under "pay off" and the hours as it passes.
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
        el.style.setProperty("--wave-r", `${Math.min(w.r, 1e5)}px`);
        el.style.setProperty("--wave-x", `${w.cx - r.left}px`);
        el.style.setProperty("--wave-y", `${w.cy - top}px`);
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
    "--reach-ms": REACH.token,
    "--reach-ease": springLinear(170, 26, REACH.ms), // the page spring (--spring-stiffness, --spring-damping)
    "--reach": `translateX(${REACH.forwardPx}px) rotate(${-REACH.pivotDeg}deg)`,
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
      data-reached={reached("humanReaches") || undefined}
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

      {/* Full bleed. Each hand keeps its place as a box, placed from its measured fingertip; the tips
          meet at the band's centre with a small gap. In motion one canvas draws both hands into those
          boxes; when still, the boxes show the baked engraving and the film's poster. */}
      <div
        className="creation"
        role="img"
        aria-label={HERO.alt}
        onPointerDown={(e) => {
          tapStart.current = e.pointerType === "touch" ? { x: e.clientX, y: e.clientY } : null;
        }}
        onPointerUp={(e) => {
          const t = tapStart.current;
          tapStart.current = null;
          // a tap, not a scroll: replay the meeting from the stillness beat
          if (!t || still || stage !== FINAL || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 10) return;
          replayFrom.current = TIMING.present;
          setRun((r) => r + 1);
        }}
      >
        <div className="creation-in">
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
            </div>
          </div>
          <svg className="spark" viewBox="-48 -48 96 96" aria-hidden="true">
            <circle ref={ring} r={SPARK.ringTo} />
          </svg>
          {still && <span className="spark-point" aria-hidden="true" />}
        </div>
      </div>

      {/* The payoff: "+50" in the hour counter's drums, rolling up from 00 as the wave uncovers it */}
      <p className="hero-hours">
        <span className="hours-line" aria-hidden="true">
          <span className="hours-big">
            {HERO.hours.split("{n}")[0]}
            <RollingNumber text={String(HOURS)} rest={!reached("contact")} jump={skipped || still} />
          </span>
          <span className="hours-unit">{HERO.hours.split("{n}")[1].trim()}</span>
        </span>
        <span className="visually-hidden">{HERO.hours.replace("{n}", String(HOURS))}</span>
        <span className="hours-caption">{HERO.hoursCaption}</span>
      </p>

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
          toneSize={ADAM}
          tip={ADAM.tip}
          wrist={ADAM.wrist}
          poster={poster}
          mask="/media/hero-wide-mask.png"
          reveal={{ on: reached("arrive"), ms: ENGRAVE.ms, instant: skipped }}
          generate={{ on: reached("arrive"), ms: GENERATE.ms, instant: skipped }}
          warm={{ on: reached("contact") && !skipped, ms: WARM.ms }}
          hold={!reached("humanReaches")}
          interactive={stage === FINAL && !still && finePointer}
          onReady={onReady}
        />
      )}

      {replayable && (
        <button type="button" className="hero-replay" onClick={() => setRun((r) => r + 1)}>
          Replay
        </button>
      )}
    </section>
  );
}

