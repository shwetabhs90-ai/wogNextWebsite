# WogNext site: art direction (v2)

Owner's brief (2026-12-08): "it's like usual AI slop, let's make this clean and high conversion. Use anatomy and
hairline, see if radiograph-kit can make the hero. Futuristic, AI-native consultant group."

This file is the spec the executor builds to. The art director (the parent session) judges every build against it
by eye. When the build and this file disagree, this file wins until it is changed here.

v2 changes after an independent review (`docs/notes/neon-direction.md`): light page instead of dark, other type,
less lab decoration, two sections cut, copy rewritten, contact form that works without a mail app, darker grey
text for contrast.

## 1. The idea

**The lightbox.** Doctors read X-rays on a lightbox: dark film on a bright page. WogNext looks inside how a company
works and shows where AI pays, so the page is the bright sheet and the hero is the film: a real X-ray of a robot
hand wearing a ring. Röntgen's first X-ray (1895) was a hand with a ring; this is the same picture for the AI era.
The film is the only dark thing on the page. Everything else is paper, ink, and isometric line drawings that sit on
paper the way an engineer's sheet does. Red is the signal. It runs through the film, it fills the main button, and
it lights the one moving part of the counter drawing. Nothing else is red.

Why it converts: one plain promise, one main action repeated four times, a calculator that gives each visitor
their own number and carries it into the enquiry, and nothing that looks like a template.

## 2. Banned

Gradient text, purple or blue-violet, glow blobs, sparkle icons, emoji, icons in circles, glass cards, bento grids,
fade-up on scroll, stock photos, invented logos, testimonials or numbers, drop shadows. These words: unlock, empower,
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

- 4 px base: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128. Section padding 112 px desktop, 72 px mobile.
- Container 1240 px, 12 columns, 24 px gutter, 32 px side margin (20 px under 640px).
- Each section starts with a full-width `--rule` line and a mono label on it (`SERVICES`, no numbers).
- Vary the layout from section to section (see section 4). The same label-left, text-right split must not repeat
  in more than two sections.
- Corner radius 3 px everywhere. No pills. No shadows: plates are `--plate` with a 1 px `--rule` border.

### Motion

- UI transitions 180 ms, `cubic-bezier(0.2, 0, 0, 1)`. Buttons press 1 px down.
- What moves: the hero film, the hairline figures (they answer the pointer, and `play` walks them while on screen),
  the counter drums. Nothing animates on scroll.
- `prefers-reduced-motion`: the film shows its poster, figures rest, no smooth scrolling.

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

**Hero** (columns 1 to 7 copy, 8 to 12 the film; stacked on mobile with the film under the buttons). At 1440 × 900
and 1366 × 768 the h1, lead and buttons sit above the fold.
- Label: `AI TRAINING AND CONSULTING FOR TEAMS`
- h1: Your team has the AI tools. Let's make them pay off.
- Lead: We train your people to use Copilot, ChatGPT, Claude and Gemini on the reports, emails, spreadsheets and
  meetings they already deal with. Sessions use your own documents, and we keep coaching after launch.
- Buttons: "Get a plan for your team" (main), "How it works" (second).
- Under the buttons, in `--ink-3`: Online or on site. Half‑day workshops to multi‑week programmes. (Non-breaking
  hyphens, U+2011.) Under 480 px both buttons are full width.
- The film: a 4:5 `--film` plate, radius 3, no border. One mono caption under it in `--ink-3`: `FIG. 1  ROBOT HAND,
  X-RAY`. The video is muted, looping, `playsinline`, poster first, paused off screen. Until it exists, show the
  poster still from the film session, or the empty dark plate.

**Tools row** (one line between two rules): label `WE TRAIN ON`, then Microsoft 365 Copilot, ChatGPT, Claude,
Gemini, Power Automate in `--ink-2`, 17 px. Plain text, no logos.

**Services** (three plates side by side, one column on mobile; each plate has its hairline figure on top at 5:4,
then the name, one line, the list; under the plates, the training topics as a full-width block)
- h2: Three ways to work with us
- Lead: Start with one workshop, or bring us in to change how a whole department works.
- List items carry no full stop. The one-line description under each name does.
- Training (`FIG. 2`, `Keyboard`): Live, hands-on sessions people use the same day. List: Microsoft Copilot in
  Word, Excel, PowerPoint, Outlook and Teams / ChatGPT, Claude and Gemini for daily work / Prompt writing that gets
  reliable results / Tracks for managers, HR, finance, sales and operations
- Consulting (`FIG. 3`, `Loupe`): Advice on where AI is worth paying for, and where it isn't. List: AI readiness
  assessment / Use cases ranked by cost and impact / Tool and licence review / Policy, privacy and responsible-use
  guidelines
- Transformation (`FIG. 4`, `Settle`): From the first pilot team to the whole company. List: Workflow redesign and
  automation / Pilot teams and internal AI champions / Adoption tracking / Support after launch
- Figure areas have 24 px inside padding: no drawing comes closer than that to a plate edge at any width.
- Topics block. Mono label `WHAT WE TRAIN ON`, then a three-column list (one column on mobile), each item a row
  split by `--rule`. The first three carry a mono tag `MOST ASKED` in `--ink-3`: Microsoft 365 Copilot, Copilot in
  Excel, Copilot in Teams. Then ChatGPT, Claude, Gemini, Prompt writing, AI for data analysis, Meeting and email
  automation, Power Automate basics, AI for HR and recruiting, AI for sales and marketing, AI for supply chain and
  operations, AI for leaders, Responsible AI and data safety.

**How it works** (columns 1 to 5: the h2, then the four steps stacked as a numbered list (mono number, name, one
line, rows split by rules), then the button. Columns 6 to 12: the `Relay` figure, `FIG. 5`, its top level with the
h2. On mobile: h2, figure, steps, button.)
- h2: How an engagement runs
- 01 Discover. We look at your teams, tools and slowest processes.
- 02 Prioritise. You get a ranked list of where AI saves the most time and money.
- 03 Train and build. We run workshops, pilots and automations for the teams that gain most.
- 04 Sustain. We track who uses it, coach your champions and fix what isn't working.
- Main button under the steps: "Get a plan for your team".

**Savings** (controls and readout in columns 1 to 5, the counter figure in 6 to 12)
- h2: Work out what AI could save you
- Lead: Rough numbers for now. In a call we replace them with yours.
- Sliders: People who will use AI (5 to 500, step 5, start 25). Hours saved per person each week (1 to 6, step
  0.5, start 2). Cost of a working hour in ₹ (200 to 3,000, step 50, start 600).
- Readout, big mono numbers: HOURS FREED EACH YEAR, VALUE EACH YEAR (₹). Small under them: Based on 46 working
  weeks.
- Main button: "Get a plan with these numbers". It scrolls to Contact and writes the three slider values and the
  result into the message field (the visitor can edit it).
- The figure (`FIG. 6`, anatomy skill, light theme, Figure size): **a mechanical hour counter**. A cast tally
  counter on a small base, six number drums behind a window, a reset knob and a small rate dial. The drums roll to
  the yearly hours from the sliders, with a spring settle, from the same model as the readout
  (`46 × people × hours`). The drums are the one `--signal` part. Card per the skill: `Fig. 6` top left, `Hour
  counter` top right, the hint bottom left, the live ₹ value bottom right. Its tones must sit with the hairline
  figures: same paper, same ink, line weight close to `--hairline-stroke`.

**FAQ** (h2 left in columns 1 to 4, sticky; questions right in 5 to 12; `details` rows split by rules, a `+` that
turns to `−`)
- h2: Questions
- Do you only train on Copilot? No. Copilot is a core track. We also train on ChatGPT, Claude, Gemini and
  automation tools, whichever your company uses.
- Can sessions be built around our team? They can. We use your own documents, reports and workflows as examples,
  so people practise on real work.
- Do you work with non-technical staff? Most of the people we train don't write code. Sessions are built for them.
- Can you help after the training ends? We offer follow-up coaching, champion programmes and adoption tracking.

**Contact** (a plate in columns 1 to 8; the email address and a copy button in 9 to 12)
- h2: Tell us about your team
- Lead: Say what you want to change, and we'll reply with a suggested plan.
- Fields: Your name. Company. I'm interested in (AI training, AI consulting, AI transformation programme, Not sure
  yet). What would you like to improve?
- Three ways to send, side by side: "Send with Gmail" (main; opens `https://mail.google.com/mail/?view=cm` with
  to, subject and body filled), "Send with Outlook" (`https://outlook.office.com/mail/deeplink/compose` with the
  same), "Use my email app" (`mailto:`). All three build the same message from `EMAIL`. Under them, in `--ink-3`:
  Each button opens a ready email. Nothing is sent until you press send there.

**Footer**: `© 2026 WogNext` left, the email right, mono, between rules.

## 5. The drawings

- **Hairline** (`@lucasmarkes/hairline`, MIT): `Keyboard`, `Loupe`, `Settle`, `Relay`, light theme.
  `--hairline-plate: var(--plate)`, `--hairline-hi: #121417`, `--hairline-edge: #474C54`,
  `--hairline-mid: #A3A7AD`, `--hairline-lo: #DAD9D4`, `--hairline-stroke: 0.9`. `intensity` 0.5, `play` on. Each
  has a plain `label`.
- **Anatomy** (`~/.claude/skills/anatomy`): the hour counter only, built with `--light`. Start from
  `examples/dial-indicator` and `examples/desk-computer` (text in a face plane, clipped to a window). It passes the
  skill's line check (`line ends: 0`), the audit if it has round parts, and its 4× look.
- **Radiograph film**: made in its own session. Delivered as `hero.mp4` (H.264), `hero.webm` (VP9) and
  `hero-poster.jpg`, 1080 × 1350, under 3 MB each.
- Figure captions everywhere use one form: mono, `FIG. n` then the name, `--ink-3`.

## 6. Build

- Vite + React + plain CSS. One `tokens.css` holds every value in section 3; components use only tokens.
- `@unlocalhosted/react-plumber` as a dev dependency with its overlay, its rules set from these tokens.
  `npx plumber check` is clean before a build is shown.
- `wognext-static-site/` stays untouched until the owner approves the new site.
- Cloudflare Pages notes go in the new README: root directory `wognext-site`, `npm run build`, output `dist`.

## 7. The bar

A build is shown to the owner only after the art director has looked at it at 1440 × 900, 1024 and 390 wide, and
can answer yes to each:
- Would a design-literate visitor think a studio made this, not a template?
- Does the hero say what WogNext sells in five seconds, with one obvious next step, above the fold?
- Is every red on the page a signal, not decoration?
- Do the film, the line figures and the counter look like one family?
- Is there anything the owner would call slop? If so, it goes.

## 8. Needed from the owner (not blocking the build)

- The contact address is `enquiries@wognext.com` (the old site had `Enquires@`; fixed on the owner's word, 2026-12-08).
- Proof is what would lift conversion most, and none can be invented: trainer or founder names, a city or office,
  a phone or WhatsApp number, past clients who agree to be named, a sample workshop agenda, a starting price.
- A booking link (Cal.com or Calendly) would let "Get a plan for your team" go straight to a calendar.
- Questions buyers will ask that only WogNext can answer: NDAs and data handling (DPDP), batch sizes, cities for
  on-site sessions, prices.
- The independent review argued against the robot-hand hero (an AI cliché that may worry staff about
  replacement). We kept it because the brief asked for futuristic and AI-native. The owner sees stills before any
  render and can stop it there.
