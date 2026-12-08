// FIG. 5, the work line: where every moving part is at a moment of the loop, from the model's
// timeline. The page (WorkLine.tsx) applies it every frame; the build poses the Services close-ups
// with it, so both show the same machine.
import { CART } from "./workline-geometry.ts";
import { DWELL, LINE, TOOLS, TRAYS, ease, type TrayPlan } from "../workline.model.ts";

/** The press: where the ram's chuck rests and where its magazine sits (the build draws it to these). */
export const PRESS_AT = { x: LINE.press + 17, y: LINE.beltV - 9, magZ: 86, pitch: 11, chuckRest: 107 } as const;

/** The scan bar's sweep along x, relative to the arch: over the paper, short of the tag magazine. */
export const SWEEP = { from: -24, to: 2 } as const;

export const toolIndex = (tray: TrayPlan) => TOOLS.indexOf(tray.task.tool);
export const byPress = [...TRAYS].sort((a, b) => a.at.press - b.at.press);

/** The shuttle's offset along x that puts a tool's pocket under the ram. */
export const pocketOffset = (index: number) => -(index - (TOOLS.length - 1) / 2) * PRESS_AT.pitch;

/** Where each moving part of the machine is at loop time t. */
export function scene(t: number) {
  // The scan carriage sweeps over the tray under the arch and back to its stop.
  // It sweeps over the paper stack only (on the tray's left), clear of the tag magazine on its right.
  let sweep: number = SWEEP.from;
  let reading = 0;
  for (const tray of TRAYS) {
    const s = t - tray.at.scan;
    if (s < 0 || s > DWELL.scan + 0.6) continue;
    const span = SWEEP.to - SWEEP.from;
    sweep = s < 0.9 ? SWEEP.from + span * ease(s / 0.9) : SWEEP.from + span * (1 - ease((s - 0.9) / 0.6));
    const up = ease(s / 0.5);
    const down = s > DWELL.scan ? 1 - ease((s - DWELL.scan) / 0.5) : 1;
    reading = tray.task.now * up * down;
  }
  // The shuttle slides the next tool's cartridge over the ram as each tray arrives at the press.
  let shuttle = pocketOffset(toolIndex(byPress[0]));
  let ram = 0;
  let carrying: TrayPlan | null = null;
  for (let i = 0; i < byPress.length; i++) {
    const tray = byPress[i];
    const s = t - tray.at.press;
    if (s < 0) break;
    const from = pocketOffset(toolIndex(byPress[Math.max(0, i - 1)]));
    shuttle = from + (pocketOffset(toolIndex(tray)) - from) * ease(s / 0.5);
    if (s < DWELL.press) {
      if (s >= 0.6 && s < 1.0) {
        ram = -(PRESS_AT.chuckRest - CHUCK_SEAT) * ease((s - 0.6) / 0.4);
        carrying = tray;
      } else if (s >= 1.0 && s < 1.2) ram = -(PRESS_AT.chuckRest - CHUCK_SEAT);
      else if (s >= 1.2 && s < 1.6) ram = -(PRESS_AT.chuckRest - CHUCK_SEAT) * (1 - ease((s - 1.2) / 0.4));
    }
  }
  return { sweep, reading, shuttle, ram, carrying };
}

// The chuck's bottom when the cartridge under it is seated: the tray's socket top, less the 4 it sinks, plus the cartridge.
export const CHUCK_SEAT = LINE.beltTop + 3 + 5 + 4 - 4 + CART.h;
/** The gap between a cartridge's top in its pocket and the chuck at rest: it rides that far below the chuck. */
export const CARRY_GAP = PRESS_AT.chuckRest - (PRESS_AT.magZ + 2 + CART.h);

