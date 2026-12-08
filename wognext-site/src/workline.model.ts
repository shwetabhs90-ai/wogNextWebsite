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

/**
 * The page's one tempo (DIRECTION.md, Motion): every time in the machine's timeline is a whole number of
 * these beats, in seconds. It is --beat in tokens.css; the model is pure, so it carries the number.
 */
export const BEAT = 0.125;
const beats = (n: number) => n * BEAT;

/** Paper stacks are drawn this many units tall per hour a week, so 10 h and 30 h read apart. */
export const UNITS_PER_HOUR = 1.6;
export const stackHeight = (hours: number) => hours * UNITS_PER_HOUR;

export const LINE = {
  beltTop: 24, // the belt's top face, which the trays and the rank lanes stand on
  beltV: 4, // the belt's centre line across
  laneV: -62, // a tray's centre once it is pushed into its rank lane
  outV: [64, -64] as const, // the output rack's two bays: in front of the belt and behind it
  speed: 104, // belt speed, units a second
  ramp: beats(2), // seconds a tray takes to come up to belt speed or stop
  spawn: 100, // where a tray waits inside the in-feed hood
  scan: 188, // station 1, under the arch
  lane0: 258, // the centre of the lane for rank 6; rank 1 is the far right lane
  laneStep: 56,
  press: 600, // station 3, under the ram
  eye: 680, // station 4, the light gate that counts each tray
  out: 760, // the end of the belt, where the output gantry picks each tray up
} as const;

/** The u of the lane for rank 1 to 6: rank 1 sits nearest the press, so it leaves first. */
export const laneU = (rank: number) => LINE.lane0 + (6 - rank) * LINE.laneStep;

/** How long each station's action takes, in seconds. */
export const DWELL = {
  scan: beats(11), // the bar sweeps (7 beats), the gauge reads, the tag drops (from beat 7, over 3)
  push: beats(6), // a pusher strokes a tray into or out of its lane
  press: beats(14), // the shuttle brings the cartridge (4 beats), the ram seats it (beats 5 to 8), back up (to 13)
  lift: beats(19), // the output gantry picks the tray up, carries it onto its bay's stack and lets go
  reset: beats(18), // the counter is reset as the next week starts
} as const;

/** The gap between trays coming off the in-feed, and between releases from the rack. */
export const SPACING = { arrive: beats(19), release: beats(18) } as const;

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
  /** Where it rests in the output rack: which bay (0 front, 1 back) and the height its runners sit at. */
  bay: number;
  stackZ: number;
};

/** Time to travel `d` units with a ramp up and a ramp down at belt speed. */
function travel(d: number) {
  const { speed, ramp } = LINE;
  return Math.abs(d) / speed + ramp;
}

const TRAY_H = 5; // the tray's own height, floor to rim (the geometry draws it to this)
/** The output rack's bay floors stand level with the belt top. */
const OUT_BASE = 24;
/** The gantry's moves over one tray, in seconds from its arrival: down, grip, up, across, down, let go, back. */
export const LIFT = { reach: beats(3), grip: beats(4), up: beats(7), across: beats(11), down: beats(14), open: beats(15), home: beats(19) } as const;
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
    v.push({ t0: atLane + BEAT, t1: atLane + BEAT + DWELL.push, from: LINE.beltV, to: LINE.laneV });
    lastIn = Math.max(lastIn, atLane + BEAT + DWELL.push);
    trays.push({
      task,
      arrival,
      rank,
      u,
      v,
      z: [],
      at: { scan: scanAt, tag: scanAt + beats(7), pushIn: atLane + BEAT, pushOut: 0, press: 0, seat: 0, eye: 0, lift: 0 },
      bay: 0,
      stackZ: 0,
    });
  });

  // Release, rank 1 first, once every tray is in its lane.
  const releaseStart = lastIn + beats(6);
  const byRank = [...trays].sort((a, b) => a.rank - b.rank);
  const stackTop = [OUT_BASE, OUT_BASE]; // each bay's floor, then the top of its stack
  let end = 0;
  byRank.forEach((tray, index) => {
    const out = releaseStart + index * SPACING.release;
    tray.at.pushOut = out;
    tray.v.push({ t0: out, t1: out + DWELL.push, from: LINE.laneV, to: LINE.beltV });
    const lane = laneU(tray.rank);
    const go = out + DWELL.push + BEAT;
    const atPress = go + travel(LINE.press - lane);
    tray.u.push({ t0: go, t1: atPress, from: lane, to: LINE.press });
    tray.at.press = atPress;
    tray.at.seat = atPress + beats(8);
    const leave = atPress + DWELL.press;
    const atOut = leave + travel(LINE.out - LINE.press);
    tray.u.push({ t0: leave, t1: atOut, from: LINE.press, to: LINE.out });
    tray.at.eye = leave + travel(LINE.eye - LINE.press) - LINE.ramp / 2;
    tray.at.lift = atOut + BEAT;
    // The gantry: grip, up clear of the bay's stack, across, down onto it, let go. Ranks alternate
    // between the front bay and the back bay, so each holds three.
    const lift = tray.at.lift;
    const bay = index % 2;
    const clear = Math.max(stackTop[bay], LINE.beltTop) + 4;
    tray.bay = bay;
    tray.stackZ = stackTop[bay];
    tray.z.push({ t0: lift + LIFT.grip, t1: lift + LIFT.up, from: LINE.beltTop, to: clear });
    tray.v.push({ t0: lift + LIFT.up, t1: lift + LIFT.across, from: LINE.beltV, to: LINE.outV[bay] });
    tray.z.push({ t0: lift + LIFT.across, t1: lift + LIFT.down, from: clear, to: stackTop[bay] });
    stackTop[bay] += TRAY_H + RUNNER_H + stackHeight(tray.task.after);
    end = lift + DWELL.lift;
  });
  return { trays, length: end + beats(13) + DWELL.reset };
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
  const tag = ease((t - tray.at.tag) / beats(3));
  const seated = ease((t - (tray.at.seat - beats(2))) / beats(2));
  const height = stackHeight(tray.task.now) + (stackHeight(tray.task.after) - stackHeight(tray.task.now)) * seated;
  // Out with the stack at the reset, and in again (inside the hood) as the next week starts.
  // Hidden in the in-feed until its turn. Once stacked it stays in the rack through the reset, and
  // at the loop's wrap last week's copy (lastWeekAt) takes its place there.
  const waiting = t < tray.u[0].t0 ? 1 : 0;
  return { u, v, z, tag, seated, height, gone: waiting };
}

/** Station actions at time t, for the parts that move on their own. Each runs 0..1 while it acts. */
export function stationsAt(t: number) {
  const scanning = TRAYS.find((tr) => t >= tr.at.scan && t < tr.at.scan + DWELL.scan);
  const scanShare = scanning ? (t - scanning.at.scan) / beats(7) : 0;
  const pressing = TRAYS.find((tr) => t >= tr.at.press && t < tr.at.press + DWELL.press);
  const pressShare = pressing ? (t - pressing.at.press) / DWELL.press : 0;
  // The counter: hours saved so far this week, adding each tray's saving as it passes the light gate.
  let counted = 0;
  let adopted = 0;
  for (const tr of TRAYS) {
    if (t >= tr.at.eye) {
      counted += saved(tr.task) * ease((t - tr.at.eye) / beats(5));
      adopted += ease((t - tr.at.eye) / beats(5));
    }
  }
  const reset = ease((t - RESET_AT - beats(2)) / beats(10));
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
  const lead = { discover: beats(3), prioritise: beats(2), build: beats(3), sustain: beats(5) }[station];
  const times = TRAYS.map((tr) => tr.at[key] - lead).sort((a, b) => a - b);
  return times.find((x) => x > t + beats(2)) ?? times[0] + LOOP;
}

/**
 * The next time a given task's tray acts at a station after t (wrapping the loop): a table row asks the
 * line to bring its tray in. Lands just after the action starts, so that tray is the station's.
 */
export function nextActionFor(station: Station, task: string, t: number): number {
  const key = { discover: "scan", prioritise: "pushIn", build: "press", sustain: "eye" }[station] as keyof TrayPlan["at"];
  const tray = TRAYS.find((tr) => tr.task.name === task);
  if (!tray) return nextAction(station, t);
  const times = [tray.at[key]];
  if (station === "prioritise") times.push(tray.at.pushOut);
  const at = times.map((x) => x + BEAT).sort((a, b) => a - b);
  return at.find((x) => x > t + BEAT) ?? at[0] + LOOP;
}

/**
 * The rank lanes' pushers, as the y of each plate's working face (index = rank − 1). A front plate
 * rests in front of the belt, comes up to its tray, rides with it into the lane and goes back; a back
 * plate does the same from behind the lane to put the tray back on the belt.
 */
export const PUSHER = { front: 41, back: -93, approach: beats(2), home: beats(4), half: 20 } as const;

export function pushersAt(t: number) {
  const front: number[] = [];
  const back: number[] = [];
  let active: { rank: number; side: "front" | "back"; at: number } | null = null;
  for (let rank = 1; rank <= 6; rank++) {
    const tray = TRAYS.find((tr) => tr.rank === rank)!;
    const inMove = tray.v[0];
    const outMove = tray.v[1];
    const stroke = (m: Move, rest: number, face: (v: number) => number) => {
      const start = face(m.from);
      const end = face(m.to);
      if (t < m.t0 - PUSHER.approach) return rest;
      if (t < m.t0) return rest + (start - rest) * ease((t - (m.t0 - PUSHER.approach)) / PUSHER.approach);
      if (t < m.t1) return face(m.from + (m.to - m.from) * ease((t - m.t0) / (m.t1 - m.t0)));
      if (t < m.t1 + PUSHER.home) return end + (rest - end) * ease((t - m.t1) / PUSHER.home);
      return rest;
    };
    front.push(stroke(inMove, PUSHER.front, (v) => v + PUSHER.half));
    back.push(stroke(outMove, PUSHER.back, (v) => v - PUSHER.half));
    for (const [side, m] of [["front", inMove], ["back", outMove]] as const) {
      if (t >= m.t0 - PUSHER.approach && (!active || m.t0 > active.at)) active = { rank, side, at: m.t0 };
    }
  }
  return { front, back, active };
}

/** The output gantry: where its gripper is (y across, z of the jaws' bottom) and how far its jaws are open. */
export function gantryAt(t: number) {
  const home = { y: LINE.beltV, z: LINE.beltTop + 44, open: 1, carrying: null as TrayPlan | null };
  const tray = [...TRAYS].filter((tr) => t >= tr.at.lift).sort((a, b) => b.at.lift - a.at.lift)[0];
  if (!tray) return home;
  const s = t - tray.at.lift;
  if (s > LIFT.home + beats(5)) return home;
  const p = trayAt(tray, t);
  const jaw = LINE.beltTop + 3 + TRAY.height / 2 - 6; // the jaws' feet sit at the pallet's middle when they grip
  const hold = p.z - LINE.beltTop + jaw;
  if (s < LIFT.reach) return { ...home, z: home.z + (jaw - home.z) * ease(s / LIFT.reach) };
  if (s < LIFT.grip) return { y: LINE.beltV, z: jaw, open: 1 - ease((s - LIFT.reach) / (LIFT.grip - LIFT.reach)), carrying: null };
  if (s < LIFT.down) return { y: p.v, z: hold, open: 0, carrying: tray };
  if (s < LIFT.open) return { y: p.v, z: hold, open: ease((s - LIFT.down) / (LIFT.open - LIFT.down)), carrying: null };
  const back = ease((s - LIFT.open) / (LIFT.home + beats(5) - LIFT.open));
  return { y: p.v + (home.y - p.v) * back, z: hold + (home.z - hold) * back, open: 1, carrying: null };
}

/** The Services close-ups idle: their belt creeps at this share of its running speed, and the scan
 * gauge's needle settles about its reading by this many degrees over this many seconds. */
export const IDLE = { belt: 0.12, needle: 1.2, period: beats(38) } as const;

/** Last week's fitted trays stand in the output rack until just before this week's first one is placed. */
// It clears as this week's first tray is lifted, before the gantry carries it over the bay.
export const CLEAR_AT = Math.min(...TRAYS.map((tr) => tr.at.lift)) + LIFT.up - BEAT;

/** Where last week's copy of a tray is at loop time t: in its bay, fitted, clearing just before CLEAR_AT. */
export function lastWeekAt(tray: TrayPlan, t: number): TrayPose {
  const gone = t >= CLEAR_AT ? 1 : ease((t - (CLEAR_AT - beats(6))) / beats(6));
  return { u: LINE.out, v: LINE.outV[tray.bay], z: tray.stackZ, tag: 1, seated: 1, height: stackHeight(tray.task.after), gone };
}
