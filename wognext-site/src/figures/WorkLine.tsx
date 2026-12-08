import { useEffect, useMemo, useRef, useState } from "react";
import {
  LINE,
  LOOP,
  PUSHER,
  READOUT,
  RESET_AT,
  STATIONS,
  TOOLS,
  TRAYS,
  ease,
  gantryAt,
  lastWeekAt,
  nextAction,
  pushersAt,
  stationsAt,
  trayAt,
  trayAtStation,
  type Station,
} from "../workline.model";
import { ADOPT, COUNTER_PITCH, GAUGE, PRESS, WORKLINE_SVG } from "./workline-art";
import { CART, HEIGHT, OUT, STATION_BOX, WIDTH, cartridgeAt, depth, frameOf, gripperSvg, seamD, shift, slotOf, traySvg } from "./workline-geometry";
import { CARRY_GAP, byPress, scene, toolIndex } from "./workline-scene";
import { WorkLineFrame } from "./workline-frame";
import "./workline.css";

type Props = {
  step: number;
  /** Bumped each time someone picks a step: the machine then plays that station's next action. */
  picked: number;
  fig: number;
  title: string;
  hint: string;
};

const SVG_NS = "http://www.w3.org/2000/svg";
const FULL = `0 0 ${WIDTH} ${HEIGHT}`;
/** Phones see one station at a time, framed from the same drawing, all at one aspect. */
const PHONE = "(max-width: 640px)";
const PHONE_ASPECT = 1.1;
const FRAMES: Record<Station, number[]> = {
  discover: frameOf(STATION_BOX.discover, 8, PHONE_ASPECT),
  prioritise: frameOf(STATION_BOX.prioritise, 8, PHONE_ASPECT),
  build: frameOf(STATION_BOX.build, 8, PHONE_ASPECT),
  sustain: frameOf(STATION_BOX.sustain, 8, PHONE_ASPECT),
};

/** A still per step for reduced motion: the first time its station acts, part-way through. */
const STILL: Record<Station, number> = {
  discover: nextAction("discover", -1) + 0.9,
  prioritise: nextAction("prioritise", -1) + 0.8,
  build: nextAction("build", -1) + 1.3,
  sustain: nextAction("sustain", -1) + 1.4,
};

/**
 * FIG. 5, the work line. The static machine comes from the build; this moves its parts from the
 * model's timeline: the belt, the trays (rebuilt only when their paper presses down), the scan
 * carriage and gauge, the pushers, the press, the gantry and the adoption gauge. It runs only while
 * on screen, and holds a still pose per step under reduced motion.
 */
export function WorkLine({ step, picked, fig, title, hint }: Props) {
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
    viewFrom: [0, 0, WIDTH, HEIGHT] as number[],
    viewTo: [0, 0, WIDTH, HEIGHT] as number[],
    viewStart: 0,
    draw: (() => {}) as (t: number) => void,
    readout: "",
  });

  // Build the live parts once, find the static ones, and run.
  useEffect(() => {
    const root = host.current;
    const svg = root?.querySelector("svg");
    if (!root || !svg) return;
    const s = live.current;
    const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);
    const slots = new Map<string, SVGGElement>();
    svg.querySelectorAll<SVGGElement>("[data-slot]").forEach((g) => slots.set(g.dataset.slot!, g));

    // This week's six trays, and last week's six, which stand in the output rack until it clears.
    const trays = [false, true].flatMap((last) =>
      TRAYS.map((plan) => {
        const el = document.createElementNS(SVG_NS, "g");
        el.setAttribute("class", "wl-tray");
        return { plan, last, el, key: "", slot: "", depth: 0, move: "" };
      }),
    );
    const seams = q<SVGPathElement>('[data-part="seams"]');
    const chain = q<SVGPathElement>('[data-part="chain"]');
    const scan = q<SVGGElement>('[data-part="scan"]');
    const gauge = q<SVGPathElement>('[data-part="gauge-needle"] path');
    const adopt = q<SVGPathElement>('[data-part="adopt-needle"] path');
    const pushers = (side: "front" | "back") =>
      Array.from({ length: 6 }, (_, i) => {
        const el = q<SVGGElement>(`[data-part="push-${side}-${i + 1}"]`);
        return { el, hold: el?.querySelector<SVGPathElement>("[data-hold]") ?? null, move: "" };
      });
    const front = pushers("front");
    const back = pushers("back");
    const shuttle = q<SVGGElement>('[data-part="shuttle"]');
    const carts = Array.from({ length: TOOLS.length }, (_, i) => q<SVGGElement>(`[data-cart="${i}"]`));
    const ram = q<SVGGElement>('[data-part="ram"]');
    const ramCart = q<SVGGElement>('[data-part="ram-cart"]');
    const carriage = q<SVGGElement>('[data-part="carriage"]');
    const gripper = q<SVGGElement>('[data-part="gripper"]');
    const drums = Array.from(svg.querySelectorAll<SVGGElement>(".wl-counter [data-drum]")).sort((a, b) => Number(a.dataset.drum) - Number(b.dataset.drum));
    let ramTool = -1;
    let gripKey = "";
    const memo = new Map<Element, string>();
    const set = (el: Element | null, name: string, value: string) => {
      if (!el) return;
      const key = `${name}`;
      const prev = memo.get(el) ?? "";
      const next = `${key}=${value}`;
      if (prev.includes(next)) return;
      el.setAttribute(name, value);
      memo.set(el, prev.split("|").filter((p) => !p.startsWith(`${key}=`)).concat(next).join("|"));
    };
    const move = (el: Element | null, by: [number, number, number]) => {
      const [dx, dy] = shift(by);
      set(el, "transform", `translate(${dx.toFixed(2)} ${dy.toFixed(2)})`);
      return [dx, dy];
    };
    const flag = (el: Element | null, name: string, on: boolean) => {
      if (!el) return;
      if (on && !el.hasAttribute(name)) el.setAttribute(name, "");
      if (!on && el.hasAttribute(name)) el.removeAttribute(name);
    };

    s.draw = (time: number) => {
      const t = ((time % LOOP) + LOOP) % LOOP;
      const lit = s.station;
      const at = scene(t);
      const st = stationsAt(t);
      set(seams, "d", seamD(LINE.beltV + s.belt));
      // The chain to the counter runs with the belt, geared down.
      if (chain) chain.style.strokeDashoffset = (-(s.belt * 0.08) % 28.0).toFixed(2);

      // The trays: built when their look changes, moved, and kept in their slot far to near.
      const pressed = byPress.filter((tr) => t >= tr.at.seat).pop();
      const changed = new Set<SVGGElement>();
      for (const tray of trays) {
        const p = tray.last ? lastWeekAt(tray.plan, t) : trayAt(tray.plan, t);
        const hidden = p.gone >= 0.995;
        tray.el.style.display = hidden ? "none" : "";
        if (hidden) continue;
        const litCart = !tray.last && lit === "build" && !at.carrying && pressed === tray.plan;
        const fitted = tray.last || t >= tray.plan.at.seat ? 1 : 0;
        const look = {
          height: Math.round(p.height * 10) / 10,
          tag: Math.round(p.tag * 50) / 50,
          seated: fitted,
          cartridge: fitted,
          litCartridge: litCart,
        };
        const key = JSON.stringify(look);
        if (key !== tray.key) {
          tray.key = key;
          tray.el.innerHTML = traySvg(tray.plan.task, look);
        }
        flag(tray.el, "data-cartridge-lit", litCart);
        move(tray.el, [p.u, p.v, p.z]);
        tray.el.style.opacity = p.gone > 0.005 ? String(1 - p.gone) : "";
        tray.depth = depth([p.u, p.v, p.z]);
        const slot = slotOf(p);
        if (slot !== tray.slot) {
          tray.slot = slot;
          slots.get(slot)?.appendChild(tray.el);
          changed.add(slots.get(slot)!);
        }
      }
      for (const g of slots.values()) {
        const kids = trays.filter((tr) => tr.el.parentNode === g);
        if (kids.length < 2) continue;
        const order = [...kids].sort((a, b) => a.depth - b.depth);
        if (changed.has(g) || order.some((tr, i) => g.children[i] !== tr.el)) order.forEach((tr) => g.appendChild(tr.el));
      }

      // Station 1: the scan carriage and the gauge.
      move(scan, [at.sweep, 0, 0]);
      set(gauge, "transform", `rotate(${(GAUGE.from + (GAUGE.span * at.reading) / GAUGE.max).toFixed(2)} ${GAUGE.x} ${-GAUGE.z})`);

      // Station 2: the pushers. Each rod's clip stays at its gland while the rod moves.
      const push = pushersAt(t);
      const stroke = (list: typeof front, faces: number[], rest: number, side: "front" | "back") =>
        list.forEach((p, i) => {
          const [dx, dy] = move(p.el, [0, faces[i] - rest, 0]);
          set(p.hold, "transform", `translate(${(-dx).toFixed(2)} ${(-dy).toFixed(2)})`);
          flag(p.el, "data-pusher-lit", lit === "prioritise" && push.active?.rank === i + 1 && push.active.side === side);
        });
      stroke(front, push.front, PUSHER.front, "front");
      stroke(back, push.back, PUSHER.back, "back");

      // Station 3: the shuttle, the cartridges still in it, and the ram.
      move(shuttle, [at.shuttle, 0, 0]);
      carts.forEach((el, i) => {
        const owner = TRAYS.find((tr) => toolIndex(tr) === i)!;
        const gone = t >= owner.at.press + 0.6 && t < RESET_AT + 1.2;
        const back = t >= RESET_AT + 1.2 ? ease((t - RESET_AT - 1.2) / 0.6) : 1;
        if (el) el.style.opacity = gone ? "0" : back < 1 ? String(back) : "";
      });
      move(ram, [0, 0, at.ram]);
      if (ramCart) {
        const tool = at.carrying ? toolIndex(at.carrying) : -1;
        if (tool !== ramTool) {
          ramTool = tool;
          const w = CART.x1 - CART.x0;
          const d = CART.y1 - CART.y0;
          ramCart.innerHTML = tool < 0 ? "" : cartridgeAt(tool, [PRESS.x - w / 2, PRESS.y - d / 2, PRESS.magZ + 2], true);
        }
        // It rides in the ram, its top on the chuck, which rests 2 above the pocket it comes from.
        set(ramCart, "transform", `translate(${shift([0, 0, CARRY_GAP]).map((n) => n.toFixed(2)).join(" ")})`);
        flag(ramCart, "data-cartridge-lit", lit === "build" && tool >= 0);
      }

      // Station 4: the adoption gauge, and the counter's drums rolling to the hours saved so far this
      // week, like an odometer: each drum turns on only while the one below it rolls from 9 to 0.
      set(adopt, "transform", `rotate(${(ADOPT.from + ADOPT.span * st.adoption).toFixed(2)} ${ADOPT.x} ${-ADOPT.z})`);
      drums.forEach((el, i) => {
        const place = 10 ** i;
        const below = st.counted % place;
        const carry = i === 0 ? 0 : Math.max(0, below - (place - 1));
        const q = i === 0 ? st.counted % 10 : (Math.floor(st.counted / place) % 10) + carry;
        set(el, "transform", `translate(0 ${(-q * COUNTER_PITCH).toFixed(2)})`);
      });

      // The output gantry.
      const g = gantryAt(t);
      move(carriage, [0, g.y - LINE.beltV, 0]);
      const gk = `${g.z.toFixed(1)}:${g.open.toFixed(2)}`;
      if (gripper && gk !== gripKey) {
        gripKey = gk;
        gripper.innerHTML = gripperSvg(OUT.x, LINE.beltV, g.z, g.open);
      }

      // The readout says what the lit station knows about its tray.
      const text = READOUT[lit](trayAtStation(lit, t).task);
      if (text !== s.readout) {
        s.readout = text;
        setReadout(text);
      }
    };

    // The frame loop: real time, or a quick eased run to the next action of a picked station.
    const tick = (now: number) => {
      // Real time, so a slow device keeps the machine's pace; a long gap (a tab put away) is not run through.
      const dt = s.last ? Math.min((now - s.last) / 1000, 0.25) : 1 / 60;
      s.last = now;
      const before = s.t;
      if (s.rush) {
        const share = Math.min(1, (now - s.rush.start) / (s.rush.dur * 1000));
        s.t = s.rush.from + (s.rush.to - s.rush.from) * ease(share);
        if (share >= 1) s.rush = null;
      } else s.t += dt;
      s.belt += (s.t - before) * LINE.speed;
      if (s.t > LOOP * 1000) s.t -= LOOP * 1000;
      // Phones: pan to the selected station's framing.
      if (s.phone) {
        const share = Math.min(1, (now - s.viewStart) / 600);
        const k = ease(share);
        const view = s.viewFrom.map((v, i) => v + (s.viewTo[i] - v) * k);
        svg.setAttribute("viewBox", view.map((v) => v.toFixed(1)).join(" "));
      }
      s.draw(s.t);
      s.frame = s.visible && !s.still ? requestAnimationFrame(tick) : 0;
    };
    const start = () => {
      if (s.frame || !s.visible || s.still) return;
      s.last = 0;
      s.frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      if (s.frame) cancelAnimationFrame(s.frame);
      s.frame = 0;
    };

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia(PHONE);
    const apply = () => {
      s.still = motion.matches;
      s.phone = phone.matches;
      const frame = s.phone ? FRAMES[s.station] : [0, 0, WIDTH, HEIGHT];
      s.viewFrom = s.viewTo = frame;
      svg.setAttribute("viewBox", s.phone ? frame.join(" ") : FULL);
      if (s.still) {
        stop();
        s.t = STILL[s.station];
        s.draw(s.t);
      } else start();
    };
    motion.addEventListener("change", apply);
    phone.addEventListener("change", apply);

    const io = new IntersectionObserver(
      ([entry]) => {
        s.visible = entry.isIntersecting;
        if (s.visible) start();
        else stop();
      },
      { rootMargin: "120px 0px" },
    );
    io.observe(root);
    s.draw(s.t);
    apply();
    return () => {
      io.disconnect();
      motion.removeEventListener("change", apply);
      phone.removeEventListener("change", apply);
      stop();
      for (const tray of trays) tray.el.remove();
    };
  }, []);

  // A new step: light its station, frame it on phones, and say what it knows.
  useEffect(() => {
    const s = live.current;
    s.station = station;
    const svg = host.current?.querySelector("svg");
    if (s.phone && svg) {
      s.viewFrom = (svg.getAttribute("viewBox") ?? FULL).split(" ").map(Number);
      s.viewTo = FRAMES[station];
      s.viewStart = performance.now();
    }
    if (s.still) s.t = STILL[station];
    s.draw(s.t);
  }, [station]);

  // Someone picked a step: play that station's next action, running there quickly if it's far off.
  useEffect(() => {
    if (!picked) return;
    const s = live.current;
    if (s.still) return;
    const here = s.t % LOOP;
    const to = nextAction(STATIONS[step % STATIONS.length], here);
    const span = to - here;
    s.rush = { from: s.t, to: s.t + span, start: performance.now(), dur: Math.min(1.4, 0.35 + span * 0.04) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked]);

  return (
    <WorkLineFrame fig={fig} title={title} hint={hint} readout={readout}>
      <div ref={host} className="wl" data-lit={station} dangerouslySetInnerHTML={art} />
    </WorkLineFrame>
  );
}

