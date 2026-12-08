# WogNext site: art direction

Owner's brief (2026-12-08): "it's like usual AI slop, let's make this clean and high conversion. Use anatomy and
hairline, see if radiograph-kit can make the hero. Futuristic, AI-native consultant group."

This file is the spec the executor builds to. The art director (the parent session) judges every build against it
by eye. When the build and this file disagree, this file wins until it is changed here.

## 1. The idea

**The lab sheet.** WogNext looks inside how a company works and shows where AI pays. The page reads like a sheet
from an imaging lab: black film, fine hairlines, mono labels and readouts, and one red signal. The hero is a real
X-ray film of a robot hand. Röntgen's first X-ray (1895) was a hand wearing a ring; ours is a robot hand wearing a
ring, the same picture for the AI era. The red in the film is the signal running to the fingers, and it is the
only red on the page apart from the main button.

Why it converts: one plain promise, one main action repeated four times, a calculator that gives each visitor
their own number, and nothing that reads as a template.

## 2. What is banned

Gradient text. Purple or blue-violet anything. Glow blobs and orbs. Sparkle icons, robot emoji, any emoji. Icons
in circles. Glass cards. Bento grids. A fade-up on every block as it scrolls in. Stock photos. Invented client
logos, testimonials or stats. Words: unlock, empower, supercharge, seamless, cutting-edge, leverage, journey,
revolutionise, "in today's fast-paced world". Em dashes in page copy. Centred body text. Drop shadows for depth
(depth comes from hairlines and the drawings).

## 3. Foundations

### Colour (dark only; the film is dark)

| Token | Value | Use |
|---|---|---|
| `--film` | `#08090B` | page |
| `--plate` | `#0D0F12` | raised plates (figure cards, form) |
| `--rule` | `rgba(232,235,238,0.09)` | hairlines, grid |
| `--rule-strong` | `rgba(232,235,238,0.20)` | input borders, secondary button |
| `--ink` | `#E8EBEE` | headings, key text |
| `--ink-2` | `#A2A8AF` | body |
| `--ink-3` | `#6A7179` | labels, captions |
| `--signal` | `#FF5A36` | the one red: main button, live dot, film signal. Re-sample from the rendered film and match it |
| `--signal-ink` | `#0A0B0D` | text on red (contrast about 6:1) |

Red appears only on: the main button, the "most asked" dots, the live dot in the hero plate label, and inside the
film and the counter figure's lit part. Never on headings, borders or backgrounds.

### Type

Geist Variable and Geist Mono Variable, self-hosted through `@fontsource-variable/geist` and
`@fontsource-variable/geist-mono`. No Google Fonts request.

| Role | Size | Weight | Tracking | Line |
|---|---|---|---|---|
| Display (h1) | `clamp(44px, 6vw, 84px)` | 500 | -0.035em | 0.98 |
| h2 | `clamp(32px, 3.4vw, 50px)` | 500 | -0.025em | 1.04 |
| h3 | 19px | 500 | -0.01em | 1.3 |
| Body | 17px (16px under 640px) | 400 | 0 | 1.55, max 60ch |
| Label (mono) | 11.5px uppercase | 450 | 0.08em | 1.2 |
| Readout (mono) | 13px, `tabular-nums` | 450 | 0 | 1.3 |

### Space, grid, shape

- 4 px base: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128. Section padding 128 px desktop, 80 px mobile.
- Container 1280 px, 12 columns, 24 px gutter, 32 px outer margin (20 px under 640px).
- The container's two outer edges carry a 1 px `--rule` line from top to bottom of the page, like the edges of a
  sheet. Every section starts with a full-width `--rule` line with a short tick (8 px) where it meets each edge.
- Section head: a mono label in columns 1 to 3 (`01 / WHERE THE HOURS GO`), the h2 and lead in columns 4 to 12.
  Content sits in columns 4 to 12 unless a figure needs the full width.
- Corner radius 3 px everywhere (buttons, inputs, plates). No pills.
- No shadows. Plates are `--plate` with a 1 px `--rule` border.

### Motion

- UI transitions 180 ms, `cubic-bezier(0.2, 0, 0, 1)`. Buttons press 1 px down.
- What moves on the page: the hero film, the hairline figures (they answer the pointer and walk themselves with
  `play` while on screen), the counter figure. Nothing else animates on scroll.
- `prefers-reduced-motion`: the film shows its poster frame, figures rest, no smooth scrolling.

### Controls

- Main button: `--signal` fill, `--signal-ink` text, Geist 15 px / 500, height 48, padding 0 20, an arrow that
  moves 2 px right on hover, fill lightens about 6 % on hover, focus ring 2 px `--ink` offset 2.
- Second button: transparent, 1 px `--rule-strong` border, `--ink` text; border goes to `--ink-2` on hover.
- Inputs: height 48, `--plate` fill, 1 px `--rule-strong` border, `--ink` text, focus border `--ink-2` plus focus
  ring. Labels are mono labels above the field.
- Range sliders: 2 px track in `--rule-strong`, filled part `--ink`, a 14 px square thumb in `--ink`. Value
  readout in mono to the right of the label.

## 4. Page, in order

Copy is final unless marked. It has been through the declauding pass.

**Header** (sticky; transparent at the top, `--film` with a bottom `--rule` after 8 px of scroll): wordmark
`WogNext` (Geist 600, 18 px, with a 6 px `--signal` square before it), links Services, How it works, Savings, FAQ,
main button "Book a call". Under 900 px the links fold away and only the button stays.

**Hero** (columns 1 to 6 copy, 7 to 12 the plate; stacked on mobile, plate under the buttons)
- Label: `AI TRAINING AND CONSULTING FOR TEAMS`
- h1: Your team has the AI tools. Let's make them pay off.
- Lead: We find the work that eats your team's week, then train people to hand it to Copilot, ChatGPT, Claude and
  Gemini. Hands-on sessions on your own documents, and support after launch.
- Buttons: "Book a call" (main), "How it works" (second).
- Under the buttons, mono label: `ONLINE OR ON SITE · HALF-DAY WORKSHOPS TO MULTI-WEEK PROGRAMMES`
- The plate: 4:5, `--plate`, 1 px `--rule` border, crop marks (10 px L-shapes) at the four corners outside it.
  Above it, mono: `FIG. 0` left, `ROBOT HAND, X-RAY` right. Below it, mono: a red live dot and `SIGNAL` left while
  the red runs in the film, the film's real time (`00:04.2`) right. Inside: the X-ray film, muted, looping,
  `playsinline`, poster frame first, paused when off screen. Until the film exists, the poster still from the
  film session, or an empty plate with the labels.

**Tools strip** (a single row between two rules): label `WE TRAIN ON THE TOOLS YOU ALREADY PAY FOR`, then
Microsoft 365 Copilot · ChatGPT · Claude · Gemini · Power Automate in `--ink-2` Geist 17 px. Plain text, no logos.

**01 / Where the hours go**
- h2: Where teams gain first
- Lead: Most of the gain is in plain work people repeat every week. That is where we start.
- A four-row readout table, rows split by `--rule`, left in `--ink-2`, right in mono `--ink`:
  Reports, emails and meeting notes / HOURS BACK EACH WEEK · Repetitive manual workflows / AUTOMATED · Licences
  nobody opens / IN DAILY USE · Teams unsure where to start / A PLAN FOR EACH ROLE

**02 / Services** (three plates side by side, one column on mobile; each has a hairline figure on top at 5:4,
then the title, one line, the list)
- h2: Three ways to work with us
- Lead: Start with one workshop, or bring us in to change how a whole department works. Everything is built
  around your people and your processes.
- Training (figure `Keyboard`): Live, hands-on sessions people use the same day. Microsoft Copilot in Word,
  Excel, PowerPoint, Outlook and Teams · ChatGPT, Claude and Gemini for daily work · Prompts that give reliable
  results · Tracks for managers, HR, finance, sales and operations
- Consulting (figure `Loupe`): Plain advice on where AI is worth your money. AI readiness and opportunity
  assessment · Use cases ranked by cost and impact · Tool choice and licence review · Policy, privacy and
  responsible-use guidelines
- Transformation (figure `Settle`): One programme from the first pilot to company-wide use. Workflow redesign and
  automation · Pilot teams and internal AI champions · Adoption tracking and measures of success · Support after
  launch

**03 / How it works** (figure `Relay` full width above the steps; four columns, two on tablet, one on mobile)
- h2: How an engagement runs
- Lead: A short path that shows value early and keeps it going.
- 01 Discover: We map your teams, tools and slowest processes in a short assessment.
- 02 Prioritise: You get a ranked list of AI opportunities with the time and cost each one saves.
- 03 Train and build: Workshops, pilots and automations go to the teams that gain the most.
- 04 Sustain: We track adoption, coach your champions and keep improving the results.
- Main button under the steps: "Book a call"

**04 / Savings** (the anatomy figure on the right, controls on the left)
- h2: What AI could give back to your team
- Lead: Move the sliders for a rough yearly figure. A real assessment replaces these guesses with your own numbers.
- Sliders: People who will use AI (5 to 500, step 5, start 25) · Hours saved per person each week (1 to 10,
  step 0.5, start 3) · Cost of a working hour, ₹ (200 to 3,000, step 50, start 600).
- Readout: WORKING HOURS FREED EACH YEAR (big, mono) · VALUE EACH YEAR (₹, big, mono) · small: Based on 46 working
  weeks. This is an estimate.
- Main button: "Get your real number"
- The figure (anatomy skill, Figure size): **a mechanical hour counter**, a cast tally counter on a small base,
  six number drums behind a window, a reset knob and a small rate dial. The drums roll to the yearly hours from the
  sliders (same model as the readout, `46 × people × hours`), with a spring settle. The drums are the one lit
  part. Card framing per the skill: `Fig. 4` top left, `Hour counter` top right, hint bottom left, live ₹ value
  bottom right.

**05 / Training** (two columns of a mono-numbered list, not chips)
- h2: What we train on
- Lead: Online or on site, from half-day workshops to multi-week programmes, built around the tools your company
  already pays for.
- First three marked with a red dot and the label `MOST ASKED`: Microsoft 365 Copilot, Copilot in Excel, Copilot
  in Teams. Then: ChatGPT, Claude, Gemini, Prompt writing, AI for data analysis, Meeting and email automation,
  Power Automate basics, AI for HR and recruiting, AI for sales and marketing, AI for supply chain and operations,
  AI for leaders, Responsible AI and data safety.

**06 / Who it's for** (2 × 2, each cell split by rules)
- h2: Who we work with
- Leadership teams: Learn what AI can and can't do, and set a strategy you can keep.
- Business teams: HR, finance, sales, operations and support learn AI workflows for their own tasks.
- IT and digital teams: Plan rollout, governance and licence use for Copilot and other tools.
- Whole companies: Training for everyone, with champions in every department.

**07 / FAQ** (`details`, a `+` that turns to `−`, rows split by rules)
- Do you only train on Copilot? No. Copilot is a core track. We also train on ChatGPT, Claude, Gemini and
  automation tools, whichever your company uses.
- Can sessions be built around our team? Yes. We use your own documents, reports and workflows as examples, so
  people practise on real work.
- Do you work with non-technical staff? Yes. Most of the people we train are business users who don't code.
- Can you help after the training ends? Yes. We offer follow-up coaching, champion programmes and adoption
  tracking.

**08 / Contact** (form on a plate, columns 4 to 9; email address beside it with a copy button)
- h2: Tell us what your team needs
- Lead: A few details are enough. We reply with a suggested plan.
- Fields: Your name · Work email · Company · I'm interested in (AI training, AI consulting, AI transformation
  programme, Not sure yet) · What would you like to improve?
- Button: "Send enquiry". Under it, small: The button opens your email app with the message ready to send.
- Behaviour as today: builds a `mailto:` to the address in `EMAIL`.

**Footer**: `© 2026 WogNext` left, the email right, mono, between rules.

## 5. The drawings

- **Hairline** (`@lucasmarkes/hairline`, MIT): `Keyboard`, `Loupe`, `Settle`, `Relay`. Theme them with the
  page: `--hairline-plate: var(--plate)`, `--hairline-hi: #E8EBEE`, `--hairline-edge: #9AA1A8`,
  `--hairline-mid: #4A5058`, `--hairline-lo: #22262B`, `--hairline-stroke: 0.9`. `intensity` 0.5, `play` on.
  Each gets a plain `label`.
- **Anatomy** (the skill at `~/.claude/skills/anatomy`): the hour counter only. Start from its
  `examples/dial-indicator` and `examples/desk-computer` (text in a face plane, clipped to a window). It must pass
  the skill's own checks (`--audit` if it has round parts, the line check to `line ends: 0`) and its 4× look.
- **Radiograph film**: made in its own session, see the film brief. Delivered as `hero.mp4` (H.264), `hero.webm`
  (VP9 or AV1) and `hero-poster.jpg`, 1080 × 1350, under 3 MB each.

## 6. Build

- Vite + React + plain CSS. One `tokens.css` holding every value in section 3; components use only tokens.
- `@unlocalhosted/react-plumber` installed as a dev dependency with its overlay, its rules set from these tokens
  (`npx plumber init`, then `npx plumber install --overlay --write`). `npx plumber check` must be clean before a
  build is shown.
- The old `wognext-static-site/` stays untouched until the owner approves the new site.
- Cloudflare Pages notes go in the new README: root directory, `npm run build`, output `dist`.

## 7. The bar

A build is shown to the owner only after the art director has looked at it at 1440 × 900, 1024 and 390 wide, and
can answer yes to each:
- Would a design-literate visitor think a studio made this, not a template?
- Does the hero say what WogNext sells in five seconds, with one obvious next step?
- Is every red on the page a signal, not decoration?
- Does every hairline end on something, and does every block sit on the grid?
- Is there anything here that the owner would call slop? If so, it goes.

## 8. Open questions for the owner (not blocking)

- The contact address is spelled `Enquires@wognext.com`. Kept as is; confirm it isn't meant to be `enquiries@`.
- No prices, client names or results exist in the old site, so none are on the new one. Real ones would lift
  conversion more than anything else on this page.
