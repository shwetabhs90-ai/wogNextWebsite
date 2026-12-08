# Edit 1: the running page (2026-12-09)

The owner asked for an editor's pass: look at the running page, not the code, and list what is wrong. Every finding
below comes from a capture at 1440×900 and 390×844 (2× pixels, the real GPU) or from driving the page by hand.
Pictures are in `docs/notes/edit-1/`. Ranked by how much a first-time visitor would notice.

## 1. Hero: Adam's engraving has no form (owner: "blob of pixels")

**What a visitor sees:** straight, nearly vertical lines laid over the arm like a barcode. They ignore the shape, so
the fingers fill with black and run together. Only the outline says it is a hand (`engrave-now-hand.png`).

**Why:** `engrave.ts` cuts two sets of straight lines at fixed angles (−14° and +44°) and varies only their width.
Straight lines can show tone, but not form. A copperplate engraver bends each line around the body.

**Fix:** lines that follow the form, baked once, drawn by the shader.
- Bake a flow field: geodesic distance from the shoulder, inside the silhouette, smoothed three times (σ ≈ 7 px at
  the asset's size). Its iso-lines are rings across the arm that bend into each finger. Store it as phase
  (cos, sin of 2π·d/period) so 8-bit textures interpolate it cleanly, plus how far the rings spread there.
- The shader draws a line where the phase crosses zero. Width comes from tone, scaled by the spread, so every line
  keeps the same width in pixels. Where rings spread past 1.6× the period, add a half-period line between them.
- Bake the inner contours too (finger gaps, the wrist crease: edges of the smoothed tone) and draw them as thin lines.
- Keep the burin reveal, the light and the cutting edge as they are: they only change the width and the gate.
- Reference picture: `engrave-flow-ref.png` and `engrave-flow-ref-hand.png`, made by
  `art/scripts/engrave-flow-proto.py` (P = 6, SG = 20). It is a prototype for the look, not the bake.

## 2. Hero: the two hands don't weigh the same

**What a visitor sees:** Adam is black ink. The X-ray hand is a pale, low-contrast grey, so the meeting looks
one-sided. Faint diagonal lines cross the film at the top right and read as a rendering glitch (`xray-now-right.png`).

**Fix:** levels on the film in the shader, so its densest metal reaches about 80 % ink and the paper stays paper.
Remove the diagonal scratch lines, or keep them only inside the film's frame and under 4 % ink.

## 3. Hero: the payoff is too small to land

"+50 hours a week" is set like a card title and sits under the hands, away from where they meet. The payoff rework
under way (an h2-size counter, the flash at contact) covers this; it gets checked frame by frame when it lands.

## 4. Counters wait for a view some screens never give

**What a visitor sees:** on a phone the hour counter reads `00,00,000` while it is fully on screen, and both big
results read `0`, until the visitor scrolls further down (`phone-savings-zeros.png`).

**Why:** `useArrival` defaults to `threshold: 1`, so it fires only when the whole element is visible. The savings
trigger watches the results block, which sits below the figure on a phone. Anything taller than the screen (the
How-it-works panel on a short laptop, the topics list on a phone) would never fire at all.

**Fix, once for every user of the hook:** arrive when the element is wholly visible **or** covers 60 % of the
viewport. The hour counter starts when its own figure arrives, not the results under it.

## 5. Services: the gear train is smaller and sits higher than its neighbours

The typewriter and balance fill their frames, while the gear train sits small near the top with empty paper below.
Fit each machine to the same visual weight and centre it in its frame.

## 6. Savings: the counter drifts away from the sliders

At 1440 the counter card ends halfway down the section and leaves an empty column under it. Moving a slider near the
results, you can't see the drums turn. Make the card sticky (top = header height + 32 px) for the height of the
section, so the drums stay in view while you move the sliders.

## 7. Small ones

- The brief has a double frame (outer and inner rules). Keep one hairline.
- How it works on a phone: the "HOURS A WEEK" header wraps onto two lines, and the numbers touch the right edge.
  Use a shorter label on phones and leave the column its padding.

## Checked and working

Tabs, the tour, the FAQ, the sliders (120 × 2 h × 46 weeks = 11,040 h, ₹66,24,000 at ₹600), the MOST ASKED tags and
the How-it-works total (both arrive once scrolled to; my first captures jumped past them). No console errors at
either width, and no sideways scroll.

## Neon's independent check, and what changed

Neon (`docs/notes/neon-edit1.md`) made its own list before reading this one. I checked each new claim against the
page. This read wasn't independent of me: I judged neon's points myself.

**Taken, and added to the briefs:**
- The footer colophon names our tools ("the anatomy skill", "radiograph-kit"). A buyer reads that as "an agent built
  this". Keep the fonts and Michelangelo; drop the tools.
- Counters and tags hide their real state until they arrive. Arrive at 15 % in view, not 100 % (this replaces the 60 %
  rule above), never show a zero-padded value like `₹00,00,000`, and show the MOST ASKED tags at rest (only the
  highlight animates). The gear train's blank card on a phone was the same hook.
- The contact steps' connector stubs cross the row rules. Remove them; the rules already join the steps.
- Gmail is the only red button, but the buyers live in Microsoft 365. The red button opens the visitor's own mail app;
  Gmail and Outlook on the web become the two text links, and "or Outlook · or your mail app" loses its double "or".
- The X-ray needs sharper edges along with the levels, and its red tendon must run visibly to the fingertip.
- The engraving prototype reads as zebra stripes, with bullseyes in the fingertips. The bake must open highlights to
  bare paper, cross-hatch only the core shadows, have no singular rings at the tips, and drop the edge-detected
  "scar" for clean finger seams.
- "Close the gap." gets one line saying what closes, and a CTA under the caliper.

**Not taken:**
- Keep "+50" at h2 size. Neon fears it reads as a promise, but the owner asked for a payoff, and the caption already
  says it's an example.
- Keep the brief's double frame (I had listed it as a defect). Neon is right that it's the most distinctive piece of
  UI on the page; item 7's first point is withdrawn.
- The phone hero isn't cut off. The note sits inside the hero; my capture cropped it.
- Savings stays sticky rather than tightened. Sticky holds at every viewport height; tightening holds at one.

## Status (2026-12-09)

- Done and checked by eye:
  - item 1, stage one: the engraving follows the form, and the fingers are separate;
  - item 2: the X-ray's levels, with the scratches gone;
  - item 5: the gear train's weight;
  - item 6: the savings card was already sticky; the empty column was the capture;
  - the How-it-works labels on phones;
  - the "Close the gap" line, button and touch.
- The brief ended up with a single hairline frame after all. It reads cleanly, so it stays.
- Open:
  - zero-padded values at rest;
  - MOST ASKED visible at rest;
  - the footer colophon;
  - the contact stubs and mail buttons;
  - engraving stage two (highlights to paper, cross-hatching only in core shadow, finger seams).
