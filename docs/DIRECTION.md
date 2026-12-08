# WogNext site: art direction (v3)

Owner's brief (2026-12-08): "it's like usual AI slop, let's make this clean and high conversion. Use anatomy and
hairline, see if radiograph-kit can make the hero. Futuristic, AI-native consultant group."

This file is the spec the executor builds to. The art director (the parent session) judges every build against it
by eye. When the build and this file disagree, this file wins until it is changed here.

v2 changes after an independent review (`docs/notes/neon-direction.md`): light page instead of dark, other type,
less lab decoration, two sections cut, copy rewritten, contact form that works without a mail app, darker grey
text for contrast.

## 1. The idea

**The lightbox.** Doctors read X-rays on a lightbox: dark film on a bright page. WogNext looks inside how a company
works and shows where AI pays, so the page is the bright sheet and the hero is the film. Michelangelo's painted hand
of Adam, cut from the Sistine Chapel fresco, lies on the paper. Inside the dark film, an X-rayed robot hand reaches
for it, the way God's hand does in the Creation of Adam. The fingertips nearly touch across the film's edge: people
on the page, AI in the film, and the gap between them is what WogNext closes. (Owner's idea, 2026-12-08.)
The film is the only dark thing on the page. Everything else is paper, ink, and isometric line drawings that sit on
paper the way an engineer's sheet does. Red is the signal. It runs through the film, it fills the main button, and
it lights the one moving part of the counter drawing. Nothing else is red.

Why it converts: one plain promise, one main action repeated four times, a calculator that gives each visitor
their own number and carries it into the enquiry, and nothing that looks like a template.

## 2. Banned

Gradient text, purple or blue-violet, glow blobs, sparkle icons, emoji, icons in circles, glass cards, bento grids,
generic fade-ups that carry no idea (see Motion for what moves instead), stock photos, invented logos, testimonials or numbers, drop shadows. These words: unlock, empower,
supercharge, seamless, cutting-edge, leverage, journey, revolutionise. Em dashes and colons in page copy. Centred
body text. Decoration that pretends to be data (fake timecodes, fake live dots, fake exposure values).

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
- Corner radius 3 px everywhere. No pills. No shadows: plates are `--plate` with a 1 px `--rule` border.

### Motion

Owner, 2026-12-08: "make this site a masterpiece, where is the motion on the site". The old rule ("nothing animates
on scroll") was a reaction against generic fade-ups, and it left the page dead. The rule now: everything moves, and
every motion comes from the page's own ideas (drawing a line, developing a print, a machine running, two hands
reaching). Nothing is a generic fade-up.

Curves and times (tokens in `tokens.css`):
- `--ease-out`: `cubic-bezier(0.22, 1, 0.36, 1)` for entrances. `--ease-in-out`: `cubic-bezier(0.65, 0, 0.35, 1)` for
  things that travel. Springs (stiffness 170, damping 26) for anything the pointer moves.
- Small UI 180 ms. Reveals 600 to 900 ms. The hero's opening 2.4 s in total. Staggers 60 to 90 ms.
- Transform and opacity only, plus `clip-path` for wipes. Never animate width, height or top/left. Scroll-linked work
  uses CSS scroll-driven animations (`animation-timeline: view()`) where supported, and appears complete elsewhere.

The choreography:
1. **Hero opening (on load).** The label types in (mono, 18 ms a character). The h1 rises line by line out of a mask
   (each line 700 ms, `--ease-out`, 90 ms apart). The lead and buttons fade up 12 px behind it. Then the Creation:
   Adam's hand slides in from off the left edge to its resting place (1.2 s, `--ease-out`), and at the same time the
   X-ray develops onto the paper from the right like a print in a tray (its ink goes from nothing to full over 1.4 s,
   while the arm slides 40 px left into place). The gap is reached at the same moment from both sides, and then the
   film's own loop takes over (the red runs to the tip).
2. **Hero on scroll.** As the hero scrolls away, the two hands part slightly (Adam's drifts left 24 px, the X-ray
   right 24 px, linked to scroll) and the headline moves up a little slower than the page (parallax 0.85). Subtle:
   felt more than seen.
3. **Sections arrive by being drawn.** As each section enters, its top rule draws across from left to right (900 ms,
   `--ease-in-out`), its mono label types in after the rule passes it, then the h2 rises out of its mask, then the
   content settles (8 px, 600 ms, 70 ms stagger by row). It plays once per section.
4. **Numbers count.** Every number shown (the step tables' hours, the totals, the Savings readouts) counts up from zero
   on first view in mono tabular figures over 900 ms. In Savings, moving a slider rolls the readout digits like the
   counter's drums (each digit slides vertically), never a jump cut.
5. **The machines run when seen.** The work line starts its tour when it is half in view and pauses off screen. Each
   Services card's station plays its own action on hover or focus (the press seats a cartridge, the scan curtain
   falls, a tray stacks), and idles otherwise. The hour counter's drums roll from 000000 to the value on first view.
6. **Lists and tables.** The training topics and the step tables reveal row by row (40 ms stagger) as they enter.
   Switching steps crossfades the panel (200 ms) while the table rows re-enter.
7. **Interaction.** Buttons press 1 px with the arrow sliding 3 px. Links draw their underline from the left on hover.
   FAQ answers open by growing on a spring (height via `grid-template-rows`), the + turning into − by rotating 90°.
   Interest tiles fill their square on a 120 ms scale-in. The header gains its bottom rule by drawing it.
8. **Anchor jumps.** Smooth scroll with `--ease-in-out`, and the target section's rule redraws on arrival.

Reduced motion: every item above is off. Content appears in its final state, the film shows its poster, the
machines rest at a readable pose, numbers show their values, and scrolling is instant.

Budget: 60 fps at 1440 on this laptop and at 390 under 4× CPU throttle. Nothing shifts layout, and no animation
blocks reading or clicking. The art director checks each item live, frame by frame where it matters, before it ships.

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

**Hero** (two rows. Row 1: the label and h1 in columns 1 to 7, the lead, buttons and note in columns 8 to 12, their
bottom level with the h1's last baseline. Row 2: the film across all 12 columns. On mobile: label, h1, lead,
buttons, note, then the film.) At 1440 × 900 the h1, the buttons and the two fingertips are above the fold.
- Label: `AI TRAINING AND CONSULTING FOR TEAMS`
- h1: Your team has the AI tools. Let's make them pay off.
- Lead: We train your people to use Copilot, ChatGPT, Claude and Gemini on the reports, emails, spreadsheets and
  meetings they already deal with. Sessions use your own documents, and we keep coaching after launch.
- Buttons: "Get a plan for your team" (main), "How it works" (second).
- Under the buttons, in `--ink-3`: Online or on site. Half‑day workshops to multi‑week programmes. (Non-breaking
  hyphens, U+2011.) Under 480 px both buttons are full width.
- Row 2, the hands: Adam's hand (`public/media/adam-hand.webp`, 666 × 344, cut from the public-domain fresco) sits
  on the paper in columns 1 to 4, its forearm running off the left edge of the viewport. The film plate (`--film`,
  2:1, radius 3, no border) fills columns 5 to 12. Adam's index fingertip stops a small gap short of the plate's left
  edge (about 1.5 % of the plate's width), level with the robot's fingertip just inside it. The two tips line up at
  every width: place the image from the fingertip's position in the image (x 98 %, y 52 % of the PNG), not by eye.
- Under 640 px: the same side by side. Adam's hand takes about 38 % of the width and bleeds off the left edge, and the
  plate takes the rest as a 3:4 crop showing the robot hand reaching left.
- One mono caption row under the plate in `--ink-3`: `FIG. 1  ADAM'S HAND, MICHELANGELO, ABOUT 1512 · A ROBOT HAND,
  X-RAY` on the left; the note on the right. Alt text: Michelangelo's painted hand of Adam reaching toward an X-ray of
  a robot hand. The video is muted, looping, `playsinline`, poster first, paused off screen. Until the new film
  exists, show the empty dark plate with Adam's hand beside it.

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
