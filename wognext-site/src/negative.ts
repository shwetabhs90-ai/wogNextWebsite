import { BEAT, reducedMotion } from "./motion";

/**
 * EE2, the X-ray negative (docs/EGGS.md; docs/notes/neon-eggs.md): typing "xray", or Shift+X, anywhere outside
 * a form field and with no other modifier, turns the sheet into a dark radiograph plate. Paper and ink swap
 * (tokens under html[data-negative], negative.css), the signal red stays, the hands canvas takes the swapped
 * colours ("wog:negative"), and the change wipes out from the hands as a circle over 4 beats. A small corner
 * label says how to leave: Escape, or the same key again, returns to paper.
 */
const WIPE_MS = 4 * BEAT;
const LABEL = "Negative · Esc for paper";

let on = false;
let label: HTMLElement | null = null;

/** Where the wipe starts: the gap between the hands, else the middle of the first screen */
function origin() {
  const gap = document.querySelector<HTMLElement>(".gap-bridge")?.getBoundingClientRect();
  return gap && gap.bottom > 0 && gap.top < innerHeight ? { x: gap.left + gap.width / 2, y: gap.top + gap.height / 2 } : { x: innerWidth / 2, y: innerHeight / 2 };
}

const twoFrames = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

function apply(next: boolean) {
  on = next;
  document.documentElement.toggleAttribute("data-negative", on);
  if (!label) {
    label = document.createElement("p");
    label.className = "negative-label label";
    label.setAttribute("role", "status");
    document.body.append(label);
  }
  label.textContent = on ? LABEL : "";
  label.toggleAttribute("data-on", on);
  window.dispatchEvent(new CustomEvent("wog:negative", { detail: on }));
}

// While the sheet switches, nothing transitions: the colours land at once, so the wipe's snapshot is the
// finished sheet, not one caught mid-transition.
const still = (on: boolean) => document.documentElement.toggleAttribute("data-switching", on);

function set(next: boolean) {
  if (next === on) return;
  const start = (document as Document & { startViewTransition?: (cb: () => Promise<void>) => { ready: Promise<void>; finished: Promise<void> } }).startViewTransition;
  still(true);
  if (!start || reducedMotion()) {
    apply(next);
    twoFrames().then(() => still(false));
    return;
  }
  const { x, y } = origin();
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  // the new sheet grows as a circle from the hands. The swap is synchronous: rendering (and so
  // requestAnimationFrame) is paused inside a view transition's update, and the hands canvas redraws at once
  // when told the colours changed, so the snapshot is exact
  const vt = start.call(document, async () => apply(next));
  vt.finished.then(() => still(false), () => still(false));
  vt.ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: WIPE_MS, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" },
    );
  });
}

/** Listens for the keys; call once at start */
export function startNegative() {
  let typed = "";
  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target as HTMLElement | null;
    if (t?.closest("input, textarea, select, [contenteditable='true'], [contenteditable='']")) return;
    if (e.key === "Escape") {
      if (on) set(false);
      return;
    }
    if (e.shiftKey && e.key.toLowerCase() === "x") {
      typed = "";
      set(!on);
      return;
    }
    if (e.key.length !== 1 || e.shiftKey) return;
    typed = (typed + e.key.toLowerCase()).slice(-4);
    if (typed === "xray") {
      typed = "";
      set(!on);
    }
  });
}
