# Hero storyboard: the meeting

Owner, 2026-12-08: "the hero section should feel like an event, like humanity meeting its next evolution, and it
should lead to some payoff as well. You need to choreograph it." Made with the interface-craft storyboard pattern.
This file is the spec; `src/sections/Hero.tsx` carries the same storyboard comment, TIMING and configs at its top.

## Concept packet

- **The visitor's outcome.** In about five seconds they understand that WogNext brings their people and AI together,
  that this is a turning point, and that it pays off in hours. Then they press "Get a plan for your team".
- **Verb, object, and before / during / after.** The human reaches; the machine answers; the meeting pays.
  - Before: two hands on one sheet, a gap between them, nothing happening. That's the team with tools they don't use.
  - During: the human finger lifts first, the red signal runs down the machine's finger, and a spark crosses the gap.
  - After: the promise in the headline marks itself, the hours saved count up under the gap, and the main button
    answers.
- **What holds in every frame.** The fingertips never touch (the fresco's gap is the point). Red appears only as the
  signal: the tendon, the spark, the payoff underline, the main button. Every word is readable and every button
  clickable from the first frame.
- **Who causes what.** Adam's finger starts it (human initiative). The machine's red signal answers. The spark is
  the meeting. The payoff happens where the eye already is: under the gap, then the headline, then the button.
- **Rejected neighbours.** No particles, glows filling the screen, lens flares, glitch effects, light beams or
  "energy" arcs; no camera zoom or pinned scroll sequence; no text scrambling. One ring, one line, one count.
- **Tests.** With the words hidden, the motion alone tells "human reaches, machine answers, contact". With the motion
  off (reduced motion), the still frame alone shows two hands nearly touching, a red point in the gap, "+50 hours a
  week" under it and an ink underline under "pay off". At 390 px the same order reads.

## v2: physical, not slides (owner, 2026-12-08)

The owner: "I don't like this PowerPoint transition you do in the hero section", pointing at https://libraries.dev/.
v1 animated text in through masks and fades and slid the hands in on a timer: a slide deck. What libraries.dev gets
right is that its motion is physical and caused. A distortion wave "leaves from where it was touched", an image is
generated out of a churning mosaic, pieces merge like goo. v2 keeps the story (the human reaches, the machine
answers, the meeting pays) and changes how things arrive:
- **The words don't animate.** The label, h1, lead, buttons and note are on the page from the first paint. No masks,
  fades or rises, and no button nudge.
- **Each hand arrives in its own craft.** Adam's hand is engraved: lines grow out of the paper along their own
  direction from shoulder to fingertip with an irregular, burin-like front (not a straight wipe), 8 beats. The
  machine's hand is generated: in the right half an ink-on-paper mosaic churns (cells in `--ink` tints on the paper,
  the image-generation pattern from libraries.dev's Image library, redrawn in our palette) and resolves into the
  X-ray's first frame, 10 beats, then hands over to the video on the same frame. The hands do not slide.
- **The meeting is a wave.** At the spark a distortion wave leaves the gap. The paper, the hands and the headline
  ripple as its front passes (displacement only, a few px, easing to nothing), and its leading edge carries a thin
  red tint that fades behind it. It carries the hero from "before" to "after": behind the front, "pay off" is
  underlined in ink and "+50 hours a week" with its caption is present under the gap. Nothing draws or counts.
  The wave reveals.
- Kept: Adam's finger lifting first, the red running down the machine's finger, the pointer light on the engraving,
  the loop's small spark, the skip and the reduced-motion final frame.

Use libraries.dev's MIT `distortion-waves` package if it can carry live WebGL and video content through the wave
without stutter. Otherwise build the wave as our own displacement pass with the same feel: it pulls toward the gap
first, then leaves it with momentum, and colours its edge. Don't buy Pro: anything paid waits for the owner.

## Storyboard v2

```
/* ─────────────────────────────────────────────────────────
 * HERO STORYBOARD v2: THE MEETING
 * One beat = 125ms. Words and buttons are static and clickable from 0.
 *
 *     0ms   paper, words in place; the hands band empty
 *     0ms   Adam ENGRAVES in: lines grow from the shoulder to the fingertip, burin front (8 beats)
 *   250ms   the machine GENERATES: ink mosaic churns in the right half and resolves into the X-ray (10 beats)
 *  1500ms   both hands present, gap open. Stillness (4 beats)
 *  2000ms   Adam's index lifts toward the gap (spring)
 *  2250ms   the machine answers: red runs down its finger (video, 1.5x)
 *  4500ms   CONTACT: the wave pulls toward the gap for 1 beat, then leaves it (6 beats to the hero's edges);
 *           paper, hands and headline ripple as the front passes; a red tint rides the front and fades
 *  4625ms+  behind the front, the after state: "pay off" underlined in ink, "+50 hours a week" with caption
 *  6250ms   film loop at 1x; the engraving's pointer light is live
 * ───────────────────────────────────────────────────────── */
```

## Storyboard v1 (superseded)


```
/* ─────────────────────────────────────────────────────────
 * HERO STORYBOARD: THE MEETING
 *
 * Read top to bottom. Each value is ms after first paint.
 * Words and buttons are readable and clickable from 0.
 *
 *   Tempo: one beat = 125ms. Every value below is a whole number of beats.
 *
 *     0ms   paper; two hairlines grow from both viewport edges toward the centre (the horizon)
 *   125ms   label fades in
 *   250ms   h1 line 1 rises out of its mask (4 beats); line 2 follows one beat later
 *   500ms   lead, buttons and note fade up 8px
 *   500ms   the hands arrive: Adam engraves in wrist → fingertip while sliding in 120px;
 *           the X-ray develops (ink 0 → 1) while sliding in 120px (8 beats); the horizon lines fade
 *  1500ms   hands at rest, gap open. Stillness for 4 beats (the held breath)
 *  2000ms   Adam's index lifts toward the gap (hand pivots 1.6° about the wrist, 5px forward)
 *  2250ms   the machine answers: the film plays from its red-leaving-board frame at 1.5× speed
 *  4500ms   the red reaches the tip. SPARK: one fine red ring expands from the gap (0 → 64px, 6 beats)
 *  4500ms   the engraving near Adam's fingertip warms for 5 beats (line density +10% at the tip)
 *  4625ms   PAYOFF 1: "pay off" underlines itself in red, left → right (4 beats)
 *  4750ms   PAYOFF 2: under the gap, "+50 hours a week" counts up 0 → 50 (8 beats), caption below it
 *  5750ms   PAYOFF 3: the main button answers once (arrow slides 4px out and back, fill deepens 6%)
 *  6250ms   the underline settles from red to ink (6 beats); the film's loop takes over at 1×
 *
 *  after:   each loop, when the red reaches the tip: a smaller spark ring (no recount)
 *           pointer moves the light on the engraving; scrolling away parts the hands 24px each
 * ───────────────────────────────────────────────────────── */
```

## TIMING

```ts
const BEAT = 125;        // ms; the page's one tempo (--beat)
const TIMING = {         // every value is beats x BEAT
  horizon:        0 * BEAT,   // hairlines grow from both edges toward the centre
  label:          1 * BEAT,   // label fades in
  headline:       2 * BEAT,   // h1 line 1 rises; line 2 one beat later
  call:           4 * BEAT,   // lead, buttons and note fade up
  handsArrive:    4 * BEAT,   // both hands slide in; engraving cut in; X-ray develops
  handsRest:     12 * BEAT,   // hands at rest, the gap open, stillness
  humanReaches:  16 * BEAT,   // Adam's index lifts toward the gap
  machineAnswers:18 * BEAT,   // film plays from the red-leaves-board frame at 1.5x
  spark:         36 * BEAT,   // red at the tip (synced to the video's own time); ring from the gap
  tipWarms:      36 * BEAT,   // engraving density rises near Adam's fingertip
  promiseMarks:  37 * BEAT,   // "pay off" underline draws in red
  hoursCount:    38 * BEAT,   // "+50 hours a week" counts up under the gap
  buttonAnswers: 46 * BEAT,   // main button's arrow and fill respond once
  settle:        50 * BEAT,   // underline red -> ink; film loop at 1x
};
```

## Element configs

```ts
/* Hairline horizon: two lines from the viewport edges toward the gap */
const HORIZON = {
  stroke:    1,          // px, --rule-strong
  growMs:    7 * BEAT,        // edge to near the centre
  stopShort: 0.06,       // stop 6% of the half-width before the gap
  fadeAtMs:  TIMING.handsArrive + 400,
  fadeMs:    500,
};

/* Headline */
const HEADLINE = {
  riseMs:      4 * BEAT, // each line out of its mask
  lineStagger: 1 * BEAT, // line 2 after line 1
  ease:        'var(--ease-out)',
};

/* Lead, buttons and note */
const CALL = { offsetY: 8, ms: 4 * BEAT, stagger: 1 * BEAT };

/* The two hands */
const HANDS = {
  slidePx:     120,      // each from its own side, same speed
  slideMs:     8 * BEAT,
  ease:        'var(--ease-out)',
  engraveFrom: 'wrist',  // engraving threshold sweeps wrist -> fingertip over slideMs
  developMs:   8 * BEAT,     // X-ray ink 0 -> 1 under multiply, video held on frame 0
};

/* Adam's reach (human initiative) */
const REACH = {
  pivotDeg:  1.6,        // about the wrist, toward the gap
  forwardPx: 5,
  spring:    { stiffness: 170, damping: 26 },   // the page spring tokens
};

/* The machine's answer */
const ANSWER = {
  startAt:   2.3,        // s into the film: the red leaves the board
  rate:      1.5,        // playbackRate during the intro; back to 1 at TIMING.settle
};

/* The spark at the gap */
const SPARK = {
  ringFrom:  0,          // px radius
  ringTo:    64,
  stroke:    1.5,        // px, --signal
  ms:        6 * BEAT,
  fadeFrom:  0.9,        // opacity at start
  loopRingTo: 40,        // the smaller ring on later loops
};

/* Payoff */
const PROMISE = { underlinePx: 2, drawMs: 4 * BEAT, settleToInkMs: 6 * BEAT };
const HOURS = {
  value: 50,             // from workline.model.ts: the example team's hours saved a week
  countMs: 8 * BEAT,
  text: '+{n} hours a week',
  caption: 'Example: a 25-person finance and operations team',
};
const BUTTON = { arrowPx: 4, ms: 3 * BEAT, fillDeepen: 0.06 };
```

## Rules

- **One timeline.** A single `stage` integer drives everything from TIMING, with one effect, cleanup and a `replay`
  trigger (`?replay` in the URL replays it in development).
- **The video is driven, not autoplayed.** It is held on frame 0 under multiply during the develop, then
  `currentTime = ANSWER.startAt; playbackRate = ANSWER.rate; play()` at `machineAnswers`, then `playbackRate = 1` at
  `settle`. The page times the spark from the video's own time (`requestVideoFrameCallback`): the ring fires when
  `currentTime` passes the film's red-at-tip time, so sound or a slow device can't desync it. Later loops fire the
  smaller ring the same way.
- **Nothing blocks.** The text and buttons are visible and clickable from 0. If the visitor scrolls, presses a key or
  clicks before 6.25 s, everything jumps to its final state over 200 ms and the loop runs at 1×.
- **Reduced motion.** The final frame only: the hands at rest, a static red point in the gap from the film's poster,
  "+50 hours a week" printed, the underline in ink, and no ring.
- **Layout.** The readout and caption sit centred under the gap, two lines: the readout in mono 13 px `--ink`, the
  caption in mono 11 px `--ink-3`. They replace the old caption position.
- **Performance.** Transforms, opacity and the shader only. The ring is one SVG circle. Nothing animates layout.
- **Proof.** A frame strip at 0, 500, 1500, 2000, 3250, 4500, 4750, 5750 and 6250 ms at 1440 and 390, plus the
  reduced-motion still. The art director judges the strip before the owner sees it.
