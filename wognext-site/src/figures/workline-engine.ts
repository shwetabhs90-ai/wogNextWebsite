// FIG. 5, the work line's engine: finds the moving parts in a drawing from the build (the whole
// line, or a Services crop of it), and draws them at any moment of the model's timeline. WorkLine.tsx
// runs it on the full figure; stations.tsx runs it on the close-ups. Writes attributes only when
// they change, and rebuilds a tray only when its paper presses down.
import {
  BEAT,
  LINE,
  LOOP,
  PUSHER,
  READOUT,
  RESET_AT,
  TOOLS,
  TRAYS,
  ease,
  gantryAt,
  lastWeekAt,
  pushersAt,
  stationsAt,
  trayAt,
  trayAtStation,
  type Station,
} from "../workline.model.ts";
import { ADOPT, COUNTER_PITCH, GAUGE, PRESS } from "./workline-parts.ts";
import { CART, OUT, cartridgeAt, depth, gripperSvg, seamD, shift, slotOf, traySvg } from "./workline-geometry.ts";
import { CARRY_GAP, byPress, scene, toolIndex } from "./workline-scene.ts";

const SVG_NS = "http://www.w3.org/2000/svg";

export type Line = {
  /** Draw the machine at loop time `time`, with `lit` the selected station, the belt run `belt` units. Returns the readout. */
  draw: (time: number, lit: Station | "", belt: number) => string;
  dispose: () => void;
};

export function mountLine(svg: SVGSVGElement): Line {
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

  const draw = (time: number, lit: Station | "", belt: number) => {
    const t = ((time % LOOP) + LOOP) % LOOP;
    const at = scene(t);
    const st = stationsAt(t);
    set(seams, "d", seamD(LINE.beltV + belt));
    // The chain to the counter runs with the belt, geared down.
    if (chain) chain.style.strokeDashoffset = (-(belt * 0.08) % 28.0).toFixed(2);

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
      // A cartridge leaves its pocket as the ram takes it (beat 5) and is back as the next week starts.
      const gone = t >= owner.at.press + 5 * BEAT && t < RESET_AT + 10 * BEAT;
      const back = t >= RESET_AT + 10 * BEAT ? ease((t - RESET_AT - 10 * BEAT) / (5 * BEAT)) : 1;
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

    // The readout: what the lit station knows about its tray.
    return lit ? READOUT[lit](trayAtStation(lit, t).task) : "";
  };


  return {
    draw,
    dispose: () => {
      for (const tray of trays) tray.el.remove();
    },
  };
}
