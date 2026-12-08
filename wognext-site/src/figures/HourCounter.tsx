import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { RollingNumber } from "../components/RollingNumber";
import { SLIDERS, START, formatRupees, hoursPerYear, valuePerYear, type Inputs } from "../model";
import type { Arrival } from "../useArrival";
import { COUNTER } from "./counter-meta";
import { BEAT, springFor, springLinear } from "../motion";
import { curve } from "./workline-motion";
import "./counter.css";

type Props = {
  inputs: Inputs;
  /** When Savings arrives: the drums roll from 000000 with the readouts ("still": they're simply there) */
  arrival: Arrival;
  /** The spring the readouts roll on, so drums and readouts move as one */
  spring: { k: number; c: number };
  fig: number;
  title: string;
  hint: string;
  /** V3: the reset knob's name, and what it does. */
  reset?: string;
  onReset?: () => void;
  /** EE1: the hint while every slider is at its maximum. */
  fullHint?: string;
};

const digitsOf = (n: number) =>
  Array.from({ length: COUNTER.drums }, (_, i) => Math.floor(Math.round(n) / 10 ** i) % 10);

/**
 * EE1, scale full: with every slider at its maximum the needle stops against a pin this many degrees
 * past the top tick (a third of a tick). It swings at a point OVER degrees beyond the pin, so it reaches
 * the pin moving and stops dead there, then rebounds off it in a damped shudder: two bounces, about 2
 * degrees and then a half (a degree is under half a pixel at page size), settled in 2 beats.
 */
const PIN = 3.5;
const OVER = 12;
const SHUDDER = { deg: 4, hz: 8, tau: 0.1, beats: 2 };
const shudderAt = (t: number) => -SHUDDER.deg * Math.exp(-t / SHUDDER.tau) * Math.abs(Math.sin(Math.PI * SHUDDER.hz * t));

/** While a slider is dragged (its section carries [data-sliding]) the drums settle in 2 beats, keeping up with
 * the readouts (controls.css); jumps and the arrival keep the 6-beat spring Savings passes. */
const DRAG = springFor(2 * BEAT);

const turnOf = (rate: number) => {
  const { min, max, from, span } = COUNTER.rate;
  const share = Math.min(1, Math.max(0, (rate - min) / (max - min)));
  return (from + share * span) * 360;
};

/**
 * FIG. 6, the hour counter. Six drums show the working hours freed each year, from the same model
 * as the readout (46 x people x hours). Each drum rolls the short way to its digit on a spring.
 * The rate dial's needle shows the cost of an hour. It rests off screen and under reduced motion.
 *
 * V2: the part being set answers. While the rate is moved the dial lights (its rim and ticks step up
 * to ink, the needle's tip turns red); while people or hours are moved the drums' digits tick up a
 * weight. Each holds 6 beats after the last change.
 *
 * V3: the drawn reset knob works. A real button lies over it (for the keyboard and screen readers as
 * much as the pointer): pressed, the knob goes down 2 units in a beat and springs back over 2, and as
 * it lands the inputs go back to their start, so the sliders return and the drums roll back. At the
 * start values it is disabled.
 *
 * EE1: with all three sliders at their maximum the needle pins past its top tick and shudders against
 * the pin, and the hint crossfades (a beat) to say the scale is full, until a slider comes back.
 */
export function HourCounter({ inputs, arrival, spring, fig, title, hint, reset, onReset, fullHint }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const full = inputs.people === SLIDERS.people.max && inputs.hours === SLIDERS.hours.max && inputs.rate === SLIDERS.rate.max;
  const hours = hoursPerYear(inputs);
  const value = valuePerYear(inputs);
  // The drawing is large: load it when the card comes within about 800 px of view. The card keeps its
  // space (the drawing's aspect ratio) meanwhile, so nothing shifts when it arrives.
  const card = useRef<HTMLElement>(null);
  const [svg, setSvg] = useState<string | null>(null);
  useEffect(() => {
    const el = card.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        import("./counter-art").then((m) => setSvg(m.COUNTER_SVG));
      },
      { rootMargin: "800px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const art = useMemo(() => ({ __html: svg ?? "" }), [svg]);

  // Live state kept out of React: positions, velocities, targets, and the loop.
  const live = useRef({
    pos: new Array(COUNTER.drums).fill(0) as number[],
    vel: new Array(COUNTER.drums).fill(0) as number[],
    goal: new Array(COUNTER.drums).fill(0) as number[],
    needle: turnOf(inputs.rate) + (full ? PIN : 0),
    needleGoal: turnOf(inputs.rate) + (full ? PIN : 0),
    frame: 0,
    last: 0,
    visible: false,
    seen: false,
    drums: [] as SVGGElement[],
    needleEl: null as SVGPathElement | null,
    section: null as HTMLElement | null,
    // EE1: the shudder against the pin: "pending" until the needle reaches it, then its start time.
    shudder: null as null | "pending" | number,
    shake: 0,
  });

  const draw = () => {
    const s = live.current;
    s.drums.forEach((el, i) => {
      const q = ((s.pos[i] % 10) + 10) % 10;
      el.setAttribute("transform", `translate(0 ${(-q * COUNTER.pitch).toFixed(2)})`);
    });
    s.needleEl?.setAttribute("transform", `rotate(${(s.needle + s.shake).toFixed(2)})`);
  };

  const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const tick = (now: number) => {
    const s = live.current;
    const dt = s.last ? Math.min((now - s.last) / 1000, 1 / 30) : 1 / 60;
    s.last = now;
    let moving = false;
    const { k: STIFF, c: DAMP } = s.section?.hasAttribute("data-sliding") ? DRAG : spring;
    for (let i = 0; i < COUNTER.drums; i++) {
      for (let step = 0; step < 4; step++) {
        s.vel[i] += ((s.goal[i] - s.pos[i]) * STIFF - s.vel[i] * DAMP) * (dt / 4);
        s.pos[i] += s.vel[i] * (dt / 4);
      }
      if (Math.abs(s.goal[i] - s.pos[i]) < 0.002 && Math.abs(s.vel[i]) < 0.002) {
        s.pos[i] = s.goal[i];
        s.vel[i] = 0;
      } else moving = true;
    }
    // Scale full: the needle swings past where the pin is, and the pin stops it dead; the shudder starts.
    const chase = s.shudder === "pending" ? s.needleGoal + OVER : s.needleGoal;
    s.needle += (chase - s.needle) * (1 - Math.exp(-dt / 0.12));
    if (s.shudder === "pending" && s.needle >= s.needleGoal) {
      s.needle = s.needleGoal;
      s.shudder = now;
    }
    if (Math.abs(s.needleGoal - s.needle) < 0.05) s.needle = s.needleGoal;
    else moving = true;
    if (typeof s.shudder === "number") {
      const t = (now - s.shudder) / 1000;
      if (t < SHUDDER.beats * BEAT) {
        s.shake = shudderAt(t);
        moving = true;
      } else {
        s.shake = 0;
        s.shudder = null;
      }
    }
    draw();
    s.frame = moving && s.visible ? requestAnimationFrame(tick) : 0;
  };

  const run = () => {
    const s = live.current;
    if (still()) {
      s.pos = [...s.goal];
      s.vel.fill(0);
      s.needle = s.needleGoal;
      s.shudder = null;
      s.shake = 0;
      draw();
      return;
    }
    if (!s.frame && s.visible) {
      s.last = 0;
      s.frame = requestAnimationFrame(tick);
    }
  };

  // Find the live parts once, and watch whether the figure is on screen.
  useEffect(() => {
    const s = live.current;
    const root = host.current;
    if (!root || !svg) return;
    s.drums = Array.from({ length: COUNTER.drums }, (_, i) => root.querySelector<SVGGElement>(`[data-drum="${i}"]`)!);
    s.needleEl = root.querySelector<SVGPathElement>('[data-part="needle"]');
    s.section = root.closest("section");
    draw();
    const io = new IntersectionObserver(
      ([entry]) => {
        s.visible = entry.isIntersecting;
        if (s.visible) run();
        else if (s.frame) {
          cancelAnimationFrame(s.frame);
          s.frame = 0;
        }
      },
      { rootMargin: "80px 0px" },
    );
    io.observe(root);
    return () => {
      io.disconnect();
      if (s.frame) cancelAnimationFrame(s.frame);
      s.frame = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [svg]);

  const inputsRef = useRef(inputs);
  inputsRef.current = inputs;

  // Each drum takes the short way round to its new digit.
  const setGoals = (n: number) => {
    const s = live.current;
    digitsOf(n).forEach((d, i) => {
      const here = ((s.goal[i] % 10) + 10) % 10;
      const step = ((d - here + 15) % 10) - 5;
      s.goal[i] += step;
    });
  };

  // Savings arrives: the drums roll up from zero with the readouts, or land at once.
  useEffect(() => {
    const s = live.current;
    if (!svg || s.seen || arrival === "waiting") return;
    s.seen = true;
    setGoals(hoursPerYear(inputsRef.current));
    if (arrival === "still") {
      s.pos = [...s.goal];
      s.vel.fill(0);
      draw();
    } else run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrival, svg]);

  useEffect(() => {
    const s = live.current;
    s.needleGoal = turnOf(inputs.rate) + (full ? PIN : 0);
    s.shudder = full ? "pending" : null;
    s.shake = 0;
    if (s.seen) setGoals(hours);
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hours, inputs.rate, full]);

  // V2: which control is being moved, from what changed.
  const before = useRef(inputs);
  const settle = useRef(0);
  useEffect(() => {
    const root = host.current;
    const was = before.current;
    before.current = inputs;
    if (!root || was === inputs) return;
    const part = inputs.rate !== was.rate ? "rate" : inputs.people !== was.people || inputs.hours !== was.hours ? "drums" : "";
    if (!part) return;
    root.dataset.adjust = part;
    window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => delete root.dataset.adjust, 6 * BEAT);
  }, [inputs]);
  useEffect(() => () => window.clearTimeout(settle.current), []);

  // V3: the reset button sits over the drawn knob, placed from the knob's own box in the drawing.
  const [knob, setKnob] = useState<CSSProperties | null>(null);
  useEffect(() => {
    const el = host.current?.querySelector<SVGGElement>('[data-part="knob"]');
    if (!el) return;
    const b = el.getBBox();
    const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(2)}%`;
    setKnob({ left: pct(b.x, COUNTER.width), top: pct(b.y, COUNTER.height), width: pct(b.width, COUNTER.width), height: pct(b.height, COUNTER.height) });
  }, [svg]);
  const atStart = inputs.people === START.people && inputs.hours === START.hours && inputs.rate === START.rate;
  const press = () => {
    if (atStart || !onReset) return;
    const el = host.current?.querySelector<SVGGElement>('[data-part="knob"]');
    if (el && !still()) {
      el.animate(
        [{ transform: "translate(0, 0)" }, { transform: "translate(0, 2px)", offset: 1 / 3, easing: springLinear(260, 14, 2 * BEAT) }, { transform: "translate(0, 0)" }],
        { duration: 3 * BEAT, easing: curve("--ease-out") },
      );
      window.setTimeout(onReset, BEAT);
    } else onReset();
  };

  return (
    <figure ref={card} className="plate figure-card" aria-label={`Fig. ${fig}, ${title}: ${hours} hours a year`}>
      <div className="figure-corners" aria-hidden="true">
        <span className="label">Fig. {fig}</span>
        <span className="label">{title}</span>
      </div>
      <div className="hc-stage">
        <div
          ref={host}
          className="hc"
          style={{ aspectRatio: `${COUNTER.width} / ${COUNTER.height}` }}
          dangerouslySetInnerHTML={art}
        />
        {reset && knob && (
          <button type="button" className="hc-reset" style={knob} aria-label={reset} disabled={atStart} onClick={press} />
        )}
      </div>
      <div className="figure-corners">
        {/* EE1: the hint and the scale-full line share one cell and crossfade. */}
        <span className="label hc-hint">
          <span data-on={!full || undefined} aria-hidden={full || undefined}>
            {hint}
          </span>
          {fullHint && (
            <span data-on={full || undefined} aria-hidden={!full || undefined}>
              {fullHint}
            </span>
          )}
        </span>
        {/* The value repeats the results' readout, which is the one live region: hidden here. */}
        <span className="number figure-value" aria-hidden="true">
          <RollingNumber text={formatRupees(value)} rest={arrival === "waiting"} jump={arrival === "still"} />
        </span>
      </div>
    </figure>
  );
}
