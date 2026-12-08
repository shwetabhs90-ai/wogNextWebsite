# WogNext site: art direction (v3)

Owner's brief (2026-12-08): "it's like usual AI slop, let's make this clean and high conversion. Use anatomy and
hairline, see if radiograph-kit can make the hero. Futuristic, AI-native consultant group."

This file is the spec the executor builds to. The art director (the parent session) judges every build against it
by eye. When the build and this file disagree, this file wins until it is changed here.

v2 changes after an independent review (`docs/notes/neon-direction.md`): light page instead of dark, other type,
less lab decoration, two sections cut, copy rewritten, contact form that works without a mail app, darker grey
text for contrast.

## 1. The idea

**One sheet.** WogNext looks inside how a company works and shows where AI pays. The whole page is one sheet of paper
printed in ink: Michelangelo's hand of Adam, engraved, reaches across the hero toward an X-ray of a robot hand
printed on the same paper, and their fingertips nearly touch at the centre of the screen. People on one side, AI on
the other, and the gap between them is what WogNext closes. Red is the signal. It runs down the machine's finger,
marks the meeting, and fills the main button. Nothing else is red. (The dark film plate of earlier versions is gone:
the owner rejected it as a dead box on a light page.)

Why it converts: one plain promise, one main action repeated four times, a calculator that gives each visitor
their own number and carries it into the enquiry, and nothing that looks like a template.

## 2. Banned

Gradient text, purple or blue-violet, glow blobs, sparkle icons, emoji, icons in circles, glass cards, bento grids,
generic fade-ups that carry no idea (see Motion for what moves instead), stock photos, invented logos, testimonials or numbers, drop shadows. These words: unlock, empower,
supercharge, seamless, cutting-edge, leverage, journey, revolutionise. Em dashes and colons in page copy. Centred
body text. Decoration that pretends to be data (fake timecodes, fake live dots, fake exposure values).
An inset plate mark is allowed and is not a drop shadow: a figure pressed into the paper, sharp, shallow and lit
from the top-left (Space, grid, shape).

## 3. Foundations

### Colour

| Token | Value | Use |
|---|---|---|
| `--paper` | `#F3F2EE` | page |
| `--plate` | `#FBFAF7` | raised plates (figure cards, form) |
| `--film` | `#0A0B0D` | the hero film plate only |
| `--rule` | `rgba(18,20,23,0.10)` | hairlines |
| `--rule-strong` | `rgba(18,20,23,0.22)` | input borders, second button |
| `--ink` | `#121417` | headings, key text |
| `--ink-2` | `#474C54` | body |
| `--ink-3` | `#646A73` | labels, captions (4.9:1 on paper; never lighter) |
| `--signal` | `#D2381A` | main button fill, the counter's lit part |
| `--on-signal` | `#FFFFFF` | text on red (4.9:1) |

### Type

Instrument Sans (variable, with its width axis) for everything you read, IBM Plex Mono for labels and numbers.
Self-host both through `@fontsource-variable/instrument-sans` and `@fontsource/ibm-plex-mono` (400, 500). No
Google Fonts request.

| Role | Size | Weight | Width | Tracking | Line |
|---|---|---|---|---|---|
| Display (h1) | `clamp(40px, 4.6vw, 68px)` | 560 | 88 | -0.03em | 1.0 |
| h2 | `clamp(30px, 3vw, 44px)` | 560 | 92 | -0.022em | 1.06 |
| h3 | 19px | 560 | 100 | -0.01em | 1.3 |
| Body | 17px (16px under 640px) | 400 | 100 | 0 | 1.55, max 60ch |
| Label (mono) | 12px uppercase | 500 | | 0.06em | 1.2 |
| Number (mono) | 13px, `tabular-nums` | 400 | | 0 | 1.3 |

### Space, grid, shape

- 4 px base: 4, 8, 12, 16, 24, 32, 48, 64, 96. Section padding 112 px desktop, 72 px mobile.
- Container 1240 px, 12 columns, 24 px gutter, 32 px side margin (20 px under 640px).
- Each section starts with a full-width `--rule` line and a mono label on it (`SERVICES`, no numbers).
- Vary the layout from section to section (see section 4). The same label-left, text-right split must not repeat
  in more than two sections.
- Corner radius 3 px everywhere. No pills. No drop shadows. A figure is a plate mark pressed into the paper (owner,
  2026-12-09: "a paper-like texture", not cards): the `--well` of pressed paper, a 1 px `--deboss-shade` wall top
  and left, a 1 px `--deboss-light` wall bottom and right, and its captions on the open paper around it. The whole
  page carries one grain (`--grain` at `--grain-opacity`).

### Rhythm and hierarchy

Owner, 2026-12-08: "you haven't cared at all about the footer and the form, and a lot of rhythm is not good; no good
space and typography hierarchy in the end". The cause: spacing was picked component by component with no shared
rule, and the type scale jumped from 11 px mono labels to 17 px body with no step between, so everything secondary
was set at body size and the end of the page went flat. The fix is a system that every section uses.

**Type steps** (add the missing middle):
- Display, h2, h3: as above.
- Body 17/1.55 `--ink-2`: lead paragraphs and answers.
- **Small 15/1.5**: secondary prose (form notes, footer links and text, FAQ answers on mobile, list rows).
- **Fine 13/1.5 `--ink-3`**: small print (the colophon, copyright).
- Label 11 mono uppercase `--ink-3`: eyebrows and field labels only.
Hierarchy at any point on the page reads in at most three steps, and neighbours are never one step apart in both size
and colour without a reason.

**Vertical rhythm** (tokens, multiples of 8):
- Between sections: 128 desktop, 96 tablet, 72 phone, measured from the end of one section's content to the next
  section's divider. The divider rule sits at the top of that space; the next section's head starts 64 below it.
- **Section head:** eyebrow label, then 12 px, then the h2, then 16 px, then the lead, then 48 px, then the content.
  The eyebrow belongs to its heading (12 px away), not to the rule.
- **Groups inside a column:** 48 px apart (for example Contact's "What happens next" and "Or write to us").
- **Inside a group:** label then 12 px, then content; list rows have 16 px vertical padding with a rule between rows.
- **Forms:** field label then 8 px, then the input; fields 24 px apart; a fieldset (the interest tiles) 32 px from
  the field above; the message box then 32 px, then the send buttons, then 16 px, then the note (Small, `--ink-3`).
- **Alignment:** in two-column sections, the top of the h2's cap height lines up with the top of the right column's
  first element.

**The end of the page:**
- FAQ: the eyebrow and h2 on the left (columns 1–4); the questions on the right (columns 5–12) start level with the
  h2's cap height. Questions in Body 17/560 `--ink`; answers in Body `--ink-2` at most 62ch, 12 px under the
  question, rows padded 20 px.
- Contact, left column: the section head, then (48) "What happens next", then (48) "Or write to us" with the
  address in Body `--ink` and "Copy" as a small text button beside it (mono 11, underline on hover), not a boxed
  button. The form plate on the right starts level with the h2's cap height and has 32 px inner padding.
- **Footer**, on the page's 12 columns, between a top rule and a bottom rule:
  - Columns 1–6: the wordmark at 20/640 `--ink`, then 8, then the tagline in Small `--ink-2`.
  - Columns 7–9: ON THIS PAGE (label), then 12, then the links in Small `--ink`, 8 px apart.
  - Columns 10–12: CONTACT (label), then 12, then the address in Small `--ink`, then 8, then "Online or on site" in
    Small `--ink-2`.
  - Then 64, then the bottom band: the colophon in Fine across columns 1–8; the © and "Back to top" in mono 11 on the
    right; 32 px of padding under it.
  - Phone: one column, in the order wordmark and tagline, links, contact, then the colophon and © together at the end.

### No reuse across sections (owner, 2026-12-08)

"You just reused the scene from bottom" (Services showing crops of the work line) and "I don't like how you used the
same hero image above and below" (the Close the gap band reusing the hero's hands). Each section gets its own picture
and its own idea. A section may echo another's meaning, but never reuse its image. Current pictures: the hero, the
two hands; Services, a typewriter, a balance and a gear train; How it works, the work line; Savings, the hour
counter; Close the gap, a vernier caliper measuring the gap in hours and closing it as you scroll.

### Motion: one tempo, and every move means something

Owner, 2026-12-08: "the motion you have added is ass, it has no rhythm, it's not semantically aligned to anything".
The cause: motion was a list of effects with unrelated timings, applied the same way to every section, so a rule
drawing over the FAQ meant nothing. It is now a grammar.

**Tempo.** One beat: `--beat: 125ms`. Every duration and every delay on the page is a whole number of beats (125,
250, 375, 500, 750, 1000 ms...). Staggers are one beat. That shared pulse is the rhythm.

**Verbs.** Each moving thing does what its content is, and only that:
- *reach* the two hands (the hero, `docs/HERO-STORYBOARD.md`);
- *answer* the red signal running down the machine's finger;
- *mark* the promise ("pay off") underlining itself at the spark;
- *count* hours, the only numbers that move, because hours are what WogNext gives back;
- *run* the machines (the work line, the stations, the counter's drums);
- *sequence* things that happen in order (steps, "What happens next").
Anything that doesn't fit a verb doesn't move. Stillness is part of the rhythm.

**Section by section:**
- Hero: `docs/HERO-STORYBOARD.md`, retimed to the beat.
- Tools row: still.
- Services: as the section arrives, the three stations run once each, left to right, one beat apart: the press
  seats a cartridge (training), the arch scans a stack (consulting), the rack takes a finished tray
  (transformation). The three ways are shown working. On hover or focus each runs again. Text is simply there.
- Topics: still, except the three MOST ASKED rows, whose tags light one after another on arrival (one beat apart).
- How it works: the work line runs (its tour starts half in view). The tab underline slides on the spring. The
  totals count. Nothing else.
- Savings: on arrival the counter's drums roll from 000000 to the default value, and the readouts count in step
  with them (same duration, 6 beats). Moving a slider rolls both together.
- FAQ: still on arrival. Answers open on 2 beats.
- Contact: "What happens next" plays as a sequence on arrival: 01, 02, 03 mark one after another (2 beats apart),
  with a hairline connecting them drawn through the three numbers. It's the only rule that draws, because it
  joins steps that happen in order.
- Footer: still.

**Removed:** the per-section rule draw, label typing, h2 mask rise and 8 px content settle on every section, all
of it. Content is present when it arrives. Headings don't animate outside the hero.

**Interaction**, on the beat: buttons press 1 px with the arrow sliding 3 px (1 beat); links draw their underline
(2 beats); interest tiles fill (1 beat); the header rule draws when the page scrolls (2 beats).

**Rules.** Transform, opacity and clip-path only. If a section arrives during a fast scroll or an anchor jump, it is
shown in its final state. Reduced motion: every item off, final states shown. Each moving piece is judged by a
frame strip against its verb before it ships.

### Controls

- Main button: `--signal` fill, `--on-signal` text, 15 px / 560, height 48, padding 0 20, an arrow that moves 2 px
  right on hover, fill darkens about 6 % on hover, focus ring 2 px `--ink` offset 2.
- Second button: transparent, 1 px `--rule-strong` border, `--ink` text; border goes to `--ink-2` on hover.
- Inputs: height 48, `--plate` fill, 1 px `--rule-strong` border, focus border `--ink-2` plus ring. Mono labels above.
- Range sliders: 2 px track in `--rule-strong`, filled part `--ink`, a 14 px square thumb in `--ink`, the value in
  mono at the right of the label.

## 4. Page, in order

Copy is final unless marked. It has been through the declauding pass and a second reader.

**Header** (sticky; `--paper` with a bottom `--rule` once scrolled): wordmark `WogNext` (18 px / 640), links
Services, How it works, Savings, FAQ, and "Get a plan for your team". One red button per screen: while the hero's
main button is in view, the header's is the second-button style; once the hero's leaves view, the header's
crossfades to the red main style (180 ms). Under 900 px: the wordmark and a "Menu" button that opens the links in a
panel growing from the header (one shape that grows, not a dropdown); a compact red "Get a plan" joins them only
after the hero's main button leaves view.

**Hero** (owner, 2026-12-08, on the stacked version: "who is so dumbfuck to suggest this layout". A text row with a
picture band under it is the stock template, and the hands never related to the words. Now it is one composition
built like the fresco, around the gap.)
- One screen: `min-height: calc(100svh - header)`. Three bands, all centred on the page's vertical midline:
  1. The label and h1, centred, in the top third. h1 `clamp(44px, 6vw, 92px)`, the two lines as they are.
  2. The Creation, full-bleed across the viewport (it ignores the container). Adam's hand comes in from the left edge
     of the viewport and the X-ray arm from the right edge, and their fingertips meet at exactly 50 % of the
     viewport's width, a 1.5 vw gap between them, at the band's mid-height. Adam's image takes the left half
     (fingertip at its right edge), and the film takes the right half with its fingertip at its left edge. Both are
     placed from their measured tip points. No plate, box or border: the film is the "print" version (white ground,
     ink, red) laid on the paper with `mix-blend-mode: multiply`.
  3. The lead (max 46ch, centred; the hero lead is the one place body text is centred), the two buttons side by side
     and centred, and under them the note in `--ink-3`.
- The caption (`FIG. 1  ADAM'S HAND, MICHELANGELO, ABOUT 1512 · A ROBOT HAND, X-RAY`) sits directly under the hands
  band, small mono, centred on the gap, so it belongs to the picture and can't collide with band 3.
- The gap is `clamp(12px, 1.5vw, 24px)`.
- At 1440 × 900 all three bands fit on the first screen, with the gap visibly at the centre. Smaller screens let the
  hero run past the fold rather than squeeze the hands.
- **Adam's hand is an engraving, drawn live by a shader** (owner, 2026-12-08: "why is this hand looks so bad, add some
  good shader and style to it"). The photo cut-out read as pasted clip art. Now it is a copperplate engraving in
  `--ink` on the paper, the same ink-on-paper language as the X-ray print beside it. A WebGL fragment shader draws it
  from `adam-hand.png`, with reference test `docs/shots/adam-engrave-test.png` and maths in
  `art/scripts/engrave-test.py`:
  - Tone: the hand's luminance, blurred enough to lose JPEG grain, normalised to its own range, so highlights are
    paper and shadows dense.
  - Lines: parallel lines about 3 px apart at 1× that wrap across the arm. Each line's width grows with darkness, and
    each line is offset by tone, so the lines swell and bend with the form. A second set of lines at about 58°
    cross-hatches only the deepest shadows. A fine engraved contour runs along the silhouette.
  - Antialiased in screen space (`fwidth`), so the lines stay crisp at any size or DPR and never moiré. Line spacing
    is fixed in CSS pixels, not image pixels.
  - Light from the pointer: a soft normal from the blurred tone is lit from the pointer's position, moving the
    hatching density by up to ±15 % on a spring, so the hand turns gently in the light as the pointer moves. It rests
    lit from the top-left.
  - The intro (Motion, item 1): the engraving is cut in. The line threshold sweeps from the wrist to the fingertip over
    the hands' 1.0 s entrance, so the lines appear as if engraved.
  - Fallback: without WebGL, or with reduced motion, a pre-rendered engraving PNG of the rest state.
  - Budget: render only while animating or while the pointer moves near the hero. Cap DPR at 2.
- Under 640 px: the same three bands, flowing (no `min-height`). In the hands band each hand is about 62 % of the
  viewport wide, so each one runs off its own edge, and the tips still meet at the centre. Buttons are full width and
  stacked. The hero uses `overflow-x: clip` (never `overflow: hidden` on a wrapper, which breaks the sticky header).
- Motion: see Motion, item 1. The hands slide in from both edges and meet at the gap.

The shot (the film's script):
- The robot hand comes in from the right edge of the frame in the pose of God's hand in the fresco: the arm level and
  reaching, palm down, the index finger straight, the other fingers loosely curled. Its index tip rests about 4 % of
  the frame's width in from the left edge, at mid height. Nothing else is in the frame. The human hand is on the page,
  not in the film.
- The moment: the red signal leaves the wrist board, runs along the index finger's tendon, and gathers at the tip as
  a soft red glow inside the frame's left edge. As it arrives, the index finger reaches a couple of millimetres
  further toward the edge, holds, and settles back. Then the red fades, and the loop closes.
- The camera holds, with a slight drift and push that returns to its start. No orbit, cuts or flashes. 12 s, 30 fps.
- Delivered as `hero-wide` (2:1, 1920 × 960) and `hero-tall` (3:4, 810 × 1080, the left part of the frame with the
  hand), each as mp4 and webm with a poster. The wide pair is under 4 MB each, the tall pair under 2 MB.

**Tools row** (one line between two rules): label `WE TRAIN ON`, then Microsoft 365 Copilot, ChatGPT, Claude,
Gemini, Power Automate in `--ink-2`, 17 px. Plain text, no logos.

**Services** (three plates side by side, one column on mobile; each plate has a station of the work line on top
(see How it works), then the name, one line, the list; under the plates, the training topics as a full-width block)
- h2: Three ways to work with us
- Lead: Start with one workshop, or bring us in to change how a whole department works.
- List items carry no full stop. The one-line description under each name does.
- Training (`FIG. 2  FITTING STATION`): Live, hands-on sessions people use the same day. List: Microsoft Copilot in
  Word, Excel, PowerPoint, Outlook and Teams / ChatGPT, Claude and Gemini for daily work / Prompt writing that gets
  reliable results / Tracks for managers, HR, finance, sales and operations
- Consulting (`FIG. 3  SCAN ARCH`): Advice on where AI is worth paying for, and where it isn't. List: AI readiness
  assessment / Use cases ranked by cost and impact / Tool and licence review / Policy, privacy and responsible-use
  guidelines
- Transformation (`FIG. 4  OUTPUT RACK`): From the first pilot team to the whole company. List: Workflow redesign and
  automation / Pilot teams and internal AI champions / Adoption tracking / Support after launch
- Figure areas have 24 px inside padding: no drawing comes closer than that to a plate edge at any width.
- Topics block. Mono label `WHAT WE TRAIN ON`, then a three-column list (one column on mobile), each item a row
  split by `--rule`. The first three carry a mono tag `MOST ASKED` in `--ink-3`: Microsoft 365 Copilot, Copilot in
  Excel, Copilot in Teams. Then ChatGPT, Claude, Gemini, Prompt writing, AI for data analysis, Meeting and email
  automation, Power Automate basics, AI for HR and recruiting, AI for sales and marketing, AI for supply chain and
  operations, AI for leaders, Responsible AI and data safety.

**How it works**: the centrepiece of the page. The owner's words (2026-12-08): the drawings were "semantically right
but too simplistic", this section "too underdeveloped to even communicate anything", and "the site is an extension
of what we do". So it shows the work itself: an example team's week goes through a machine, and each step says what
we do and what the client gets.
- Layout: full container width. Label, h2 and lead, then a bar of four step tabs, then the figure, then the panel for
  the selected step, then the button.
- h2: How an engagement runs
- Lead: Here is one example team's week, task by task. Pick a step to see what we do and what you keep.
- Step tabs: `01 Discover`, `02 Prioritise`, `03 Train and build`, `04 Sustain`. They drive the machine. Arrow keys
  move between them. The selected tab has a 2 px `--ink` rule under it. While nobody has touched them, the tour moves
  to the next step every 6 s; a click or key stops the tour, and pointer or focus inside the panel pauses it.
- Panel for the selected step, two columns: WHAT WE DO and WHAT YOU GET (mono labels), and for steps 01 and 02 the
  example table under them.
  - 01 Discover. What we do: We talk to each team, look at the tools they already have, and list the work they
    repeat every week with the hours it takes. What you get: A task list for each team, with the hours each task
    takes. Table: Task, Hours a week.
  - 02 Prioritise. What we do: For each task we work out how much AI can draft or automate, which tool fits, and
    what it takes to set up. What you get: A ranked list of tasks, each with its tool and its setup.
    Table: Rank, Task, Hours saved a week, Tool, Setup.
  - 03 Train and build. What we do: We run hands-on sessions for each role on the top tasks, using your own files.
    For tasks that repeat the same way every week, we build an automation and hand it over. What you get: Sessions
    run on your own files, the prompts from them to reuse, and automations with handover notes.
  - 04 Sustain. What we do: We track how many people use the tools and the hours saved, coach your internal
    champions, and change the sessions where use drops. What you get: A regular report on use and hours saved, team
    by team.
- Under the panel, in `--ink-3`: Example: a 25-person finance and operations team. The numbers are illustrative;
  step 01 finds yours.
- Main button: "Get a plan for your team".
- Mobile: the tabs scroll sideways; the figure shows only the selected station, in its own framing from the same
  build; the panel's tables stay tables.

The example team (`workline.model.ts`, the single source for every number in the figure, the panel and the readout):

| Rank | Task | Hours a week now | After | Saved | Tool | Setup |
|---|---|---|---|---|---|---|
| 1 | Vendor and customer email replies | 30 | 18 | 12 | Copilot in Outlook | Quick win |
| 2 | Invoice entry into the ERP | 24 | 13 | 11 | Power Automate with AI Builder | IT build |
| 3 | Weekly MIS report | 20 | 11 | 9 | Copilot in Excel | Quick win |
| 4 | Meeting notes and action items | 18 | 10 | 8 | Copilot in Teams | Quick win |
| 5 | Summaries and drafts for leadership | 14 | 8 | 6 | ChatGPT | Quick win |
| 6 | Policy and contract lookups | 10 | 6 | 4 | Microsoft 365 Copilot Chat | Quick win |

Total 116 hours a week now, 66 after, 50 saved: 2 hours per person per week, the same as the Savings calculator's
default (25 people × 2 h). Cuts of 40 to 46 %, which leave time for people to check the work. One term everywhere on
the page: "hours saved" (the calculator's readout label becomes HOURS SAVED EACH YEAR).

**FIG. 5  THE WORK LINE** (anatomy skill, Hero size, 120 to 160 parts, light theme, azimuth 55° (the shared `camera.ts`), to show the
long side, elevation 30°, full width, about 2:1 on desktop). A machine on a bench that does WogNext's job. Each
station is a real mechanism, and every number it shows comes from the model above.
- Bench: a long cast base on six feet, a groove inset from its edge, corner screws, a label plate at the left end
  with `WOGNEXT` engraved (the figure's one word), and a ruler strip along the front edge with ticks.
- Belt: a conveyor with end drums on bearing blocks, a tensioner, belt seams, and a small drive motor with a
  knurled knob at the left end.
- Six work trays, one per task, each carrying a stack of paper for that task, so every one can visibly shrink: a
  banded bundle of envelopes (email), a stack of invoices on a clip board, a stack of printed spreadsheet sheets with
  their grid (MIS), a pad of torn notepad sheets (meetings), a stapled stack of draft pages (leadership summaries), a
  stack of policy sheets in an open folder (lookups). Each tray has a slot for a tag. Stack height is hours a week,
  on an exaggerated scale (about 2 world units per hour) so 10 h and 30 h read apart at a glance.
- Station 1, Discover: an arch gantry over the belt with a scan bar (it echoes the hero's X-ray). As a tray passes,
  the bar sweeps over it, a dial gauge on the arch reads that task's hours a week, and a tag plate drops into the
  tray's slot. Lit part: the scan bar.
- Station 2, Prioritise: a ranking rack, a ladder of six shelves beside the belt, the shelves marked 1 to 6 by
  engraved tick groups. A lift arm sets each tray on the shelf for its rank by hours saved, then releases them back
  to the belt in rank order, so after this station the belt carries them ranked. Lit part: the lift arm.
- Station 3, Train and build: a magazine of six AI cartridges, one per tool in the table, told apart by notch
  profile; the readout names the tool. A press seats the matching cartridge into each tray, and the stack on the
  tray presses down to its "after" height. Lit part: the cartridge being seated.
- Station 4, Sustain: the hour counter (the same geometry module as FIG. 6, imported, not redrawn) counting the hours
  that come back as each fitted tray passes, and a small adoption gauge whose needle rises tray by tray. Lit part:
  the counter drums.
- One lit part at a time: the station of the selected step. The other stations rest at their normal tones (no
  dimming tricks).
- Motion: the belt runs calmly; a tray spends about 2.5 s at a station; the whole loop is about 16 s. Picking a step
  plays that station's action on the next tray. Reduced motion: a still pose per step.
- Card per the skill: `Fig. 5` top left, `The work line` top right, hint bottom left (Pick a step, or let it run),
  readout bottom right, for the tray in the lit station, saying only what that station knows: 01 `Email replies
  30 h a week`, 02 `Rank 1  saves 12 h`, 03 `Copilot in Outlook  30 h → 18 h`, 04 `+12 h saved a week`.
- Services reuse it as tight close-ups, so they hint at the machine without giving it away: `FIG. 2` the press
  seating a cartridge, `FIG. 3` the scan arch's dial gauge and tag, `FIG. 4` the output rack where fitted trays
  stack. Same build, own framing, small idle motion only.

**Savings** (controls and readout in columns 1 to 5, the counter figure in 6 to 12)
- h2: Work out what AI could save you
- Lead: Rough numbers for now. In a call we replace them with yours.
- Sliders: People who will use AI (5 to 500, step 5, start 25). Hours saved per person each week (1 to 6, step
  0.5, start 2). Cost of a working hour in ₹ (200 to 3,000, step 50, start 600).
- Readout, big mono numbers: HOURS SAVED EACH YEAR, VALUE EACH YEAR (₹). Small under them: Based on 46 working
  weeks.
- Main button: "Get a plan with these numbers". It scrolls to Contact and writes the three slider values and the
  result into the message field (the visitor can edit it).
- The figure (`FIG. 6`, anatomy skill, light theme, Figure size): **a mechanical hour counter**. A cast tally
  counter on a small base, six number drums behind a window, a reset knob and a small rate dial. The drums roll to
  the yearly hours from the sliders, with a spring settle, from the same model as the readout
  (`46 × people × hours`). The drums are the one `--signal` part. Card per the skill: `Fig. 6` top left, `Hour
  counter` top right, the hint bottom left, the live ₹ value bottom right. Its geometry is a module the work line's
  station 4 imports.

**FAQ** (h2 left in columns 1 to 4, sticky; questions right in 5 to 12; `details` rows split by rules, a `+` that
turns to `−`)
- h2: Questions
- Do you only train on Copilot? No. Copilot is a core track. We also train on ChatGPT, Claude, Gemini and
  automation tools, whichever your company uses.
- Can sessions be built around our team? They can. We use your own documents, reports and workflows as examples,
  so people practise on real work.
- Do you work with non-technical staff? Most of the people we train don't write code. Sessions are built for them.
- Can you help after the training ends? We offer follow-up coaching, champion programmes and adoption tracking.

**Contact** (owner, 2026-12-08: "we have spent no time on footer and the contact us page". Columns 1 to 5: the
h2, lead, WHAT HAPPENS NEXT and the address with Copy. Columns 7 to 12: the form on a plate, top level with the h2.
One column on mobile: the form straight after the heading.)
- h2: Tell us about your team
- Lead: Say what you want to change, and we'll reply with a suggested plan.
- WHAT HAPPENS NEXT, three numbered rows split by rules: 01 You send this from your own email, so you keep a copy.
  02 We read it and reply with a suggested plan for your team. 03 If the plan fits, we set up a call to shape it
  around your people and tools.
- OR WRITE TO US: the address, then "Copy address" (copied, or "Press ⌘C to copy" when the clipboard refuses).
- Form: Your name, Company, I'm interested in (four equal square-marked tiles in a 2 × 2 grid: AI training, AI
  consulting, AI transformation, Not sure yet; every tile one line and the same height), What would you like to
  improve? (placeholder: For example: our finance team loses most of Monday to the weekly MIS report.), with a
  "From the savings calculator" tag when the calculator fills it.
- Three ways to send, side by side, full width under 480 px: "Send with Gmail" (main), "Send with Outlook", "Use my
  email app". Under them: Each button opens a ready email. Nothing is sent until you press send there. After a
  button is used, that line names the app that opened.

**Footer** (between rules): the wordmark and "AI training and consulting for teams"; ON THIS PAGE with the section
links; CONTACT with the address. Then a colophon, a short line in `--ink-3` body size: Set in Instrument Sans and
IBM Plex Mono. Drawings made with the anatomy skill. The X-ray film made with radiograph-kit. Adam's hand from
Michelangelo's Creation of Adam, about 1512, public domain. The last row: `© 2026 WogNext` and "Back to top".

## 5. The drawings

- **Hairline** is retired from the page (2026-12-08): its library figures stood for a word (keyboard means
  training) instead of showing the work, and the owner called them too simplistic. Remove the package.
- **Anatomy** (`~/.claude/skills/anatomy`): every drawing on the page. One family: light theme, one camera
  (azimuth 55°, elevation 30°, the shared `src/figures/camera.ts`), one world scale, the skill's tone hierarchy, one `--signal` lit part per
  figure. Every figure passes the skill's line check (`line ends: 0`), the audit where it has round parts or tubes,
  and its 4× look at both 1440 and 390 wide.
- **Radiograph film**: made in its own session, to the shot in section 4. File names and sizes are listed there.
- Figure captions everywhere use one form: mono, `FIG. n` then the name, `--ink-3`.

## 6. Build

- Vite + React + plain CSS. One `tokens.css` holds every value in section 3; components use only tokens.
- `@unlocalhosted/react-plumber` as a dev dependency with its overlay, its rules set from these tokens.
  `npx plumber check` is clean before a build is shown.
- `wognext-static-site/` stays untouched until the owner approves the new site.
- Several sessions share one checkout, so every commit names its paths (`git commit -- <paths>`). A plain
  `git commit` takes whatever anyone has staged. That has already swept one session's work into another's commit
  twice.
- Every section, the footer included, gets a design pass from the art director, not only a working check.
- Cloudflare Pages notes go in the new README: root directory `wognext-site`, `npm run build`, output `dist`.

## 7. The bar

A build is shown to the owner only after the art director has looked at it at 1440 × 900, 1024 and 390 wide, and
can answer yes to each:
- Would a design-literate visitor think a studio made this, not a template?
- Does the hero say what WogNext sells in five seconds, with one obvious next step, above the fold?
- Is every red on the page a signal, not decoration?
- Do the film, the line figures and the counter look like one family?
- Is there anything the owner would call slop? If so, it goes.

How the art director checks it (owner, 2026-12-08: "really looking at things empirically instead of just accepting
the code; you are the final person who is responsible"). An executor's report is a claim. Nothing is accepted until
the art director has done this on the running page:
- Builds it and runs `npx plumber check`, reading every family, including `--rule security`, not just "nothing new".
- Scrolls every section at 1440 × 900, 1024 × 768 and 390 × 844, with no sideways scroll at any width.
- Uses every control: the menu (open, Escape, focus return), the header button across every section, the step tabs,
  the sliders against hand-worked maths and the drums, the calculator handoff into Contact, every send link's URL,
  copy address, the FAQ toggles, and Tab through the page for focus rings.
- Holds the rules as measured facts: one red button in the viewport at any scroll position; first load under 250 KB
  of gzipped JS, with the figures' art loaded as it nears view; reduced motion handled for every moving thing.
- Says in the report which of these it saw and which it took on someone's word.

## 8. Needed from the owner (not blocking the build)

- The contact address is `enquiries@wognext.com` (the old site had `Enquires@`; fixed on the owner's word, 2026-12-08).
- Proof is what would lift conversion most, and none can be invented: trainer or founder names, a city or office,
  a phone or WhatsApp number, past clients who agree to be named, a sample workshop agenda, a starting price.
- A booking link (Cal.com or Calendly) would let "Get a plan for your team" go straight to a calendar.
- Questions buyers will ask that only WogNext can answer: NDAs and data handling (DPDP), batch sizes, cities for
  on-site sessions, prices.
- The hero is now the owner's two-hands idea, which also answers the review's worry that a robot hand alone could
  read as "AI replacing people". The owner approved the fresco download (2026-12-08). The stills still come to the
  owner before any render.
