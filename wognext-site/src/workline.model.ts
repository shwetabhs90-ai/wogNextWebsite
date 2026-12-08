// The work line's truth model (DIRECTION.md v3, How it works and FIG. 5). The single source for every
// number the figure shows, the step panel's tables and the readout, and for the timeline every moving
// part of the machine follows. Pure: no DOM, no drawing. The build (figure/workline/build.mjs) and the
// page both read it.

export type Setup = "Quick win" | "IT build";
export type Task = {
  /** The task as the table names it. */
  name: string;
  /** The short name the readout uses. */
  short: string;
  now: number;
  after: number;
  tool: string;
  setup: Setup;
  /** What the tray carries, so every task reads as a stack of paper that can shrink. */
  object: "envelopes" | "invoices" | "sheets" | "notepad" | "drafts" | "policies";
};

/** One 25-person finance and operations team, ranked by hours saved (rank 1 first). */
export const TASKS: Task[] = [
  { name: "Vendor and customer email replies", short: "Email replies", now: 30, after: 18, tool: "Copilot in Outlook", setup: "Quick win", object: "envelopes" },
  { name: "Invoice entry into the ERP", short: "Invoice entry", now: 24, after: 13, tool: "Power Automate with AI Builder", setup: "IT build", object: "invoices" },
  { name: "Weekly MIS report", short: "MIS report", now: 20, after: 11, tool: "Copilot in Excel", setup: "Quick win", object: "sheets" },
  { name: "Meeting notes and action items", short: "Meeting notes", now: 18, after: 10, tool: "Copilot in Teams", setup: "Quick win", object: "notepad" },
  { name: "Summaries and drafts for leadership", short: "Leadership drafts", now: 14, after: 8, tool: "ChatGPT", setup: "Quick win", object: "drafts" },
  { name: "Policy and contract lookups", short: "Policy lookups", now: 10, after: 6, tool: "Microsoft 365 Copilot Chat", setup: "Quick win", object: "policies" },
];

export const TEAM_SIZE = 25;

export const saved = (t: Task) => t.now - t.after;

export const TOTAL_NOW = TASKS.reduce((sum, t) => sum + t.now, 0); // 116
export const TOTAL_AFTER = TASKS.reduce((sum, t) => sum + t.after, 0); // 66
export const TOTAL_SAVED = TOTAL_NOW - TOTAL_AFTER; // 50, 2 h per person per week

/** Rank 1 is the biggest saving. TASKS is already in that order; this proves it. */
export const RANKED: Task[] = [...TASKS].sort((a, b) => saved(b) - saved(a));
export const rankOf = (t: Task) => RANKED.indexOf(t) + 1;

/**
 * The order the team's week runs in, which is how the trays come off the in-feed: the MIS report on
 * Monday, then the meetings, the inbox, invoices, the leadership pack and the lookups. It is not the
 * ranked order, so the rack at station 2 visibly re-orders the line.
 */
export const ARRIVAL: Task[] = [TASKS[2], TASKS[3], TASKS[0], TASKS[1], TASKS[4], TASKS[5]];

/** The six cartridges in the magazine, one per tool, in the order they sit in it. */
export const TOOLS: string[] = TASKS.map((t) => t.tool);

/** The readout says only what the lit station knows. */
export const READOUT = {
  discover: (t: Task) => `${t.short}  ${t.now} h a week`,
  prioritise: (t: Task) => `Rank ${rankOf(t)}  saves ${saved(t)} h`,
  build: (t: Task) => `${t.tool}  ${t.now} h → ${t.after} h`,
  sustain: (t: Task) => `+${saved(t)} h saved a week`,
} as const;

export type Station = keyof typeof READOUT;
export const STATIONS: Station[] = ["discover", "prioritise", "build", "sustain"];

// ---------------------------------------------------------------------------------------------
// The line. World units along the belt (u, left to right on screen), across it (v, + toward the
// viewer) and up (z). The drawing's camera, sizes of parts and tones live in the geometry module;
// every position a moving part passes through lives here.

/** Paper stacks are drawn this many units tall per hour a week, so 10 h and 30 h read apart. */
export const UNITS_PER_HOUR = 1.6;
export const stackHeight = (hours: number) => hours * UNITS_PER_HOUR;

export const LINE = {
  beltTop: 24, // the belt's top face, which the trays and the rank lanes stand on
  beltV: 4, // the belt's centre line across
  laneV: -62, // a tray's centre once it is pushed into its rank lane
  outV: 64, // a tray's centre on the output stack, in front of the belt
  speed: 104, // belt speed, units a second
  ramp: 0.22, // seconds a tray takes to come up to belt speed or stop
  spawn: 116, // where a tray waits inside the in-feed hood
  scan: 214, // station 1, under the arch
  lane0: 330, // the centre of the lane for rank 6; rank 1 is the far right lane
  laneStep: 56,
  press: 724, // station 3, under the ram
  eye: 812, // station 4, the light gate that counts each tray
  out: 936, // the end of the belt, where the output lift picks each tray up
} as const;

/** The u of the lane for rank 1 to 6: rank 1 sits nearest the press, so it leaves first. */
export const laneU = (rank: number) => LINE.lane0 + (6 - rank) * LINE.laneStep;

/** How long each station's action takes, in seconds. */
export const DWELL = {
  scan: 1.4, // the bar sweeps (0 to 0.9), the gauge reads, the tag drops (0.9 to 1.3)
  push: 0.8, // a pusher strokes a tray into or out of its lane
  press: 1.8, // the shuttle brings the cartridge (0 to 0.6), the ram seats it (0.6 to 1.1), back up (1.1 to 1.6)
  lift: 2.0, // the output lift picks the tray up, carries it onto the stack and lets go
  reset: 2.2, // the stack is taken away and the counter is reset
} as const;

/** The gap between trays coming off the in-feed, and between releases from the rack. */
export const SPACING = { arrive: 2.3, release: 2.2 } as const;

// ---------------------------------------------------------------------------------------------
// The timeline. Every moving part is a pure function of the loop time t, so a still pose for reduced
// motion, a scrub to the next action of a station, and the per-station framings all come from it.

export type Move = { t0: number; t1: number; from: number; to: number };
export type TrayPlan = {
  task: Task;
  arrival: number; // 0..5, its place in the week
  rank: number; // 1..6
  u: Move[]; // along the belt
  v: Move[]; // across: into its lane and back, and over to the output stack
  z: Move[]; // up: the output lift
  /** When each station acts on this tray. */
  at: { scan: number; tag: number; pushIn: number; pushOut: number; press: number; seat: number; eye: number; lift: number };
  /** Where it rests on the output stack: the height its runners sit at. */
  stackZ: number;
};

/** Time to travel `d` units with a ramp up and a ramp down at belt speed. */
function travel(d: number) {
  const { speed, ramp } = LINE;
  return Math.abs(d) / speed + ramp;
}

const TRAY_H = 5; // the tray's own height, floor to rim (the geometry draws it to this)
const RUNNER_H = 3; // the two runners under a tray, which the lift's tines slip between

function plan(): { trays: TrayPlan[]; length: number } {
  const trays: TrayPlan[] = [];
  let lastIn = 0;
  ARRIVAL.forEach((task, arrival) => {
    const rank = rankOf(task);
    const t = arrival * SPACING.arrive;
    const u: Move[] = [];
    const v: Move[] = [];
    const scanAt = t + travel(LINE.scan - LINE.spawn);
    u.push({ t0: t, t1: scanAt, from: LINE.spawn, to: LINE.scan });
    const leave = scanAt + DWELL.scan;
    const lane = laneU(rank);
    const atLane = leave + travel(lane - LINE.scan);
    u.push({ t0: leave, t1: atLane, from: LINE.scan, to: lane });
    v.push({ t0: atLane + 0.1, t1: atLane + 0.1 + DWELL.push, from: LINE.beltV, to: LINE.laneV });
    lastIn = Math.max(lastIn, atLane + 0.1 + DWELL.push);
    trays.push({
      task,
      arrival,
      rank,
      u,
      v,
      z: [],
      at: { scan: scanAt, tag: scanAt + 0.9, pushIn: atLane + 0.1, pushOut: 0, press: 0, seat: 0, eye: 0, lift: 0 },
      stackZ: 0,
    });
  });

  // Release, rank 1 first, once every tray is in its lane.
  const releaseStart = lastIn + 0.8;
  const byRank = [...trays].sort((a, b) => a.rank - b.rank);
  let stackTop = LINE.beltTop; // the output stack's base plate sits level with the belt
  let end = 0;
  byRank.forEach((tray, index) => {
    const out = releaseStart + index * SPACING.release;
    tray.at.pushOut = out;
    tray.v.push({ t0: out, t1: out + DWELL.push, from: LINE.laneV, to: LINE.beltV });
    const lane = laneU(tray.rank);
    const go = out + DWELL.push + 0.1;
    const atPress = go + travel(LINE.press - lane);
    tray.u.push({ t0: go, t1: atPress, from: lane, to: LINE.press });
    tray.at.press = atPress;
    tray.at.seat = atPress + 1.0;
    const leave = atPress + DWELL.press;
    const atOut = leave + travel(LINE.out - LINE.press);
    tray.u.push({ t0: leave, t1: atOut, from: LINE.press, to: LINE.out });
    tray.at.eye = leave + travel(LINE.eye - LINE.press) - LINE.ramp / 2;
    tray.at.lift = atOut + 0.1;
    // The lift: up clear of the stack, across onto it, down, and the tines withdraw.
    const lift = tray.at.lift;
    const rise = stackTop + RUNNER_H + 2; // just clear of the stack's top
    tray.stackZ = stackTop;
    tray.z.push({ t0: lift + 0.2, t1: lift + 0.9, from: LINE.beltTop, to: Math.max(rise, LINE.beltTop + 2) });
    tray.v.push({ t0: lift + 0.9, t1: lift + 1.6, from: LINE.beltV, to: LINE.outV });
    tray.z.push({ t0: lift + 1.6, t1: lift + 1.9, from: Math.max(rise, LINE.beltTop + 2), to: stackTop });
    stackTop += TRAY_H + RUNNER_H + stackHeight(tray.task.after);
    end = lift + DWELL.lift;
  });
  return { trays, length: end + 1.6 + DWELL.reset };
}

const PLAN = plan();
export const TRAYS: TrayPlan[] = PLAN.trays;
/** One full loop of the machine, in seconds. */
export const LOOP = PLAN.length;
/** When the reset starts: the stack fades away and the counter's drums roll back to zero. */
export const RESET_AT = LOOP - DWELL.reset;
export const TRAY = { height: TRAY_H, runner: RUNNER_H } as const;

/** A trapezoid profile: ramp up, run at belt speed, ramp down. For moves off the belt, a smooth ease. */
function along(m: Move, t: number) {
  if (t <= m.t0) return m.from;
  if (t >= m.t1) return m.to;
  const d = m.t1 - m.t0;
  const s = (t - m.t0) / d;
  const r = Math.min(0.45, LINE.ramp / d); // the share of the move spent ramping at each end
  // Distance under a trapezoid speed profile (ramp, plateau of height 1, ramp), normalised to 1.
  const area = 1 - r;
  const x = s < r ? (s * s) / (2 * r) : s > 1 - r ? area - ((1 - s) * (1 - s)) / (2 * r) : r / 2 + (s - r);
  return m.from + (m.to - m.from) * (x / area);
}

/** A smooth ease for things that aren't carried by the belt. */
export const ease = (s: number) => (s <= 0 ? 0 : s >= 1 ? 1 : s * s * (3 - 2 * s));

function follow(moves: Move[], t: number, rest: number, smooth = false) {
  let value = rest;
  for (const m of moves) {
    if (t < m.t0) break;
    value = smooth ? m.from + (m.to - m.from) * ease((t - m.t0) / (m.t1 - m.t0)) : along(m, t);
  }
  return value;
}

export type TrayPose = { u: number; v: number; z: number; tag: number; seated: number; height: number; gone: number };

/**
 * Where a tray is at loop time t, and what has been done to it. `tag` and `seated` run 0..1 as the tag
 * plate drops and the cartridge seats; `height` is its paper stack's height; `gone` fades it out at the
 * reset and back in when the next week starts.
 */
export function trayAt(tray: TrayPlan, t: number): TrayPose {
  const u = follow(tray.u, t, LINE.spawn);
  const v = follow(tray.v, t, LINE.beltV, true);
  const z = follow(tray.z, t, LINE.beltTop, true);
  const tag = ease((t - tray.at.tag) / 0.4);
  const seated = ease((t - (tray.at.seat - 0.3)) / 0.3);
  const height = stackHeight(tray.task.now) + (stackHeight(tray.task.after) - stackHeight(tray.task.now)) * seated;
  // Out with the stack at the reset, and in again (inside the hood) as the next week starts.
  // Hidden in the in-feed until its turn, and out with the stack at the reset.
  const out = ease((t - RESET_AT) / 0.9);
  const waiting = t < tray.u[0].t0 ? 1 : 0;
  return { u, v, z, tag, seated, height, gone: Math.max(out, waiting) };
}

/** Station actions at time t, for the parts that move on their own. Each runs 0..1 while it acts. */
export function stationsAt(t: number) {
  const scanning = TRAYS.find((tr) => t >= tr.at.scan && t < tr.at.scan + DWELL.scan);
  const scanShare = scanning ? (t - scanning.at.scan) / 0.9 : 0;
  const pressing = TRAYS.find((tr) => t >= tr.at.press && t < tr.at.press + DWELL.press);
  const pressShare = pressing ? (t - pressing.at.press) / DWELL.press : 0;
  // The counter: hours saved so far this week, adding each tray's saving as it passes the light gate.
  let counted = 0;
  let adopted = 0;
  for (const tr of TRAYS) {
    if (t >= tr.at.eye) {
      counted += saved(tr.task) * ease((t - tr.at.eye) / 0.6);
      adopted += ease((t - tr.at.eye) / 0.6);
    }
  }
  const reset = ease((t - RESET_AT - 0.3) / 1.2);
  return {
    scanning,
    scanShare: Math.min(1, scanShare),
    pressing,
    pressShare,
    counted: counted * (1 - reset),
    adoption: (adopted / TRAYS.length) * (1 - reset),
    reset,
  };
}

/** The tray each station last acted on (or is acting on) at time t, for the readout. */
export function trayAtStation(station: Station, t: number): TrayPlan {
  const key = { discover: "scan", prioritise: "pushIn", build: "press", sustain: "eye" }[station] as keyof TrayPlan["at"];
  const done = TRAYS.filter((tr) => tr.at[key] <= t).sort((a, b) => b.at[key] - a.at[key]);
  if (station === "prioritise") {
    const out = TRAYS.filter((tr) => tr.at.pushOut <= t).sort((a, b) => b.at.pushOut - a.at.pushOut);
    if (out.length) return out[0];
  }
  return done[0] ?? [...TRAYS].sort((a, b) => a.at[key] - b.at[key])[0];
}

/** The next time a station acts after t (wrapping the loop), so picking a step can play it. */
export function nextAction(station: Station, t: number): number {
  const key = { discover: "scan", prioritise: "pushIn", build: "press", sustain: "eye" }[station] as keyof TrayPlan["at"];
  const lead = { discover: 0.4, prioritise: 0.3, build: 0.4, sustain: 0.6 }[station];
  const times = TRAYS.map((tr) => tr.at[key] - lead).sort((a, b) => a - b);
  return times.find((x) => x > t + 0.2) ?? times[0] + LOOP;
}
