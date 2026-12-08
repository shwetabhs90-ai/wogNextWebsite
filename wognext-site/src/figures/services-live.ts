// The Services figures, alive (FIG. 2 to 4). Each plays its service once as its card arrives, and
// again on hover or keyboard focus, then idles slowly:
//   typewriter: a line types itself, key by key, the carriage stepping; the module's lens lights,
//               the typing doubles, and lines complete themselves, each ending in a carriage return
//   balance:    the beam is released from the right stop, swings hard, overshoots and settles
//               tipped toward the paper; idle, it breathes about its reading
//   gears:      the pilot starts, and each larger gear drops down its arbor into mesh in turn with a
//               jolt, until the whole train turns; idle, the train creeps
// Swings and kicks are springs that overshoot (stiffness 260, damping 14); every time is a whole
// number of beats. Under reduced motion each holds its rest pose, as drawn by the build.
import * as k from "./workline-kit.ts";
import * as SG from "./services-geometry.ts";
import { SERVICE_SVG } from "./services-art.ts";
import { beat, stillMotion } from "./workline-motion.ts";

export { SERVICE_SVG };
export type Kind = keyof typeof SERVICE_SVG;
export type Player = {
  play: () => void;
  dispose: () => void;
  /** EE3, the typewriter only: a key typed while it has focus, Enter, and focus leaving it. */
  type?: (ch: string) => void;
  enter?: () => void;
  blur?: () => void;
};

const DEG = Math.PI / 180;
/** The swing and kick spring, from the brief: stiff, and light enough on damping to overshoot. */
const KICK = { k: 260, c: 14 };

type Tick = (now: number, dt: number) => boolean; // true while it has more to do this frame

/** Run `tick` on animation frames while the figure is on screen and the tab is showing. */
function loop(root: HTMLElement, tick: Tick) {
  let frame = 0;
  let last = 0;
  let visible = false;
  const run = (now: number) => {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
    last = now;
    tick(now, dt);
    frame = visible && !document.hidden ? requestAnimationFrame(run) : 0;
  };
  const wake = () => {
    if (frame || !visible || document.hidden) return;
    last = 0;
    frame = requestAnimationFrame(run);
  };
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  });
  io.observe(root);
  document.addEventListener("visibilitychange", wake);
  return {
    wake,
    dispose: () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", wake);
      if (frame) cancelAnimationFrame(frame);
    },
  };
}

/** A spring's step (semi-implicit Euler, substeps for stiffness). */
function spring(s: { x: number; v: number }, target: number, dt: number, { k: stiff, c } = KICK) {
  const n = 4;
  for (let i = 0; i < n; i++) {
    s.v += (stiff * (target - s.x) - c * s.v) * (dt / n);
    s.x += s.v * (dt / n);
  }
}

const easeIn = (t: number) => t * t * t;
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const move = (el: Element | null, P: SG.Projection, v: [number, number, number]) => {
  if (!el) return;
  const [dx, dy] = k.axisVector(P, v);
  el.setAttribute("transform", `translate(${dx.toFixed(2)} ${dy.toFixed(2)})`);
};

// ---------------------------------------------------------------------------------------------
// FIG. 3, the balance.
function balance(root: HTMLElement): Player {
  const P = SG.PROJ.balance;
  const svg = root.querySelector("svg")!;
  const beamEl = svg.querySelector('[data-part="beam"]');
  const hangL = svg.querySelectorAll('[data-part="hangL"]');
  const hangR = svg.querySelectorAll('[data-part="hangR"]');
  const { rest, stop } = SG.BAL;
  const s = { x: stop, v: 0 };
  let held: null | { from: number; start: number } = null; // being lifted back onto the stop
  let released = false;
  let wanted = false; // play() asks; the frame loop starts it, on the frame clock
  let clock = 0;
  const draw = (tilt: number) => {
    if (beamEl) beamEl.innerHTML = SG.beamSvg(P, tilt);
    hangL.forEach((el) => move(el, P, SG.panShift(-1, tilt)));
    hangR.forEach((el) => move(el, P, SG.panShift(1, tilt)));
  };
  // Before it arrives, the beam waits on the right stop: the cards look heavier.
  draw(stop);
  const lp = loop(root, (now, dt) => {
    clock += dt;
    if (wanted) {
      wanted = false;
      if (!released) {
        released = true; // first time: it is already on the stop; let it go
        s.v = 0;
      } else held = { from: s.x, start: now };
    }
    if (held) {
      // The arrest lifts it back onto the stop, two beats, and lets go.
      const t = clamp01((now - held.start) / (2 * beat()));
      s.x = held.from + (stop - held.from) * easeInOut(t);
      s.v = 0;
      if (t >= 1) {
        held = null;
        released = true;
      }
    } else if (released) {
      // Free: it swings toward the paper, overshoots, and breathes about its reading (±0.3°, 48 beats).
      const breathe = 0.3 * DEG * Math.sin((clock / ((48 * beat()) / 1000)) * Math.PI * 2);
      spring(s, rest + breathe, dt);
    }
    draw(s.x);
    return true;
  });
  return {
    play: () => {
      if (held) return;
      wanted = true;
      lp.wake();
    },
    dispose: lp.dispose,
  };
}

// ---------------------------------------------------------------------------------------------
// FIG. 4, the gear train.
function gears(root: HTMLElement): Player {
  const P = SG.PROJ.gears;
  const svg = root.querySelector("svg")!;
  const n = SG.GEARS.length;
  const bodyEl = Array.from({ length: n }, (_, i) => svg.querySelector(`[data-part="gear${i}"]`));
  const hubEl = Array.from({ length: n }, (_, i) => svg.querySelector(`[data-part="hub${i}"]`));
  const RUN = Math.PI * 2 * 0.8; // the pilot at full speed, rad/s
  const CREEP = 0.32; // idle, rad/s
  const pitch = (Math.PI * 2) / SG.GEARS[0].n; // one pilot tooth
  const g = SG.GEARS.map(() => ({ lift: 0, angle: 0, kick: { x: 0, v: 0 }, frozen: 0, locked: true }));
  let pilot = 0;
  let speed = 0;
  // A run: when it began, the pilot's angle then, and each gear's drop and landing times (ms).
  type Run = { start: number; from: number; land: number[]; table: number[]; phase: "stop" | "lift" | "go" };
  let run: null | Run = null;
  // A gear up its arbor sits above the smaller gear in front of it, so while raised it is drawn
  // after everything at the gears' level; raised gears keep the drawn order among themselves (they
  // are level with each other). On landing each goes back to its place.
  const stack = Array.from(svg.querySelectorAll<SVGElement>('[data-part^="gear"], [data-part^="hub"], [data-part^="top"]'))
    .map((el) => ({ el, gear: Number(el.dataset.part!.replace(/\D/g, "")), home: el.parentNode!.insertBefore(document.createComment(""), el) }))
    .filter((entry) => entry.gear > 0);
  let raisedKey = "";
  const restack = () => {
    const key = g.map((gear) => (gear.lift > 0.01 ? 1 : 0)).join("");
    if (key === raisedKey) return;
    raisedKey = key;
    for (const { el, gear, home } of stack) {
      if (g[gear].lift > 0.01) svg.appendChild(el);
      else home.after(el);
    }
  };
  const draw = () => {
    restack();
    g.forEach((gear, i) => {
      const angle = gear.locked ? SG.PHASE[i].a + SG.PHASE[i].b * pilot + gear.kick.x : gear.frozen;
      gear.angle = angle;
      if (bodyEl[i]) bodyEl[i]!.innerHTML = SG.lowPostSvg(P, i, gear.lift) + SG.gearSvg(P, i, angle, gear.lift);
      if (hubEl[i]) hubEl[i]!.innerHTML = SG.hubSvg(P, i, gear.lift);
    });
  };
  const lift = () =>
    g.forEach((gear, i) => {
      if (i === 0) return;
      gear.frozen = SG.PHASE[i].a + SG.PHASE[i].b * pilot;
      gear.locked = false;
      gear.lift = SG.GEAR.lift;
    });
  // Before it arrives, the pilot stands still and the larger gears wait up their arbors.
  lift();
  draw();

  /** Plan a run from the pilot's angle now: it spins up over 2 beats; gear i lands 3 beats after the
   * one before it, at the moment the pilot has turned a whole number of teeth since it stopped, so
   * the falling gear's teeth meet the gaps. */
  const plan = (now: number) => {
    const B = beat() / 1000;
    const from = pilot;
    const land: number[] = [];
    const table: number[] = [0];
    let t = 0;
    let a = 0;
    const dt = 1 / 480;
    let next = 1;
    while (next < n && t < 10) {
      const w = RUN * easeInOut(clamp01(t / (2 * B)));
      a += w * dt;
      t += dt;
      table.push(a);
      if (t >= 3 * next * B && Math.floor(a / pitch) > Math.floor((a - w * dt) / pitch)) {
        // Land on the tooth exactly: the table is shifted so the crossing is at a whole tooth.
        table[table.length - 1] = Math.floor(a / pitch) * pitch;
        a = table[table.length - 1];
        land.push(now + t * 1000);
        next += 1;
      }
    }
    return { start: now, from, land, table, phase: "go" as const };
  };

  let wanted = false;
  const lp = loop(root, (now, dt) => {
    const B = beat() / 1000;
    if (wanted) {
      wanted = false;
      run = g.every((gear, i) => i === 0 || !gear.locked) && speed === 0 ? plan(now) : { start: now, from: pilot, land: [], table: [], phase: "stop" };
    }
    if (run?.phase === "stop") {
      // A replay: the train coasts to a stop in 2 beats, then the larger gears lift off in 2.
      speed = Math.max(0, speed - (RUN / (2 * B)) * dt);
      pilot += speed * dt;
      if (speed === 0) {
        lift();
        g.forEach((gear, i) => i && (gear.lift = 0));
        run = { ...run, phase: "lift", start: now };
      }
    } else if (run?.phase === "lift") {
      const t = clamp01((now - run.start) / (2 * beat()));
      g.forEach((gear, i) => i && (gear.lift = SG.GEAR.lift * easeOut(t)));
      if (t >= 1) run = plan(now);
    } else if (run?.phase === "go") {
      const t = (now - run.start) / 1000;
      // The pilot follows the spin-up the landings were planned on, then runs on at full speed.
      const at = Math.floor(t * 480);
      speed = RUN * easeInOut(clamp01(t / (2 * B)));
      pilot = at < run.table.length ? run.from + run.table[at] : pilot + speed * dt;
      run.land.forEach((at, j) => {
        const gear = g[j + 1];
        if (gear.locked) return;
        const fall = clamp01(1 - (at - now) / beat()); // one beat's fall, gravity-eased
        gear.lift = SG.GEAR.lift * (1 - easeIn(fall));
        if (now >= at) {
          // It lands: from now it turns with the train, and the mesh kicks it 2° on and back.
          gear.lift = 0;
          gear.locked = true;
          gear.kick = { x: 2 * DEG * Math.sign(SG.PHASE[j + 1].b), v: 0 };
        }
      });
      if (g.every((gear) => gear.locked) && now > run.land[run.land.length - 1] + 4 * beat()) run = null;
    } else {
      // Idle: the train slows to a creep over 8 beats.
      speed += (CREEP - speed) * clamp01(dt / (8 * B / 3));
      pilot += speed * dt;
    }
    g.forEach((gear) => gear.locked && spring(gear.kick, 0, dt));
    draw();
    return true;
  });
  return {
    play: () => {
      if (run) return;
      wanted = true;
      lp.wake();
    },
    dispose: lp.dispose,
  };
}

// ---------------------------------------------------------------------------------------------
// FIG. 2, the typewriter.
function typewriter(root: HTMLElement): Player {
  const P = SG.PROJ.typewriter;
  const { TW } = SG;
  const svg = root.querySelector("svg")!;
  const carriageEls = svg.querySelectorAll('[data-part="carriage"]');
  const lineEls = Array.from(svg.querySelectorAll<SVGPathElement>(".sv-type"));
  const keys: Element[][] = [];
  TW.rows.forEach((row, r) => {
    for (let j = 0; j < row.n; j++) keys.push(Array.from(svg.querySelectorAll(`[data-part="key${r}.${j}"]`)));
  });
  const restC = SG.carriageAt(TW.rest);
  // What is on the sheet: the line being typed and how far, as the build drew it.
  let line = 2;
  let letter = TW.rest;
  const carriage = { x: restC, v: 0 };
  let feed = 0; // a line feed in progress, 0..1 of a line
  let ret: null | { from: number; start: number } = null;
  const strikes: { key: number; start: number }[] = [];
  // The script: "hand" letters, then the lens lights, "fast" letters, the rest "completes", return.
  // EE3: "typed" while a visitor types on it (each key a letter); after TAKE_OVER keys on a line the
  // lens lights and it "finish"es the line at the fast pace (twice the hand's), then hands back.
  type Mode = "rest" | "hand" | "fast" | "complete" | "return" | "idle" | "typed" | "finish";
  const TAKE_OVER = 10;
  let typed = 0;
  let typing = false;
  let mode: Mode = "rest";
  let resume: Mode = "rest"; // what the script goes back to after a return
  let count = 0;
  let next = 0;
  let completes = 0;
  let sweep: null | { from: number; to: number; start: number } = null;

  const on = (value: boolean) => (value ? (root.dataset.on = "") : delete root.dataset.on);
  const drawText = () => {
    lineEls.forEach((el) => {
      const back = Number(el.dataset.line);
      const i = line - back;
      if (i < 0) return el.setAttribute("d", "");
      // A line feed lifts every line one line pitch up the sheet as the carriage returns.
      el.setAttribute("d", SG.lineD(SG.lineOf(i), i === line ? letter : 99, SG.LINE_W + (back + feed) * TW.line));
    });
  };
  const keyOf = (ch: string) => (ch.toLowerCase().charCodeAt(0) * 7) % keys.length;
  // A letter: the key for it dips (for a visitor's key, the key they typed), and the next stroke inks.
  const strike = (now: number, key?: number) => {
    const ch = SG.lineOf(line)[letter] ?? " ";
    if (key !== undefined) strikes.push({ key, start: now });
    else if (ch !== " ") strikes.push({ key: keyOf(ch), start: now });
    letter += 1;
  };
  const lineDone = () => letter >= SG.lineOf(line).length;

  on(false);
  const lp = loop(root, (now, dt) => {
    const B = beat();
    // The script's clock.
    if (mode !== "rest" && mode !== "return" && mode !== "typed" && !sweep && now >= next) {
      if (lineDone()) {
        resume = mode === "complete" ? (completes + 1 < 2 ? "fast" : "idle") : mode === "finish" ? (typing ? "typed" : "idle") : mode;
        if (mode === "complete") completes += 1;
        mode = "return";
        ret = { from: carriage.x, start: now };
      } else if (mode === "hand") {
        strike(now);
        count += 1;
        next = now + 2 * B;
        if (count >= 6) {
          on(true);
          mode = "fast";
          count = 0;
        }
      } else if (mode === "fast") {
        strike(now);
        count += 1;
        next = now + B;
        if (count >= 4) mode = "complete";
      } else if (mode === "complete") {
        // The rest of the line completes itself: three beats, the keys rattling under it.
        sweep = { from: letter, to: SG.lineOf(line).length, start: now };
      } else if (mode === "idle") {
        strike(now);
        next = now + 6 * B;
      } else if (mode === "finish") {
        strike(now);
        next = now + B;
      }
    }
    if (sweep) {
      const t = clamp01((now - sweep.start) / (3 * B));
      const target = Math.round(sweep.from + (sweep.to - sweep.from) * easeInOut(t));
      while (letter < target) strike(now);
      if (t >= 1) {
        sweep = null;
        next = now;
      }
    }
    // The carriage: a crisp escapement step to each letter, or the return to the margin.
    if (ret) {
      const t = (now - ret.start) / (2 * B);
      const to = SG.carriageAt(0);
      if (t < 1) carriage.x = ret.from + (to - ret.from) * easeIn(clamp01(t));
      else {
        // It hits the margin stop and rebounds a little, settling in two beats.
        const after = (now - ret.start - 2 * B) / 1000;
        carriage.x = to - 1.4 * Math.exp(-after / (B / 1000)) * Math.sin((after / ((2 * B) / 1000)) * Math.PI * 2);
      }
      feed = clamp01(t);
      if (t >= 2) {
        ret = null;
        feed = 0;
        line += 1;
        letter = 0;
        mode = resume;
        count = 0;
        next = now + 2 * B;
        // A visitor's next line starts by hand again, with the module off.
        if (mode === "typed") {
          typed = 0;
          on(false);
        }
      }
    } else spring(carriage, SG.carriageAt(letter), dt, { k: 1400, c: 75 });
    carriageEls.forEach((el) => move(el, P, [carriage.x - restC, 0, 0]));
    // Keys: down in a third of a beat, back up in two thirds.
    keys.forEach((els) => els.forEach((el) => el.removeAttribute("transform")));
    for (let i = strikes.length - 1; i >= 0; i--) {
      const t = (now - strikes[i].start) / B;
      if (t > 1) {
        strikes.splice(i, 1);
        continue;
      }
      const depth = t < 1 / 3 ? easeOut(t * 3) : 1 - easeInOut((t - 1 / 3) * 1.5);
      keys[strikes[i].key].forEach((el) => move(el, P, [0, 0, -TW.key.travel * depth]));
    }
    drawText();
    return true;
  });
  return {
    play: () => {
      if (mode !== "rest" && mode !== "idle") return;
      on(false);
      mode = "hand";
      count = 0;
      completes = 0;
      next = 0; // the next frame
      lp.wake();
    },
    dispose: lp.dispose,
    type: (ch: string) => {
      // While the module finishes the line or the carriage returns, keys wait their turn.
      if (mode === "return" || mode === "finish" || sweep) return;
      const now = performance.now();
      typing = true;
      if (mode !== "typed") {
        mode = "typed";
        typed = 0;
        on(false);
      }
      strike(now, keyOf(ch));
      typed += 1;
      if (lineDone()) {
        resume = "typed";
        mode = "return";
        ret = { from: carriage.x, start: now };
      } else if (typed >= TAKE_OVER) {
        on(true);
        mode = "finish";
        next = now + beat();
      }
      lp.wake();
    },
    enter: () => {
      if (mode === "return" || sweep) return;
      typing = true;
      resume = "typed";
      mode = "return";
      ret = { from: carriage.x, start: performance.now() };
      lp.wake();
    },
    blur: () => {
      typing = false;
      if (mode === "typed") {
        mode = "idle";
        next = performance.now() + 6 * beat();
      }
    },
  };
}

/** Start a figure: its live parts take over from the drawing, and it waits for `play()`. */
export function startFigure(root: HTMLElement, kind: Kind): Player {
  if (stillMotion()) {
    if (kind === "typewriter") root.dataset.on = "";
    return { play: () => {}, dispose: () => {} };
  }
  return kind === "balance" ? balance(root) : kind === "gears" ? gears(root) : typewriter(root);
}
