/**
 * Adam's reach, the one number the hero v3 runs on (docs/HERO-STORYBOARD.md, v3 and v3.1).
 *
 * The visitor closes the gap: the page's scroll through the hero (a passive listener), a drag on Adam's
 * hand, or the bridge (the button in the gap, a tap on touch). Each sets a target; reach is the larger of
 * the scroll's and the drag's, or 1 once bridged. What is drawn follows that target on the page spring
 * (170/26), so a released drag springs back and a wheel notch doesn't jump. The hands canvas reads it as
 * a uniform; the hero reads it to latch contact, which happens here, in one place, whatever drove it.
 */
export const REACH = {
  travel: 0.0875, // of the band's width: Adam starts this far back (about 126 px at 1440, 140 → 14 px gap)
  travelPhone: 0.144, // under 640 px (about 56 px at 390, 70 → 14)
  lift: { from: 0.7, pivotDeg: 1.6, forwardPx: 5 }, // his index lifts over the last 30 % (the v2 reach)
  ease: 0.85, // the last 15 % of the travel slows
  k: 170, // the page spring
  c: 26,
  contactAt: 0.985, // what is drawn has closed the gap
  rearmBelow: 0.6, // the repeat spark re-arms only once reach falls under this (p 0.45)
};

type Target = { scroll: number; drag: number; bridged: boolean };
const target: Target = { scroll: 0, drag: 0, bridged: false };
const shown = { r: 0, v: 0 };
let enabled = false; // false until the hands are drawn: a half-drawn arm never moves
let frame = 0;
let last = 0;
const subscribers = new Set<(r: number) => void>();

const goal = () => (!enabled ? 0 : target.bridged ? 1 : Math.max(target.scroll, target.drag));

function step(now: number) {
  frame = 0;
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now;
  const g = goal();
  for (let i = 0; i < 4; i++) {
    shown.v += ((g - shown.r) * REACH.k - shown.v * REACH.c) * (dt / 4);
    shown.r += shown.v * (dt / 4);
  }
  if (Math.abs(g - shown.r) < 0.0005 && Math.abs(shown.v) < 0.001) {
    shown.r = g;
    shown.v = 0;
    last = 0;
  } else frame = requestAnimationFrame(step);
  shown.r = Math.min(1, Math.max(0, shown.r));
  subscribers.forEach((f) => f(shown.r));
}

function kick() {
  if (!frame) frame = requestAnimationFrame(step);
}

/** The reach as drawn now, 0 → 1 */
export const reachNow = () => shown.r;
/** Where it is going */
export const reachGoal = goal;

export function setScrollReach(r: number) {
  target.scroll = Math.min(1, Math.max(0, r));
  kick();
}
export function setDragReach(r: number) {
  target.drag = Math.min(1, Math.max(0, r));
  kick();
}
/** The drag or the button closed the gap: it stays closed, whatever the scroll does */
export function bridge() {
  target.bridged = true;
  kick();
}
export const isBridged = () => target.bridged;
/** The hands are drawn: reach may move (and catches up with any early scroll) */
export function enableReach(on: boolean) {
  enabled = on;
  kick();
}
/** Straight to a value (reduced motion, the end state) */
export function jumpReach(r: number) {
  shown.r = r;
  shown.v = 0;
  subscribers.forEach((f) => f(shown.r));
}
export function resetReach() {
  target.scroll = 0;
  target.drag = 0;
  target.bridged = false;
  jumpReach(0);
}

export function onReach(f: (r: number) => void) {
  subscribers.add(f);
  return () => void subscribers.delete(f);
}

/** The travel left of the contact pose, px, for a band this wide */
export const travelPx = (bandWidth: number) => bandWidth * (bandWidth < 640 ? REACH.travelPhone : REACH.travel);

/**
 * Adam's pose at a reach: how far he is shifted (px, negative = back from the gap) and the lift of his
 * index about the wrist, as a matrix about his wrist (his box's transform origin).
 */
export function adamPose(r: number, bandWidth: number) {
  const t = Math.min(1, r / REACH.ease);
  const eased = r <= REACH.ease ? r : REACH.ease + (1 - REACH.ease) * (1 - Math.pow(1 - (r - REACH.ease) / (1 - REACH.ease), 2));
  const shift = -(1 - Math.min(1, eased)) * travelPx(bandWidth);
  const s = Math.min(1, Math.max(0, (r - REACH.lift.from) / (1 - REACH.lift.from)));
  const lift = s * s * (3 - 2 * s);
  void t;
  return new DOMMatrix().translate(shift + REACH.lift.forwardPx * lift, 0).rotate(-REACH.lift.pivotDeg * lift);
}
