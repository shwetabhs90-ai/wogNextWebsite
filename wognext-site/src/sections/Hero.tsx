/* ─────────────────────────────────────────────────────────
 * HERO STORYBOARD v2: THE MEETING (docs/HERO-STORYBOARD.md)
 * One beat = 125ms. Words and buttons are static and clickable from 0.
 *
 *     0ms   paper, words in place; the hands band empty
 *     0ms   Adam ENGRAVES in: lines grow from the shoulder to the fingertip, burin front (8 beats)
 *   250ms   the machine GENERATES: ink mosaic churns in the right half and resolves into the X-ray (10 beats)
 *  1500ms   both hands present, gap open. Stillness (4 beats)
 *  2000ms   Adam's index lifts toward the gap (spring)
 *  2250ms   the machine answers: red runs down its finger (video, 1.5x)
 *  4500ms   CONTACT: the wave pulls toward the gap for 1 beat, then leaves it (6 beats to the hero's edges);
 *           paper, hands and headline ripple as the front passes; a red tint rides the front and fades
 *  4625ms+  behind the front, the after state: "pay off" underlined in ink, "+50 hours a week" with caption
 *  6250ms   film loop at 1x; the engraving's pointer light is live
 *
 *  after:   each loop, when the red reaches the tip: a small spark ring
 * ───────────────────────────────────────────────────────── */
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { ButtonLink } from "../components/Button";
import { FILM_EXISTS, Film } from "../components/Film";
import { HERO, PLAN_HREF, PLAN_LABEL } from "../content";
import { EngravedHand } from "../figures/EngravedHand";
import { WAVE, endWave, fireWave, onWave, resetWave, waveDisplacement, waveNow } from "../figures/wave";
import { BEAT, reducedMotion, springLinear } from "../motion";
import { TOTAL_SAVED } from "../workline.model";

const TIMING = {
  engraves: 0 * BEAT, // Adam engraves in, shoulder → fingertip
  generates: 2 * BEAT, // the machine's mosaic churns and resolves
  handsRest: 12 * BEAT, // both hands present, the gap open, stillness
  humanReaches: 16 * BEAT, // Adam's index lifts toward the gap
  machineAnswers: 18 * BEAT, // the film plays from its red-leaves-board frame at 1.5×
  contact: 36 * BEAT, // red at the tip (synced to the video's own time): the wave pulls, then leaves
  settle: 50 * BEAT, // film loop at 1×
};

/* The two hands arrive in their own crafts; neither slides */
const ENGRAVE = { ms: 8 * BEAT };
const GENERATE = { ms: 10 * BEAT };
/* Adam's reach (human initiative) */
const REACH = { pivotDeg: 1.6, forwardPx: 5, ms: 5 * BEAT, token: "var(--dur-settle)" /* the same 5 beats */ };
/* The machine's answer */
const ANSWER = { startAt: 2.3, rate: 1.5 };
/** Seconds into the film when its red reaches the tip, measured at 1×. From 2.3 s at 1.5× that is
 *  2.27 s after play, which lands on the 36-beat contact. */
const RED_AT_TIP = 5.7;
/* The loop's small spark */
const SPARK = { ringTo: 40, ms: 6 * BEAT, fadeFrom: 0.9, loopRingTo: 24 };
/* The clock starts once both hands can draw (their images loaded), and never later than this */
const READY = { maxWaitMs: 12 * BEAT };
/* The engraving near his fingertip warms at contact */
const WARM = { ms: 5 * BEAT };
const HOURS = TOTAL_SAVED;

const STAGES = ["idle", "engraves", "generates", "handsRest", "humanReaches", "machineAnswers", "contact", "settle"] as const;
type Stage = (typeof STAGES)[number];
const FINAL = STAGES.length - 1;
const at = (s: Stage) => STAGES.indexOf(s);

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

/* Adam's arm, upper arm to fingertip, engraved live from a baked tone texture (scripts/engrave-bake.py);
   the tip matches --hand-tip-x and --hand-tip-y in hero.css */
const ADAM = {
  tone: "/media/adam-arm-tone.png",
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
  const [still, setStill] = useState(false);
  const [run, setRun] = useState(0); // bumped by the dev replay
  // The two drawings report when they can draw; the timeline waits for both (or READY.maxWaitMs).
  const [adamReady, setAdamReady] = useState(false);
  const [machineReady, setMachineReady] = useState(false);
  const [clock, setClock] = useState(false);
  const skippedEarly = useRef(false); // the visitor acted before the clock started
  const onAdamReady = useCallback(() => setAdamReady(true), []);
  const onMachineReady = useCallback(() => setMachineReady(true), []);
  useEffect(() => {
    if (adamReady && machineReady) setClock(true);
  }, [adamReady, machineReady]);
  useEffect(() => {
    const id = window.setTimeout(() => setClock(true), READY.maxWaitMs);
    return () => clearTimeout(id);
  }, []);
  const root = useRef<HTMLElement>(null);
  const tint = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const ring = useRef<SVGCircleElement>(null);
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

  // Contact: the wave leaves the gap and reaches the hero's farthest corner in its six beats.
  const contact = useCallback(() => {
    const b = band();
    const hero = root.current;
    if (!b || !hero) return;
    const p = gapMidpoint(b, FILM_EXISTS);
    if (!p) return;
    const r = hero.getBoundingClientRect();
    const rMax = Math.max(...[r.left, r.right].flatMap((x) => [r.top, r.bottom].map((y) => Math.hypot(x - p.x, y - p.y))));
    fireWave(p.x, p.y, rMax);
  }, []);

  // The one timeline: a timeout per stage, from TIMING.
  useEffect(() => {
    const isStill = reducedMotion();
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
    resetWave();
    setStage(0);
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
    (window as unknown as { __heroT0: number }).__heroT0 = performance.now();
    const times: Record<Exclude<Stage, "idle">, number> = {
      engraves: TIMING.engraves,
      generates: TIMING.generates,
      handsRest: TIMING.handsRest,
      humanReaches: TIMING.humanReaches,
      machineAnswers: TIMING.machineAnswers,
      contact: TIMING.contact,
      settle: TIMING.settle,
    };
    const ids = Object.entries(times).map(([name, ms]) => window.setTimeout(() => setStage((s) => Math.max(s, at(name as Stage))), Math.max(ms, 16)));

    // Anything the visitor does before the settle: everything goes to its final state at once.
    const skip = () => {
      ids.forEach(clearTimeout);
      setSkipped(true);
      setStage(FINAL);
      endWave();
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
  }, [run, clock]);

  // The machine: held on frame 0 while it is generated, then driven; back to 1× at the settle.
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

  // Contact from the video's own time when it exists, otherwise on the beat; each later loop sparks.
  useEffect(() => {
    if (still) return;
    const v = video.current as (HTMLVideoElement & { requestVideoFrameCallback?: (cb: (now: number, meta: { mediaTime: number }) => void) => number }) | null;
    if (v && v.requestVideoFrameCallback && FILM_EXISTS) {
      let last = 0;
      let first = true;
      let id = 0;
      const watch = (_: number, meta: { mediaTime: number }) => {
        if (last < RED_AT_TIP && meta.mediaTime >= RED_AT_TIP && !v.paused) {
          if (first && !skipped) {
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
    }
    if (stage === at("contact") && !skipped) contact(); // until the film lands
  }, [stage, skipped, still, fireRing, contact]);

  // The wave through the words and the after state: the headline and text ripple as the front passes,
  // a red tint rides the front, and behind it "pay off" is underlined and the hours are there.
  useEffect(() => {
    const hero = root.current;
    const canvas = tint.current;
    if (!hero || !canvas) return;
    const words = () => Array.from(hero.querySelectorAll<HTMLElement>(".hero-label, .display-line, .hero-hours, .hero-foot > *"));
    const after = () => Array.from(hero.querySelectorAll<HTMLElement>(".hero-hours, .promise"));
    const signal = getComputedStyle(hero).getPropertyValue("--signal").trim() || "#d2381a";
    const [sr, sg, sb] = [1, 3, 5].map((i) => parseInt(signal.slice(i, i + 2), 16));
    let frame = 0;
    const paint = (now: number) => {
      frame = 0;
      const w = waveNow(now);
      const hr = hero.getBoundingClientRect();
      for (const el of words()) {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2 - (Number(el.dataset.wx) || 0);
        const cy = r.top + r.height / 2 - (Number(el.dataset.wy) || 0);
        const dx = cx - w.x;
        const dy = cy - w.y;
        const d = Math.max(Math.hypot(dx, dy), 1);
        const s = w.active ? waveDisplacement(w, d) : 0;
        el.dataset.wx = String((dx / d) * s);
        el.dataset.wy = String((dy / d) * s);
        el.style.translate = s ? `${((dx / d) * s).toFixed(2)}px ${((dy / d) * s).toFixed(2)}px` : "";
      }
      // the after state, revealed behind the front
      for (const el of after()) {
        const r = el.getBoundingClientRect();
        // the underline is drawn below "pay off" (hero.css, .promise::after), so its circle is placed from there
        const top = el.classList.contains("promise") ? r.bottom + 0.06 * parseFloat(getComputedStyle(el).fontSize) : r.top;
        el.style.setProperty("--wave-r", `${Math.min(w.r, 1e5)}px`);
        el.style.setProperty("--wave-x", `${w.x - r.left}px`);
        el.style.setProperty("--wave-y", `${w.y - top}px`);
      }
      // the red tint on the front
      const dpr = Math.min(2, devicePixelRatio || 1);
      const cw = Math.round(hr.width * dpr);
      const ch = Math.round(hr.height * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      const g = canvas.getContext("2d");
      if (g) {
        g.clearRect(0, 0, cw, ch);
        if (w.active && w.tint > 0 && w.r > 0) {
          const x = (w.x - hr.left) * dpr;
          const y = (w.y - hr.top) * dpr;
          const inner = Math.max(0, (w.r - WAVE.tintWidth) * dpr);
          const outer = (w.r + WAVE.tintWidth) * dpr;
          const grad = g.createRadialGradient(x, y, inner, x, y, outer);
          grad.addColorStop(0, `rgba(${sr},${sg},${sb},0)`);
          grad.addColorStop(0.6, `rgba(${sr},${sg},${sb},${w.tint})`);
          grad.addColorStop(1, `rgba(${sr},${sg},${sb},0)`);
          g.fillStyle = grad;
          g.fillRect(0, 0, cw, ch);
        }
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
        <p className="label hero-label">{HERO.label}</p>
        <h1 id="hero-title" className="display">
          <span className="display-line">{line1}</span>
          <span className="display-line">
            {line2.slice(0, promiseAt)}
            <span className="promise">{HERO.promise}</span>
            {line2.slice(promiseAt + HERO.promise.length)}
          </span>
        </h1>
      </div>

      {/* Full bleed. Each hand is placed from its measured fingertip; the tips meet at the band's centre
          with a small gap. Adam is engraved, the machine generated: neither slides. */}
      <div className="creation" role="img" aria-label={HERO.alt}>
        <div className="creation-in">
          <div className="creation-adam">
            <div className="hand-scroll">
              <div className="hand-reach">
                <EngravedHand
                  {...ADAM}
                  reveal={{ on: reached("engraves"), ms: ENGRAVE.ms, instant: skipped }}
                  warm={{ on: reached("contact") && !skipped, ms: WARM.ms }}
                  onReady={onAdamReady}
                />
              </div>
            </div>
          </div>
          <div className="creation-film">
            <div className="hand-scroll">
              <Film
                ref={video}
                still={still}
                generate={{ on: reached("generates"), ms: GENERATE.ms, instant: skipped }}
                onReady={onMachineReady}
              />
            </div>
          </div>
          <svg className="spark" viewBox="-48 -48 96 96" aria-hidden="true">
            <circle ref={ring} r={SPARK.ringTo} />
          </svg>
          {still && <span className="spark-point" aria-hidden="true" />}
        </div>
      </div>

      <p className="hero-hours">
        <span className="hours-value">{HERO.hours.replace("{n}", String(HOURS))}</span>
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

      <canvas ref={tint} className="wave-tint" aria-hidden="true" />

      {replayable && (
        <button type="button" className="hero-replay" onClick={() => setRun((r) => r + 1)}>
          Replay
        </button>
      )}
    </section>
  );
}
