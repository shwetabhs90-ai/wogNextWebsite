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

## v3: the visitor makes the meeting (owner, 2026-12-09)

The owner: "make the hero interactable and some sort of scrollytelling". Until now the hero played by itself, and
the visitor only watched. The cursor lean (10 px) and the spark were there, but nobody found them. v3 hands the
decisive move to the visitor, which is also what the headline says: the tools are ready, and the people have to
reach. This replaces v2's "no pinned scroll sequence" rule.

**The idea in one line.** The machine is ready and waits at the gap. The human reach is yours: scroll, or drag
Adam's hand, and the meeting happens when you close the gap.

**Storyboard v3** (one beat = 125 ms; the pin is measured in the hero's own scroll progress p, 0 → 1)

```
 load, by itself (about 3.5 s, as v2.1 up to the answer):
     0ms   Adam engraves in; the machine generates out of its grain cloud
  2500ms   both hands present, Adam held back: the gap is wide (about 140 CSS px at 1440, 70 at 390)
  2750ms   the machine answers: red runs down its finger at 2x and STOPS just short of the tip
           (film held at its last frame before contact); the tip glows and breathes once a second: ready
  3250ms   the hint fades in under the gap: "Scroll to reach" (phones) / "Scroll, or drag his hand" (desktop)

 the reach, driven by the visitor (scroll p 0 -> 0.7, or a drag):
   p 0     gap wide; Adam's arm at rest
   p 0-0.7 Adam's whole arm travels toward the gap with p (transform only, eased so the last 15 % slows);
           his index lifts over the last 30 % (the v2 REACH spring, now driven by p); the hint fades out by p 0.15
   gap < 40 px   the spark starts to crackle between the tips, brighter as the gap shrinks
   p 0.7   CONTACT, once per page load on the forward crossing: the film plays on from the tip frame, the
           X-ray's negative flash, the warm band up Adam's arm, the wave, "pay off" underlined, "+50" rolls up

 the hold (p 0.7 -> 1): nothing new arrives; the met state rests while the visitor reads, then the pin releases

 back up (p falls under 0.7): the arm eases back and the gap reopens; the underline and "+50" stay (earned);
           crossing forward again plays the spark and a smaller flash, not the full wave
```

**Rules.**
- The pin is about 120 % of the viewport's height of scroll (100 % of reach, 20 % of hold). The words, the
  buttons and the header stay on screen through the whole pin. "Get a plan for your team" is clickable from the
  first frame, and nobody has to finish the story to act.
- Scroll is never hijacked: no snapping, no smooth-scroll library, no wheel interception. Progress is
  `position: sticky` plus the scroll offset, with a CSS scroll timeline where supported and the same curve in
  script.
- The drag works on fine pointers only. Adam's hand shows a grab cursor. Dragging right sets reach directly, and
  reach is the larger of the scroll's and the drag's. Releasing short of contact springs back to the scroll's
  reach (170/26). Dragging into contact counts the same as scrolling into it, and the page doesn't move.
- On touch, scrolling does the reach; tapping the hands after contact replays the spark.
- Under reduced motion there is no pin: the met state shows at once, as now.
- The cursor lean and pointer light from v2.1 keep working after contact.
- Nothing is scrubbed in the film. It plays the answer to the tip frame and holds; at contact it plays on. A
  scrubbed video stutters, and the meaning doesn't need it: the machine is ready and waits.

**Tests.**
- A first-time visitor who never scrolls still sees the hands, the ready glow and the hint inside 4 s.
- Someone who scrolls fast past the hero still gets the met state; nothing is left half-done.
- A drag to contact and a scroll to contact give the same frame.
- Frame strips by scroll position (p = 0, 0.2, 0.4, 0.6, 0.7, 0.75, 1) at 1440 and 390, and a drag strip, are
  looked at before anything is called done. No frame over 17 ms during the reach.

### v3.1: after the independent check (`docs/notes/neon-hero-v3.md`)

Where this and v3 above differ, this wins.

- **The pin is shorter.** About 60 % of the viewport's height in all: 45 % of reach, 15 % of hold. At 1440×900 that
  is about 400 px of scroll for about 126 px of reach, so the hand visibly moves with each wheel notch. v3's numbers
  (120 %, with contact at p 0.7) contradicted each other.
- **Phones have no pin.** Where the hero is taller than the screen under the header, p comes from the hero scrolling
  out (contact when about 35 % of it has left), so the buttons are never held below the fold.
- **Words tell the story while the gap closes.** A small mono line under the gap changes with p:
  - "01 · Your team has the tools" while the gap is wide;
  - "02 · We train them on their own work" from p 0.3;
  - at contact it becomes "+50 hours a week" (the payoff).
  Without these lines it would only be an arm sliding.
- **One number drives it.** Reach is a JS value computed in a passive scroll listener and handed to the shader as a
  uniform. There is no CSS scroll timeline to read back, and the canvas stays the size of the sticky frame, not the
  runway.
- **Contact latches even when it's skipped.** A fast fling past the hero still sets the met state, even when the
  canvas is off screen. The repeat spark re-arms only once p falls below 0.45, so trackpad jitter around contact
  can't strobe the flash.
- **Early scroll finishes the arrival.** If someone scrolls before the hands are drawn, the engrave and the
  generation complete quickly first; a half-drawn arm never moves.
- **The hint appears when the machine is ready.** It shows once the red has reached its hold frame (about 4.3 s),
  not at 3.25 s.
  - The film is held a little before the tip (RED_AT_TIP − 0.15 s). The glow at the tip is the shader's, so it
    still shows where the film can't play (iOS Low Power Mode).
  - While nothing moves, the WebGL loop stops. The breathing glow is a small CSS element over the tip.
- **The drag can be found, and it's honest.**
  - On fine pointers, a hairline rail runs from Adam's fingertip to the gap, with the grab cursor on the hand.
    Dragging uses pointer capture and no text selection.
  - A focusable button sits in the gap: Enter, Space or → bridges it. On touch, a tap on the gap bridges it.
  - After a drag or a bridge, the rest of the reach runway shows the met state at rest, and nothing reopens. The
    page is never scrolled for the visitor.
- **The spark is quieter.** It starts at a 24 px gap, not 40, with a slower, finer arc. That reads as copperplate,
  not a Tesla coil. It waits 300 ms after a drag ends before it follows the cursor.
- **Kept, against the review:** the caliper band stays. The owner asked for it to be made rewarding the same day.
  The hero is the meeting, and the caliper is the measurement taken at the end.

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

## v2 decisions after the independent check (`docs/notes/neon-libraries.md`)

- Of libraries.dev, only two ideas fit: Image generation (the machine hand arrives generated) and Distortion waves
  (the contact wave). The rest are AI clichés for this brand or need a microphone, camera or magnetometer.
- **Rebuild, don't install.** `img-fx` needs three.js (about 150 KB) and would break the 250 KB first-load budget, and
  every package adds its own WebGL context. Instead the hands band is **one WebGL canvas**: Adam's engraving, the
  machine's mosaic, the X-ray video as a texture, and the displacement wave. It multiplies onto the paper colour
  inside the shader, which removes any chance of a box edge around the video.
- **Words are never displaced.** The wave distorts only the canvas. For the DOM, a radial `clip-path` circle grows from
  the gap, in step with the wave, with a thin red hairline ring at its edge. It uncovers the ink underline under
  "pay off" and the "+50 hours a week" block.
- **Mosaic:** the mechanic (grid) pattern, transparent onto the paper, cells in ink alphas 0.05 to 0.42 (no hard
  black-white flicker), no red, settling toward the X-ray's frame-0 tone from the wrist to the fingertip over 8 beats.
- **Wave:** 1 beat pulling toward the gap, then 6 beats outward. Displacement 3 to 6 px at most, no lasting blur; the
  red trace on the crest at opacity 0.35 or less, gone within 2 beats.
- **Faster payoff.** Contact at about 3.25 s, not 4.5 s. The engraving and the mosaic overlap from 0 to 1 s, the
  stillness is 2 beats, and the red runs down the finger at 2× film speed.
- **Reduced motion or Save-Data:** no WebGL and no video. The static engraving, the X-ray poster, a red point in the
  gap, the ink underline and "+50 hours a week". The canvas is `aria-hidden`, with the figure described in text.
- **One more, below the fold:** when the calculator hands its numbers to the contact form, a single 1 px red line
  traces once around the message box (4 beats) to confirm it. CSS only.

## v2.1: impact and a readable arrival (owner, 2026-12-08)

The owner: the motion has "no impact", "what did you do with libraries.dev, nothing?", and "the robot hand transition
is so fast it's almost impossible to see". The v2 rebuild had been filtered too far toward restraint: hairline red,
3–6 px ripples, a 1 s arrival. Now:
- The generation runs 20 beats (2.5 s) with visible churn at 24 px cells, refining to 12 and 6 px and resolving
  from the wrist to the fingertip. Adam engraves in over 16 beats, in parallel, with a faint warm edge at the burin
  front. Stillness until 2.75 s; the finger lift and the red start then; contact at about 4.5 s.
- A faint paper grain covers the whole hero, so the wave can be seen travelling across the page. Displacement up to
  14 px at the crest. A visible red crest line (about 2 px, 0.6 near the gap, thinning to nothing at the edges) with a
  faint wake. A 1-beat inward pull before it leaves.
- The words still never move and are readable from 0.

## Storyboard v2

```
/* ─────────────────────────────────────────────────────────
 * HERO STORYBOARD v2: THE MEETING (one canvas)
 * One beat = 125ms. Words and buttons are static and clickable from 0.
 *
 *     0ms   paper, words in place
 *     0ms   Adam ENGRAVES in: lines grow from the shoulder to the fingertip, burin front (8 beats)
 *     0ms   the machine GENERATES: an ink grid mosaic settles from the wrist to the fingertip into frame 0 (8 beats)
 *  1000ms   both hands present; the video takes over from frame 0
 *  1250ms   stillness (2 beats)
 *  1500ms   Adam's index lifts toward the gap (spring); the machine answers: red runs down its finger (video, 2x)
 *  3250ms   CONTACT: the wave pulls toward the gap for 1 beat, then leaves it (6 beats);
 *           the canvas ripples 3–6px as the front passes; the DOM clip-path circle grows from the gap in step,
 *           with a red hairline ring, uncovering the underline under "pay off" and "+50 hours a week"
 *  4250ms   at rest; the film loops at 1x; the engraving's pointer light is live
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
