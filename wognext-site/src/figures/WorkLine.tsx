import { useEffect, useMemo, useRef, useState } from "react";
import { BEAT, LINE, LOOP, READOUT, STATIONS, ease, nextAction, nextActionFor, trayAtStation, type Station } from "../workline.model";
import { WORKLINE_SVG } from "./workline-art";
import { mountLine } from "./workline-engine";
import { HEIGHT, KNOB, P, STATION_BOX, WIDTH, knobMarkD, phoneFrame } from "./workline-geometry";
import { curveFn } from "./workline-motion";
import { iso } from "./workline-kit";
import { WorkLineFrame } from "./workline-frame";
import "./workline.css";

type Props = {
  step: number;
  /** Bumped each time someone picks a step: the machine then plays that station's next action. */
  picked: number;
  fig: number;
  title: string;
  hint: string;
  /** A task someone pointed at in the step's table: the line runs that task's tray into the station. */
  want?: { task: string; n: number } | null;
  /** Told the task whose tray is in the lit station, whenever it changes (the table marks its row). */
  onTray?: (task: string) => void;
  /** A station clicked on the drawing: pick its step (W2). */
  onPick?: (step: number) => void;
  /** Someone is reading the step panel: the belt eases to a stop and holds, and resumes 2 beats after. */
  hold?: boolean;
  /** EE5: the drive knob's name, and the hint for each belt speed (1×, 2×, held). */
  belt?: { label: string; states: readonly string[]; names: readonly string[] };
};

/**
 * EE5: the drive knob. Each click takes the belt to its next speed, 1×, 2×, held and round again: the
 * knob turns a detent (45°) in a beat, the belt eases to its new speed over 2 beats, and the hint says
 * the speed for 8 beats.
 */
const SPEEDS = [1, 2, 0];
const DETENT = 45;
/** The knob's button: a square over the knob (in the drawing's units), larger than the knob so a finger finds it. */
const KNOB_HIT = (() => {
  const pts: number[][] = [];
  for (const y of [KNOB.y - KNOB.len, KNOB.y]) for (const a of [0, 90, 180, 270]) pts.push(iso([KNOB.x + KNOB.r * Math.sin((a * Math.PI) / 180), y, KNOB.z + KNOB.r * Math.cos((a * Math.PI) / 180)], P));
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const side = 28;
  const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(2)}%`;
  return { left: pct(cx - side / 2, WIDTH), top: pct(cy - side / 2, HEIGHT), width: pct(side, WIDTH), height: pct(side, HEIGHT) };
})();

/** W2: which drawn parts belong to each station, by the build's item names. */
const PARTS: Record<Station, string[]> = {
  discover: ["arch", "scan", "tags", "gauge"],
  prioritise: ["lanes", "pusher"],
  build: ["press"],
  sustain: ["gate", "gantry", "rack0", "rack1", "counter", "adopt", "drive"],
};

/** A station's hit area: the outline on screen of its box in the world (a convex hull). */
function hitPath(station: Station) {
  const b = STATION_BOX[station];
  const pts: number[][] = [];
  for (const x of [b.x0, b.x1]) for (const y of [b.y0, b.y1]) for (const z of [b.z0, b.z1]) pts.push(iso([x, y, z], P));
  pts.sort((a, c) => a[0] - c[0] || a[1] - c[1]);
  const cross = (o: number[], a: number[], c: number[]) => (a[0] - o[0]) * (c[1] - o[1]) - (a[1] - o[1]) * (c[0] - o[0]);
  const half = (list: number[][]) => {
    const h: number[][] = [];
    for (const p of list) {
      while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop();
      h.push(p);
    }
    return h.slice(0, -1);
  };
  const hull = [...half(pts), ...half([...pts].reverse())];
  return `M${hull.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
}

const FULL = `0 0 ${WIDTH} ${HEIGHT}`;
/** Phones see one station at a time, framed from the same drawing (phoneFrame), all at one aspect. */
const PHONE = "(max-width: 640px)";

/** A still per step for reduced motion: the first time its station acts, part-way through. */
const STILL: Record<Station, number> = {
  discover: nextAction("discover", -1) + 7 * BEAT,
  prioritise: nextAction("prioritise", -1) + 6 * BEAT,
  build: nextAction("build", -1) + 10 * BEAT,
  sustain: nextAction("sustain", -1) + 11 * BEAT,
};

/**
 * FIG. 5, the work line. The static machine comes from the build; this moves its parts from the
 * model's timeline: the belt, the trays (rebuilt only when their paper presses down), the scan
 * carriage and gauge, the pushers, the press, the gantry and the adoption gauge. It runs only while
 * on screen, and holds a still pose per step under reduced motion.
 */
export function WorkLine({ step, picked, fig, title, hint, want, onTray, onPick, belt, hold = false }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const station = STATIONS[step % STATIONS.length];
  const [readout, setReadout] = useState(() => READOUT[station](trayAtStation(station, 0).task));
  const art = useMemo(() => ({ __html: WORKLINE_SVG }), []);

  const live = useRef({
    t: 0,
    belt: 0,
    last: 0,
    frame: 0,
    visible: false,
    still: false,
    phone: false,
    station: station as Station,
    rush: null as null | { from: number; to: number; start: number; dur: number },
    view: [0, 0, WIDTH, HEIGHT] as number[],

    draw: (() => {}) as (t: number) => void,
    readout: "",
    tray: "",
    // EE5: the belt's speed (a share of real time) easing from one detent's speed to the next, and the knob.
    speed: 1,
    ramp: null as null | { from: number; to: number; start: number },
    knob: 0,
    turn: null as null | { from: number; to: number; start: number },
    mark: null as SVGPathElement | null,
    // The reading hold: a share of the belt's speed, easing to 0 when held and back to 1 after.
    go: 1,
    goRamp: null as null | { from: number; to: number; start: number; beats: number },
    start: () => {},
  });
  const [gear, setGear] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);
  const trayRef = useRef(onTray);
  trayRef.current = onTray;
  const pickRef = useRef(onPick);
  pickRef.current = onPick;

  // W2: each station's parts are marked, and a hit area over each takes hover and click. The tabs stay
  // the keyboard's way to pick a step, so the areas are hidden from screen readers.
  useEffect(() => {
    const root = host.current;
    const svg = root?.querySelector("svg");
    if (!root || !svg) return;
    for (const station of STATIONS) {
      for (const prefix of PARTS[station]) svg.querySelectorAll(`g.it[data-name^="${prefix}"]`).forEach((g) => g.setAttribute("data-station", station));
    }
    const NS = "http://www.w3.org/2000/svg";
    const layer = document.createElementNS(NS, "g");
    layer.setAttribute("class", "wl-hits");
    layer.setAttribute("aria-hidden", "true");
    // The large areas first, so the smaller ones lie on top where they overlap.
    for (const station of ["sustain", "prioritise", "discover", "build"] as Station[]) {
      const path = document.createElementNS(NS, "path");
      path.setAttribute("d", hitPath(station));
      path.setAttribute("class", "wl-hit");
      path.addEventListener("pointerenter", () => (root.dataset.hover = station));
      path.addEventListener("pointerleave", () => delete root.dataset.hover);
      path.addEventListener("click", () => pickRef.current?.(STATIONS.indexOf(station)));
      layer.append(path);
    }
    svg.append(layer);
    return () => layer.remove();
  }, []);

  // Build the live parts once, find the static ones, and run.
  useEffect(() => {
    const root = host.current;
    const svg = root?.querySelector("svg");
    if (!root || !svg) return;
    const s = live.current;
    const line = mountLine(svg);
    s.draw = (time: number) => {
      const text = line.draw(time, s.station, s.belt);
      if (text !== s.readout) {
        s.readout = text;
        setReadout(text);
      }
      // While it runs quickly to a picked tray, the trays passing the station aren't reported: the
      // table's mark moves once, to the tray it ends on.
      const task = trayAtStation(s.station, ((time % LOOP) + LOOP) % LOOP).task.name;
      if (task !== s.tray && !s.rush) {
        s.tray = task;
        trayRef.current?.(task);
      }
    };

    s.mark = svg.querySelector<SVGPathElement>('[data-part="drive-knob"]');
    const outEase = curveFn("--ease-out");
    // The frame loop: real time, or a quick eased run to the next action of a picked station.
    const tick = (now: number) => {
      // Real time, so a slow device keeps the machine's pace; a long gap (a tab put away) is not run through.
      const dt = s.last ? Math.min((now - s.last) / 1000, 0.25) : 1 / 60;
      s.last = now;
      const before = s.t;
      // EE5: the speed eases to the knob's new setting over 2 beats; the knob turns its detent in a beat.
      if (s.ramp) {
        if (s.ramp.start < 0) s.ramp.start = now;
        const share = Math.min(1, (now - s.ramp.start) / (2 * BEAT * 1000));
        s.speed = s.ramp.from + (s.ramp.to - s.ramp.from) * ease(share);
        if (share >= 1) s.ramp = null;
      }
      if (s.goRamp) {
        if (s.goRamp.start < 0) s.goRamp.start = now;
        const share = Math.min(1, (now - s.goRamp.start) / (s.goRamp.beats * BEAT * 1000));
        s.go = s.goRamp.from + (s.goRamp.to - s.goRamp.from) * ease(share);
        if (share >= 1) s.goRamp = null;
      }
      if (s.turn) {
        if (s.turn.start < 0) s.turn.start = now;
        const share = Math.min(1, (now - s.turn.start) / (BEAT * 1000));
        s.knob = s.turn.from + (s.turn.to - s.turn.from) * outEase(share);
        s.mark?.setAttribute("d", knobMarkD(s.knob));
        if (share >= 1) s.turn = null;
      }
      if (s.rush) {
        const share = Math.min(1, (now - s.rush.start) / (s.rush.dur * 1000));
        s.t = s.rush.from + (s.rush.to - s.rush.from) * ease(share);
        if (share >= 1) s.rush = null;
      } else s.t += dt * s.speed * s.go;
      s.belt += (s.t - before) * LINE.speed;
      if (s.t > LOOP * 1000) s.t -= LOOP * 1000;
      // Phones: follow the selected station's framing (step 02's moves with its active pusher).
      if (s.phone) {
        const target = phoneFrame(s.station, ((s.t % LOOP) + LOOP) % LOOP);
        const k = 1 - Math.exp(-dt / (2 * BEAT));
        s.view = s.view.map((v, i) => v + (target[i] - v) * k);
        svg.setAttribute("viewBox", s.view.map((v) => v.toFixed(1)).join(" "));
      }
      s.draw(s.t);
      // Held and at rest, the loop sleeps until the knob or a step wakes it.
      const resting = (s.speed === 0 || s.go === 0) && !s.ramp && !s.goRamp && !s.turn && !s.rush;
      s.frame = s.visible && !s.still && !resting ? requestAnimationFrame(tick) : 0;
    };
    const start = () => {
      if (s.frame || !s.visible || s.still || document.hidden) return;
      s.last = 0;
      s.frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      if (s.frame) cancelAnimationFrame(s.frame);
      s.frame = 0;
    };
    s.start = start;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia(PHONE);
    const apply = () => {
      s.still = motion.matches;
      s.phone = phone.matches;
      if (s.still) {
        stop();
        s.t = STILL[s.station];
      }
      s.view = s.phone ? phoneFrame(s.station, s.t % LOOP) : [0, 0, WIDTH, HEIGHT];
      svg.setAttribute("viewBox", s.phone ? s.view.join(" ") : FULL);
      if (s.still) s.draw(s.t);
      else start();
    };
    motion.addEventListener("change", apply);
    phone.addEventListener("change", apply);
    // A tab put away pauses it too; it picks up where it was when the tab comes back.
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);

    // It starts when half in view, and pauses only once it is off screen.
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.5) {
          s.visible = true;
          start();
        } else if (!entry.isIntersecting) {
          s.visible = false;
          stop();
        }
      },
      { threshold: [0, 0.5] },
    );
    io.observe(root);
    s.draw(s.t);
    apply();
    return () => {
      io.disconnect();
      motion.removeEventListener("change", apply);
      document.removeEventListener("visibilitychange", onVisibility);
      phone.removeEventListener("change", apply);
      stop();
      line.dispose();
    };
  }, []);

  // A new step: light its station, frame it on phones, and say what it knows.
  useEffect(() => {
    const s = live.current;
    s.station = station;
    if (s.still) {
      s.t = STILL[station];
      // A still pose jumps straight to its framing; a running figure eases there in its frame loop.
      const svg = host.current?.querySelector("svg");
      if (s.phone && svg) {
        s.view = phoneFrame(station, s.t);
        svg.setAttribute("viewBox", s.view.join(" "));
      }
    }
    s.draw(s.t);
    // Held, the loop sleeps; a new step wakes it so a phone's framing can glide to the station.
    s.start();
  }, [station]);

  // Someone picked a step: play that station's next action, running there quickly if it's far off.
  useEffect(() => {
    if (!picked) return;
    const s = live.current;
    if (s.still) return;
    const here = s.t % LOOP;
    const to = nextAction(STATIONS[step % STATIONS.length], here);
    const span = to - here;
    // A quick run there: 3 to 11 beats, longer the further it is, in whole beats.
    const run = Math.min(11, Math.max(3, Math.round((0.35 + span * 0.04) / BEAT)));
    s.rush = { from: s.t, to: s.t + span, start: performance.now(), dur: run * BEAT };
    s.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked]);

  // Someone pointed at a table row: run that task's tray into the lit station, quickly if it's far off.
  useEffect(() => {
    if (!want) return;
    const s = live.current;
    const here = ((s.t % LOOP) + LOOP) % LOOP;
    const to = nextActionFor(STATIONS[step % STATIONS.length], want.task, here);
    const span = to - here;
    if (s.still) {
      s.t = to;
      s.draw(s.t);
      return;
    }
    const run = Math.min(11, Math.max(3, Math.round((0.35 + span * 0.04) / BEAT)));
    s.rush = { from: s.t, to: s.t + span, start: performance.now(), dur: run * BEAT };
    s.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [want?.n]);

  // Reading the step panel holds the belt (a beat to stop), so what is marked in its table stays put; it
  // runs on 2 beats after the reader leaves (and takes 2 to come up to speed). A click still runs it.
  useEffect(() => {
    const s = live.current;
    if (hold) {
      s.goRamp = { from: s.go, to: 0, start: -1, beats: 1 };
      s.start();
      return;
    }
    if (s.go === 1 && !s.goRamp) return;
    const wait = window.setTimeout(() => {
      s.goRamp = { from: s.go, to: 1, start: -1, beats: 2 };
      s.start();
    }, 2 * BEAT * 1000);
    return () => window.clearTimeout(wait);
  }, [hold]);

  // EE5: the knob takes the belt to its next speed, and the hint says which for 8 beats.
  const flashTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(flashTimer.current), []);
  const shift = () => {
    const s = live.current;
    const next = (gear + 1) % SPEEDS.length;
    setGear(next);
    // Each ramp starts on the next frame, on the loop's own clock.
    s.ramp = { from: s.speed, to: SPEEDS[next], start: -1 };
    s.turn = { from: s.knob, to: s.knob + DETENT, start: -1 };
    s.start();
    if (belt) {
      setFlash(belt.states[next]);
      window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => setFlash(null), 8 * BEAT * 1000);
    }
  };

  return (
    <WorkLineFrame fig={fig} title={title} hint={flash ?? hint} readout={readout}>
      <div className="wl-stage">
        <div ref={host} className="wl" data-lit={station} dangerouslySetInnerHTML={art} />
        {belt && (
          <button type="button" className="wl-knob" style={KNOB_HIT} aria-label={`${belt.label}: ${belt.names[gear]}`} onClick={shift} />
        )}
      </div>
    </WorkLineFrame>
  );
}

