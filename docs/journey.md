# Journey

## Chapter 1: from AI slop to a site that shows the work (2026-12-08)

### The itch
The owner opened the old WogNext site and said: "it's like usual AI slop, let's make this clean and high
conversion". It was a plain React page from a CDN with a serif headline, a rocket icon, chips and a slider
calculator. The words were fine. The look could have been any AI agency.

### How we went at it
The parent session became the art director, as the owner asked: it writes the spec (`docs/DIRECTION.md`), judges
every build by eye, and sends corrections. Executor sessions build: one for the site, one for the hero X-ray film,
and later one for the work line machine.

### First direction, and the review that turned it
v1 was a dark imaging-lab sheet: black film, Geist, mono labels, crop marks. An independent reviewer (Gemini 4 Neon,
`docs/notes/neon-direction.md`) called it "2025/26 anti-slop AI slop": the default look a model reaches for once
purple gradients are banned. That was fair. v2 flipped it into a lightbox. The page is bright paper, and the hero
X-ray of a robot hand is the only dark thing on it. The type is Instrument Sans with IBM Plex Mono, two thin
sections were cut, and the copy was rewritten. The contact form also got Gmail and Outlook buttons, because a
`mailto:` link alone fails on office machines with no mail app set up. We kept the robot-hand hero against the
reviewer's advice, because the brief asked for futuristic and AI-native. The owner sees stills before any render.

### Small fixes along the way
- The contact address was spelled `Enquires@wognext.com`. It is now `enquiries@wognext.com`, on the owner's word.
- React Plumber's post-edit hook never reached the agent. It was written into the subfolder's `.claude/`, which a
  session at the repo root doesn't load, and it exits 1, which Claude Code shows only to the user. A root hook now
  runs the same check and exits 2. The fix in Plumber itself runs in its own session.

### The second itch: "too simplistic"
After the first build, the owner said the drawings were "semantically right but too simplistic". How it works was
"too underdeveloped to even communicate anything", and "the site is an extension of what we do".

The system behind it: the drawings came from a library and stood for a word (a keyboard means training, a loupe
means consulting), so they decorated the copy instead of showing the work. How it works was four lines of
generic text with nothing tangible in it.

What we chose: one machine, **the work line**, built with the anatomy skill. An example team's week rides a belt
as six real objects: a report stack, envelopes, a spreadsheet, a notepad, an invoice, a folder. Each object is as
tall as its hours a week. A scan arch measures them, a rack ranks them, a press fits the right AI tool, and a
counter adds up the hours that come back. The step tabs drive it, and each step says what WogNext does and what
the client gets. The Services cards show its stations, and the hairline drawings were retired.

### Media hooks
- Before and after of the hero: the old site (`wognext-static-site/`) next to the new fold (`docs/shots/`).
- The work line running through its four steps, as a screen recording once it's built.
- The X-ray film of the robot hand.

### The hero becomes two hands
The owner's idea, in their words: "human hand and like joining this kind of xray hand like the ancient old painting
kind of thing". The painting is Michelangelo's Creation of Adam. A Greek marble hand came first, but after about 50
searches no ancient reaching hand had a scan licensed for commercial use. The closest real ones were clenched fists,
unlicensed or non-commercial, and one "classical" scan turned out to be AI-made. Then the owner pointed at the anatomy
skill's logo: "not these but hands like in this anatomy logo". That's Adam's painted hand, cut out of the fresco.

What we chose: Adam's painted hand lies on the page, and the X-rayed robot hand reaches for it from inside the dark
film. The fingertips nearly touch across the film's edge. We downloaded the public-domain fresco from Wikimedia
Commons (checksums matched), cut the hand out ourselves (`art/scripts/cut-adam-hand.py`), and checked the edges on red
at 2×: the plaster fringe removed, Michelangelo's contour line kept, the plaster between the fingers cleared.

### The art director stops taking reports on trust
The owner: "really looking at things empirically instead of just accepting the code; you are the final person who is
responsible". A live audit at three widths found seven faults that "all clean" reports had missed: two red buttons on
one screen, a menu that snapped open, a copy button that failed silently, focus left behind after the calculator
handoff, stale copy, half-width tables, and 590 KB of drawing data loaded before the hero. All were fixed, and the
fixes were checked live. One left: the menu waits about 130 ms before it grows. The checking routine is now part of
the bar in `docs/DIRECTION.md`.

### The hero, rebuilt three times in one evening
The owner's words, in order: the black film plate on the light page and the stacked layout ("who is so dumbfuck to
suggest this layout"); then "where is the motion on the site"; then "the motion you have added is ass, it has no
rhythm"; then "the hero section should feel like an event, like humanity meeting its next evolution"; then "why is
this hand looks so bad, add some good shader"; then "the xray hand doesn't look properly rigged".

The system behind all of it: the art director judged pieces (a fingertip, a pose, a zoom) inside a frame that was
never questioned. The dark plate, the text-then-picture stack and a list of unrelated effects all came from that.
What replaced it:
- **One sheet, no box.** The X-ray now prints as ink on the page's paper, with a white-ground video under
  `mix-blend-mode: multiply`. A plain encode decodes the paper as 253, which shows as a box; the film session's
  encode holds it at exactly 255.
- **One composition.** The headline is centred; the two hands span the viewport and meet at its exact centre; the
  call to action sits below.
- **An event.** The storyboard (`docs/HERO-STORYBOARD.md`): the human finger lifts first, the machine's red signal
  answers, a spark fires at the gap, and the payoff lands where the eye already is: "pay off" underlines itself,
  "+50 hours a week" counts up, and the button answers.
- **A motion grammar.** One 125 ms beat for every timing on the page, and each section moves only as its content
  means (the machines run, the hours count, the steps tick in order). Generic reveals were deleted.
- **Adam as an engraving.** A WebGL shader turns the painted hand into copperplate lines that bend with the form and
  turn under the pointer. The low-resolution full-fresco arm merged the fingers into a lump with holes, so the arm
  is now a composite: the sharp hand from the close crop registered onto the long arm (IoU 0.896), tone-matched
  and crossfaded (`art/scripts/compose-adam-arm.py`).
- **A real hand for the machine.** The robot hand was re-rigged against God's hand cut from the same fresco: spread
  knuckles, metacarpals, real phalanx proportions, curls that increase toward the tip, and a visible thumb. No moving
  part touches another at rest or at the reach.

### Media hooks
- The hero storyboard as a frame strip (`docs/shots/hero-story/open-1440-strip.png`), before and after the beat.
- Adam's hand: photo cut-out, then engraving (`docs/shots/adam-engrave-test.png`, `docs/shots/hero-story/`).
- The robot hand beside God's hand (`film/out/check/hand-vs-reference-0000.jpg`).

### The end of the page answers the hero
The itch, in the owner's words: "after constant telling, you haven't done anything with footer and form at bottom".
A spacing pass had already gone in, and the end of the page was still a generic web form on a plate with a footer
under it. The system behind it: the end was laid out as separate parts (an FAQ, a form, a footer) and never tied
back to the story the hero starts. In the hero the fingertips never touch. Nothing later in the page closed that
gap.

What changed:
- **Close the gap.** A new band between the FAQ and Contact shows the two fingertips close up, Adam's engraving
  from the left and the X-ray from the right. As you scroll, they close: when the band enters, the tips are three
  hero gaps apart, and they touch exactly when the band's middle reaches the middle of the screen. A 6 px red
  point lights where they meet. Scrolling back opens the gap again. It's the only place on the page where they
  touch. The close-ups are baked by `scripts/tips-bake.py`, which runs the hero's engraving bake at the close-up's
  own size so the lines stay 3 px apart. The X-ray is multiplied onto the paper.
- **The brief.** The form is now printed on the paper: a double hairline frame, a top row reading BRIEF Nº 001 ·
  WOGNEXT with today's date from the visitor's clock, fields numbered 01 to 04, writing lines in place of boxes,
  ruled lines for the message, and printed tick boxes that draw an ink tick. Gmail is the one red button; Outlook
  and the mail app are text links on the same line.
- **The footer** starts after half as much again as the usual space between sections, so it reads as the last
  page.

The art director's review sent the band's pictures back: "blown up past their sources". Adam's baked engraving
had been enlarged until its lines turned to grainy mush, and the X-ray was an enlarged crop of the poster. The cause
was taking pictures made for the hero and scaling them up for a close-up. Adam is now engraved live by the hero's
own program at the band's size (the executor moved it into a shared module, `src/figures/engrave.ts`), so his lines
are always a few CSS px apart and drawn at the screen's full resolution. He's drawn about 1.4x his hero size, not
2.2x. The X-ray is a crop of the film's full 2700 px render frame (made by the film session), stored at 2.5x the
size it shows. Close crop of the touch at 2x: `docs/shots/end/touch-2x-1440.png`.

Proof: shots at 1440 and 390 in `docs/shots/end/` (sheets: `sheet-band-*.png`, `sheet-brief-footer-*.png`). The
scroll-linked close was measured in Chrome (0.02 entering, 1.00 at the centre) and with the script fallback forced
(0.01, 0.50 halfway, 1.00). Reduced motion shows the tips touching. No sideways scroll at 390.

### Media hooks
- The band at three scroll positions (`docs/shots/end/sheet-band-1440.png`), or a short scroll capture of the close.
- The brief empty, then filled with ticks (`docs/shots/end/sheet-brief-footer-1440.png`).

### The editor's pass: looking instead of reading reports (2026-12-09)

**The itch:** the owner, after the left hand turned to "a blob of pixels": "act like an editor and empirically check
the quality, you aren't doing a good job at all".

**How we found it:** every section captured at 1440 and 390 on the real GPU, close-ups at 100 %, and each control
driven by hand. The worst defect was in the hero. Adam's engraving used straight lines at fixed angles, so it showed
tone but not shape, and the fingers filled with black.

**The system behind it:** the engraving was judged by its numbers (line width, contrast) and at full-page size, where
it passes. Nobody looked at the fingers at 100 %. One hook also waited for an element to be wholly on screen, so on a
phone the hour counter read zeros while you were looking at it.

**What we chose:** lines that follow the form, as a copperplate engraver cuts them: rings across the arm that bend
into each finger, from a geodesic distance field baked once. A prototype proved the look before the brief went out.
The rest is ranked in `docs/EDIT-1.md`.

**Proof so far:** before and after at 100 %: `docs/notes/edit-1/engrave-now-hand.png` and
`docs/notes/edit-1/engrave-flow-ref-hand.png`. The calculator checked by hand (120 people × 2 h × 46 weeks = 11,040 h).

### Media hooks
- Adam's hand before and after, side by side at 100 % (the two pictures above).

### The link preview shows the meeting (2026-12-09)

**The itch:** the owner: "create og:image and og:video for the platform". A shared link showed no picture.

**How we made it:** both come from the page itself, not a redraw. A small style sheet turns the hero into a poster (no
nav, no button, no small print, the payoff a step larger so it reads at a feed's 600 × 315). The picture holds the
film on the frame where the red reaches the fingertip, at 2400 × 1260, halved to 1200 × 630. The video is the hero's
own opening, 7 seconds from the engraving to the met state, captured at 2× on the GPU.

**What we tried:** a plain screen capture of Chrome dropped frames, up to 800 ms right at contact, while the page itself
ran smoothly. So the page runs 16 times slower while it's captured: its clock, timers, CSS animations and film. Each
captured frame is then put back at its true time. One catch: Chrome's animation-rate switch also slows the frame
times the canvas reads, so the page's clock had to follow that same timeline, or the hands were slowed twice.

**What it found:** on the live site the film can't seek. Cloudflare answered a range request with the whole file, so
the machine's answer started from the film's beginning and contact landed about a second late. The local build seeks
fine, and the capture is from it.

**Proof:** `scripts/og-image.mjs` and `scripts/og-video.mjs`; the 2× master is `art/og/og-image@2x.png`. The video has
210 frames and none repeats the one before. Contact lands at 4.50 s, as in the storyboard.

### Media hooks
- The poster beside its feed-size copy; the video's frame strip.

### The page gets lighter (2026-12-09)

**The itch:** the owner: "find the best possible way to make the site lightweight, 11 MB is too much".

**How we found what to cut:** a script that opens the page at 1440 and 390 and counts what a visitor downloads,
first without scrolling and then scrolled to the end. Before: 2,121 KB on the first screen at 1440, 1,110 KB on a
phone. The film was most of it: a 1,442 KB file at 2160 px wide, while the film's box is 787 CSS px wide on a 1440
screen (1,575 device pixels at 2x) and 320 on a phone.

**The system behind it:** the film was made once, at the largest size, in the codec every browser had in 2015, and
every screen got that one file.

**What we tried:** AV1, HEVC and tighter VP9, each at several qualities, compared at 3x zoom on the metal and the red
tendon. AV1 is about a third the size of the VP9 file at the same look, but its encoder smooths away the film's tiny
white specks until its noise filter is switched off. HEVC is smaller still at first, but it drops specks too, so it
gets more bits and serves only as Safari's fallback. Trimming the fonts to the glyphs used saves 22 KB, but it breaks
the first time the copy gains an accented letter, and keeping Latin-1 saves only 4 KB, so the fonts stay.

**The fix:** the film comes in two widths, 1280 for phones and 2160 for everything else, as AV1 (133 and 427 KB),
with HEVC for Safari without an AV1 decoder and one 1280 px H.264 for older browsers. The services drawings load on
the first scroll instead of with the film. Hashed files are cached for a year. The cut-outs the engraving bakes from
moved out of the public folder, and images nothing used are gone. The hero's mask is stored at half size (49 KB to
13 KB, a 3 of 255 difference once the shader smooths it), and phones get the engraving textures at half size (199 KB
to 97 KB).

**What we got wrong first:** the first version picked the smallest file that covered the film on screen: 640 px on a
phone, 1600 on a 1440 laptop. Those files lost the red. Video keeps colour at half its width, and the signal wires
are a pixel or two wide, so the 640 kept 61 % of the wires' red (the old phone file kept 87 %). We found it only by
zooming into the wires of each candidate beside the uncompressed frame; the first side-by-side looked fine and we
put the thinner red down to the two pauses landing a few frames apart. The rule now: a file about twice as wide as
the film is drawn, and a larger file at a lower quality rather than a small one at a high quality.

**Proof:** with the 13edf92 files live, 1440 already fell to 1,081 KB on the first screen (from 2,121). With the
two-width film, the mask and the phone textures, a local build measures 849 KB at 1440 and 448 KB on a 390 phone,
plus Cloudflare's own 27 KB live; the whole page is about 1.06 MB and 0.66 MB. On the wires the red is 93 % on the
phone (old file 87 %) and 90 % at 1440 (old 94 %). The one visible trade: at 1440 the tiny white specks in the motors
are thinner than in the old 1.4 MB file.

### Media hooks
- The 100% comparison sheets, old film beside new at 1440 and on a phone; the before/after download table.

### The end of the page answers your hand (2026-12-09)

**The itch:** the owner asked for micro-interactions, and neon's audit (`docs/notes/neon-micro.md`) found that the
end of the page felt flat until clicked. Its sharpest case: on a phone the calculator's red trace played below the
fold, so the proof that your numbers carried over was never seen.

**What changed:** nine small moves, each on the beat and each still under reduced motion (`docs/MICRO.md`, the
ending's items).
- The brief: the trace waits until the writing lines are half in view; an empty first send draws line 01 in red
  and puts the cursor there without blocking anything; the focus line draws from the left; filled numbers stay ink;
  "Copy address" draws a pen tick in a fixed width; the boxes press; the sent note fades; the message grows a rule
  at a time.
- The FAQ: rows darken and their + grows under the pointer, press when clicked, and an open row keeps an ink rule
  while its answer fades in.
- The header: the phone menu closes on Escape (focus back on Menu), an outside tap or a scroll; the link for the
  section being read is underlined.
- The footer: "Back to top" lifts its arrow; the wordmarks press.

**How we know:** each item shot before (a build of the commit before) and after, at 1440 and 390, with CSS motion
slowed where a frame could miss it: `docs/shots/micro/{b1,b2,b3,b4,b5,q1,h1,h2,f1}-sheet.png`. Moves under 3 px
are measured in the frames (the arrow rises 3.0 px, the wordmarks and boxes press 1 px).

**Dead ends:** the menu at first closed the moment it opened. The panel grows inside the sticky header and the
browser scrolls the page to hold it still, which read as the reader scrolling; the header's own growth is now
taken off. And one commit (fd6f91e) was staged from files read just before another session's icon commit landed,
so it undid that work for one commit; 44d3b91 put it back.

### Media hooks
- The B1 sheet's phone rows: the trace finishing off-screen before, playing in view after.

### The page as paper, a missing sheet, and small things for the curious (2026-12-09)

**The itch:** the owner asked neon for easter eggs "and such"; the art director kept the ones that mean
something to a buyer (`docs/EGGS.md`). The biggest is plain utility: buyers save vendor pages as PDFs to
forward to whoever signs, and the page printed as 12 sheets of blank pin space, empty figure frames and one
How-it-works step.

**What changed:**
- Print (A1): an A4 stylesheet and print-only stand-ins. The hero prints as a poster with the still hands,
  all four steps print with both tables, the visitor's own calculator figures print as a ruled table, every
  FAQ answer is open, and the brief starts a page as a blank form with the address.
- 404 (A3): an unknown address gets "FIG. 404 · Missing sheet" on the site's paper, with no script.
- The brief (EE4) is numbered per visitor and stamped "Drafted" when sent; coming back turns a fresh sheet.
- A console plate (A4) and a colophon comment at the top of the page source (EE9), with no tool names.
- On 22 Dec and 1 Nov (EE8) the colophon gains one line about the hero's two sources.
- The share picture and clip were re-rendered from the final hero; the picture is now a 135 KB JPEG.

**Dead ends:** the brief's ruled lines printed as two grey smears. Chrome prints a textarea as its own
control, and a repeating gradient turns to smears in the PDF, so on paper the lines are five real hairlines.
Redefining spacing tokens for print confused the design checker, so print now sets the spacing directly.

**Proof:** `docs/shots/print/wognext-a4.pdf` (Chrome's print to PDF, every page looked at),
`docs/shots/eggs/` (404, the brief's stamp, the anniversary line, the console plate), `docs/shots/og/`.
The 404 was checked on a build served by wrangler: / 200, unknown paths 404 with this page.

### Media hooks
- The PDF's page sheet beside the old print; the 404 at 1440 and 390.

### The figures become plate marks in the paper (2026-12-09)

**The itch:** the owner: "instead of making these things look like cards, wouldn't a paper-like texture make more
sense?" Every FIG. sat in an off-white box with a hairline border, the look of a UI card, while the figures
themselves are engravings.

**The system behind it:** the figure frame was a box (a fill and a border), and only the hero had paper grain,
drawn by its own canvas. So the hero looked like paper and every other section looked like a screen.

**What changed:**
- The whole page now has the hero's paper grain: one 6.3 KB tile (`scripts/paper-grain.py`) laid over the page,
  the header and the hero. The hero canvas reads the same file and draws grain only where the contact wave bends
  the page, so inside the wave it replaces the page's grain instead of doubling it.
- Every figure frame is a plate mark, set once in the shared `.plate` rule: a darker line top and left, a lighter
  one bottom and right, a soft inner bevel lit from the top-left, and smoother paper inside, about 2 % lighter,
  with no fill box or border. The service cards' text now sits on the paper below their plate. The 404 page has
  the same plate, and the X-ray negative inverts it with the other colours.

**Dead end:** the first tile kept the hero's long fibres, about 80 px each. In a 160 px tile they repeat twice
across, and the repeat showed as a pattern. Shorter fibres, about 12 px, hide it.

**Proof:** `docs/shots/plate/` (each figure at 1440 and 390, edge crops at DPR 1 and 2, the hero running into
Services, the negative, a service on hover), `docs/shots/hero-story/plate-grain-1440-c1000.png` (the wave
over the grain). Download weight, measured on local builds with Chrome and no cache: +7.7 KB at both widths.

**Second round, from neon's independent review** (`docs/notes/neon-plate.md`): the first plate was soft and its
paper warm, a step toward "antiquarian stationery" when the brand is an AI consultancy. Now the grain is cool and
the same in every direction (a 9.8 KB alpha tile, set by an opacity token so the negative can make it light). The
bevel is sharp and shallow, and the well is pressed paper a shade darker than the sheet, so the machines' white
tops lift off it. Captions moved out onto the paper around the impression, like an intaglio plate's margins. In
print the plate is a 0.5 pt hairline. Neon also caught that the figures' through-holes and edge fades were filled
with the old card white; they now use the well. It went first to the 404 and Services, then to every figure through
one shared rule. On the caliper the well's veil was painted over the "+50 hours back" and greyed it out; the
payoff now sits above it, and on phones it stays inside the drawing instead of dropping onto the open paper. The
caliper's drawing keeps a fixed ratio, and once the padding moved onto it, it widened the figure 27 px past its
card at every width; it is now allowed to shrink. Proof: `docs/shots/plate/proto/` and `docs/shots/plate/dpr1/` (every section at 1440 on
a 1x screen, with corner crops: all four edges read).

### Media hooks
- The savings figure before and after: the card, then the plate mark. The edge crop at 1x.

## Open gaps
- Proof that only WogNext can supply: trainer names, a city, a phone number, named clients, a sample agenda, prices.
- A booking link, so "Get a plan for your team" can go straight to a calendar.
- Answers to the buyer questions only WogNext can give: NDAs and data handling (DPDP), batch sizes, on-site cities.
- The example team in How it works uses illustrative numbers. Real ones from a client would be stronger.
- Adam's engraving still uses straight lines on the live page; the form-following version is briefed (EDIT-1, item 1).
- The hero film is not rendered yet. It's re-rigged, the stills are with the owner, and the render waits for their OK.
- Cloudflare adds 27 KB of its own scripts to every page (bot detection and analytics), a setting in the account.
- The film now answers range requests (206) live, but no one has played the hero in real Safari yet (iPhone or Mac).

## Shipped · 2026-W50
- The new site is live at https://wognext.unlocalhosted.com (2026-12-09, HEAD 1cf5734). It has the visitor-driven
  hero (scroll, drag or Enter closes the gap), the caliper that pays back where the eye is, the micro-interactions, the
  icon set and mark, the print sheet, the 404 page and the X-ray negative.
- Redeployed at 55694b0. The films now answer range requests (206), so Safari can play the hero: checked live with
  curl, though not yet in real Safari. The first screen measured live is 892 KB at 1440 and 494 KB at 390, both under
  their goals (900 and 500). It was 2,122 and 1,108 KB before the weight work.
- Redeployed at 3f3bd18 (2026-12-09). Hovering Adam now paints the whole arm in Michelangelo's colour, and leaving
  re-engraves it, replacing the small circle the owner rejected ("a toy with no value"). The print sheet is 9 pages.
  Measured live: 881 KB on the first screen at 1440 and 483 KB at 390.
- Redeployed at 57ee5b2 (2026-12-09). The owner asked why the figures looked like cards rather than paper. Every
  figure is now a copperplate plate mark pressed into one grained sheet, with its captions printed in the margins,
  after an independent review by neon. The 404 page is a plan chest whose drawers link to each section. Measured
  live: 892 KB on the first screen at 1440 and 496 KB at 390.
- The page prints as an A4 document a buyer can forward, and a mistyped link lands on a missing sheet,
  not a blank page ([The page as paper](#the-page-as-paper-a-missing-sheet-and-small-things-for-the-curious-2026-12-09)).
- The brief, the FAQ, the header and the footer answer your hand: the calculator's trace plays where you can
  see it, an empty brief points at its first line, the phone menu closes when you move on
  ([The end of the page answers your hand](#the-end-of-the-page-answers-your-hand-2026-12-09)).
- A shared link to the site shows the hands meeting: a poster picture and a 7-second clip of the hero
  ([The link preview shows the meeting](#the-link-preview-shows-the-meeting-2026-12-09)).
- The page downloads well under half as much: the film as AV1 at two widths, so a 1440 screen gets about 880 KB on its
  first screen instead of 2,121, and a phone about 480 KB instead of 1,110 ([The page gets lighter](#the-page-gets-lighter-2026-12-09)).
