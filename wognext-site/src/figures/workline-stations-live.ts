// The Services close-ups, alive: each crop runs the work line's engine at moments of the model's
// timeline. Its station plays one action when asked (hover or keyboard focus) and otherwise idles:
//   fit:    the next tray arrives under the press and its cartridge is seated
//   scan:   the next tray arrives under the arch, the bar sweeps it and its tag drops
//   output: the next fitted tray is lifted onto the output rack, and the counter adds its hours
// The moments chain, so each action starts where the last one ended; after the week's last tray it
// dips and starts the week again. Loaded with the crops, as they near view.
import { BEAT, DWELL, IDLE, LIFT, LINE, TRAYS, type Station as Step } from "../workline.model.ts";
import { mountLine } from "./workline-engine.ts";
import { SEAM, seamD } from "./workline-geometry.ts";
import { STATION_LIT, STATION_SVG } from "./workline-stations-art.ts";

export type Station = keyof typeof STATION_SVG;

/** For each close-up: the moments its actions run between, and which one it rests at first. */
function chainOf(station: Station): { at: number[]; rest: number } {
  if (station === "fit") {
    const order = [...TRAYS].sort((a, b) => a.at.press - b.at.press);
    return { at: order.map((tr) => tr.at.press + 13 * BEAT), rest: 0 };
  }
  if (station === "scan") {
    const order = [...TRAYS].sort((a, b) => a.at.scan - b.at.scan);
    const ends = order.map((tr) => tr.at.scan + DWELL.scan + 5 * BEAT);
    // It rests on the email tray, the one its static frame was drawn around.
    return { at: ends, rest: order.findIndex((tr) => tr.rank === 1) };
  }
  const order = [...TRAYS].sort((a, b) => a.at.lift - b.at.lift);
  // Each action stacks one more fitted tray. It rests part-way through the week, three stacked, so the
  // first hover adds to the rack; after the sixth it dips back to the week's first.
  return { at: order.map((tr) => tr.at.lift + LIFT.home + 5 * BEAT), rest: 2 };
}

export { STATION_LIT, STATION_SVG };

export type Player = { play: () => void; dispose: () => void };

/** Start a close-up: draw its rest pose, idle while on screen, and play one action on `play()`. */
export function startStation(root: HTMLElement, station: Station): Player {
  const svg = root.querySelector("svg");
  if (!svg) return { play: () => {}, dispose: () => {} };
  // The engine draws the trays itself, so the build's posed trays come out of their slots.
  svg.querySelectorAll("[data-slot]").forEach((slot) => slot.replaceChildren());
  const line = mountLine(svg);
  const seams = svg.querySelector<SVGPathElement>('[data-part="seams"]');
  const needle = svg.querySelector<SVGGElement>('[data-part="gauge-needle"]');
  const lit = (STATION_LIT[station] || "") as Step | "";
  const chain = chainOf(station);
  let index = chain.rest;
  let t = chain.at[index];
  let belt = t * LINE.speed;
  line.draw(t, lit, belt);

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let run: { from: number; to: number; start: number } | null = null;
  let frame = 0;
  let last = 0;
  let idle = 0;
  let visible = false;

  const tick = (now: number) => {
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 1 / 60;
    last = now;
    if (run) {
      // An action plays in real time, as the line runs.
      const next = Math.min(run.to, run.from + (now - run.start) / 1000);
      belt += (next - t) * LINE.speed;
      t = next;
      line.draw(t, lit, belt);
      if (t >= run.to) run = null;
    } else {
      // Idle: the belt creeps and the gauge's needle settles about its reading.
      idle += dt;
      belt += dt * LINE.speed * IDLE.belt;
      seams?.setAttribute("d", seamD(LINE.beltV + belt));
      if (needle) needle.style.transform = `rotate(${(Math.sin((idle / IDLE.period) * Math.PI * 2) * IDLE.needle).toFixed(2)}deg)`;
    }
    frame = visible || run ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => {
    if (still || frame) return;
    last = 0;
    frame = requestAnimationFrame(tick);
  };

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
  });
  io.observe(root);

  const play = () => {
    if (still || run) return;
    if (index >= chain.at.length - 1) {
      // The week's last tray is done: dip, and start the week again from its first moment.
      index = 0;
      t = chain.at[0];
      root.animate([{ opacity: 1 }, { opacity: 0.2, offset: 1 / 3 }, { opacity: 1 }], { duration: 3 * BEAT * 1000 });
      line.draw(t, lit, belt);
    }
    run = { from: t, to: chain.at[index + 1], start: performance.now() };
    index += 1;
    wake();
  };

  return {
    play,
    dispose: () => {
      io.disconnect();
      if (frame) cancelAnimationFrame(frame);
      line.dispose();
    },
  };
}

/** The idle creep's period, for anyone who wants it: one seam at the idle speed, in seconds. */
export const IDLE_PERIOD = SEAM / (LINE.speed * IDLE.belt);
