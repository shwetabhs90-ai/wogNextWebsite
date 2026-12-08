Overall baseline before cuts: the palette, type, `anatomy` isometric drafts, and the `BRIEF N° 001` card already look genuinely studio-grade — miles past generic AI slop. The defects below are what break that illusion on first view.

---

### 1. Independent editor's list (ranked by damage to a first-time visitor)

1. **Numbers stuck at zero on screen** ([390-savings.png](file:///private/tmp/claude-501/-Users-vijaysingh--claude-spares-spare-4yfkvc/985121aa-47d0-4c69-9382-7f31aacd7b84/scratchpad/edit/s390/390-savings.png), [1440-how.png](file:///private/tmp/claude-501/-Users-vijaysingh--claude-spares-spare-4yfkvc/985121aa-47d0-4c69-9382-7f31aacd7b84/scratchpad/edit/s1440/1440-how.png), [390-how.png](file:///private/tmp/claude-501/-Users-vijaysingh--claude-spares-spare-4yfkvc/985121aa-47d0-4c69-9382-7f31aacd7b84/scratchpad/edit/s390/390-how.png))
   - Savings on mobile shows `0,000`, `₹00,00,000`, and `000000` on the drums while sliders sit at `25`, `2`, `₹600`. `How it works` prints `TOTAL  0` under rows summing to `116` on both desktop and mobile.
   - **Fix:** Never initialize displayed figures to `0` or zero-padded strings (`₹00,00,000`). Render real default values (`116`, `2,300`, `₹13,80,000`) immediately; trigger count-up with a low threshold (`0.1–0.2`), and snap to final values on fast scroll.

2. **Adam's hand reads like a jagged barcode filter, not an engraving** ([engrave-now-hand.png](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/notes/edit-1/engrave-now-hand.png), [1440-hero.png](file:///private/tmp/claude-501/-Users-vijaysingh--claude-spares-spare-4yfkvc/985121aa-47d0-4c69-9382-7f31aacd7b84/scratchpad/edit/s1440/1440-hero.png))
   - Stair-stepped 1-bit bitmap outline, stark blown-out white forearm jumping via sawtooth V-spikes straight into heavy vertical stripes, and fingers merged into two blunt dark mittens with lost anatomy.
   - **Fix:** Replace with a clean silhouette mask + form-following fine strokes (see §3 below).

3. **X-ray arm doesn't match Adam's weight, sharpness, or signal** ([xray-now-right.png](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/notes/edit-1/xray-now-right.png), [1440-hero.png](file:///private/tmp/claude-501/-Users-vijaysingh--claude-spares-spare-4yfkvc/985121aa-47d0-4c69-9382-7f31aacd7b84/scratchpad/edit/s1440/1440-hero.png), [390-hero.png](file:///private/tmp/claude-501/-Users-vijaysingh--claude-spares-spare-4yfkvc/985121aa-47d0-4c69-9382-7f31aacd7b84/scratchpad/edit/s390/390-hero.png))
   - Soft, Gaussian-blurred pale grey 3D parts (faint outer shell lines read like stray streaks, bulkheads and screws look detached) next to razor-sharp black ink. Worse, the `#D2381A` **red signal** is buried as tiny squiggles inside the wrist on `1440` and invisible on `390`.
   - **Fix:** Re-render/sharpen edge definition alongside a levels curve (don't just crush contrast or the blur halos turn muddy), strengthen the forearm contour slightly so parts don't float, and push the red tendon signal clearly down the index finger to the tip.

4. **Internal AI tooling leaked in public footer colophon** ([1440-footer.png](file:///private/tmp/claude-501/-Users-vijaysingh--claude-spares-spare-4yfkvc/985121aa-47d0-4c69-9382-7f31aacd7b84/scratchpad/edit/s1440/1440-footer.png), [390-footer.png](file:///private/tmp/claude-501/-Users-vijaysingh--claude-spares-spare-4yfkvc/985121aa-47d0-4c69-9382-7f31aacd7b84/scratchpad/edit/s390/390-footer.png))
   - Literally prints *"Drawings made with the anatomy skill. The X-ray film made with radiograph-kit."* Tells every corporate buyer an AI agent built the site.
   - **Fix:** Delete internal skill/tool names. Keep only Michelangelo's attribution (and optional font credit).

5. **Blank `FIG. 4 GEAR TRAIN` card on mobile** ([390-services.png](file:///private/tmp/claude-501/-Users-vijaysingh--claude-spares-spare-4yfkvc/985121aa-47d0-4c69-9382-7f31aacd7b84/scratchpad/edit/s390/390-services.png))
   - Transformation's figure plate renders as an empty cream box on `390px`.
   - **Fix:** Preload with generous `rootMargin` (e.g. `400px`) and `threshold: 0` so inline/lazy SVGs are always painted before entering view.

6. **Mobile hero truncated mid-sentence & wrong button width** ([390-hero.png](file:///private/tmp/claude-501/-Users-vijaysingh--claude-spares-spare-4yfkvc/985121aa-47d0-4c69-9382-7f31aacd7b84/scratchpad/edit/s390/390-hero.png))
   - Bottom note cuts off at *"Online or on site. Half-day workshops to"*. Buttons sit at ~59% width instead of full width. The `"pay off"` underline sits slightly tight under the `y` descender.
   - **Fix:** Allow hero to flow naturally (`min-height` without clipping), add bottom padding, make stacked buttons `width: 100%` (max ~350px), and drop the underline `2–3 px` lower (or use `text-underline-offset`).

7. **Contact send UX, copy bug, and line cutting through `01 / 02 / 03`** ([1440-contact.png](file:///private/tmp/claude-501/-Users-vijaysingh--claude-spares-spare-4yfkvc/985121aa-47d0-4c69-9382-7f31aacd7b84/scratchpad/edit/s1440/1440-contact.png), [390-contact.png](file:///private/tmp/claude-501/-Users-vijaysingh--claude-spares-spare-4yfkvc/985121aa-47d0-4c69-9382-7f31aacd7b84/scratchpad/edit/s390/390-contact.png))
   - Left column (`WHAT HAPPENS NEXT`): on `1440`, the vertical hairline cuts right **through** the digits `01`, `02`, `03`; on `390`, the line vanishes and `01–03` fade to faint grey.
   - Form footer reads *"Send with Gmail →  or Outlook · or your mail app"* (double `"or"`). Helper copy calls them *"Each button"*, yet `Outlook` and `your mail app` have no button border or underline — they look like plain text. Making **Gmail** the sole red button also works against your core **Microsoft 365 Copilot** buyers (who live in Outlook).
   - **Fix:** Give `01–03` a `--paper` vertical mask/gap so the connector line joins *between* rows (and fix mobile contrast). Rewrite to *"or open in **Outlook** · **your mail app**"* with clear underlined link styling (or make `Outlook` equal weight beside `Gmail`), and fix the helper sentence.

8. **Cryptic `THE POINT / Close the gap.` caliper section interrupts FAQ → Contact** ([1440-close.png](file:///private/tmp/claude-501/-Users-vijaysingh--claude-spares-spare-4yfkvc/985121aa-47d0-4c69-9382-7f31aacd7b84/scratchpad/edit/s1440/1440-close.png), [390-close.png](file:///private/tmp/claude-501/-Users-vijaysingh--claude-spares-spare-4yfkvc/985121aa-47d0-4c69-9382-7f31aacd7b84/scratchpad/edit/s390/390-close.png))
   - Huge full-screen Vernier caliper reading `GAP 1 h` / `GAP 0 h` with zero explanation and no CTA. Contradicts the hero ("fingertips never touch") and stalls a buyer who just read the FAQ and is ready to enquire. Also has two mismatched ruler scales, and on `390` `WOGNEXT` optically blurs toward `MOGNEXT`.
   - **Fix:** Either cut the section or add one tight line explaining what closes + a direct scroll/CTA (e.g. from `50 h wasted` → `0`), and remove the redundant base ruler.

9. **Missing `MOST ASKED` tags & uneven `FIG. 4 GEAR TRAIN` framing** ([1440-services.png](file:///private/tmp/claude-501/-Users-vijaysingh--claude-spares-spare-4yfkvc/985121aa-47d0-4c69-9382-7f31aacd7b84/scratchpad/edit/s1440/1440-services.png), [390-services.png](file:///private/tmp/claude-501/-Users-vijaysingh--claude-spares-spare-4yfkvc/985121aa-47d0-4c69-9382-7f31aacd7b84/scratchpad/edit/s390/390-services.png))
   - `GEAR TRAIN` sits smaller and much higher than `TYPEWRITER` and `BALANCE`, leaving dead paper below it. The three `MOST ASKED` tags are invisible until triggered. Also note a mild brand drift: the cards show a 1920s typewriter + antique scale (beautifully drawn, though retro vs "AI-native") rather than the Work Line close-ups specified in [DIRECTION.md](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/DIRECTION.md#L246-L253).
   - **Fix:** Match bounding scale and vertical centre across `FIG. 2–4`. Render `MOST ASKED` tags visible at rest (only animate highlight on arrival).

10. **Table legibility & mobile crop details** ([1440-how.png](file:///private/tmp/claude-501/-Users-vijaysingh--claude-spares-spare-4yfkvc/985121aa-47d0-4c69-9382-7f31aacd7b84/scratchpad/edit/s1440/1440-how.png), [390-how.png](file:///private/tmp/claude-501/-Users-vijaysingh--claude-spares-spare-4yfkvc/985121aa-47d0-4c69-9382-7f31aacd7b84/scratchpad/edit/s390/390-how.png), [1440-savings.png](file:///private/tmp/claude-501/-Users-vijaysingh--claude-spares-spare-4yfkvc/985121aa-47d0-4c69-9382-7f31aacd7b84/scratchpad/edit/s1440/1440-savings.png))
    - `1440-how`: `TASK` and `HOURS A WEEK` sit **~1,200 px apart** across blank rows. Constrain table max-width (`~720 px`) or add a middle column (`Team` / `% of week`).
    - `390-how`: Tab `03 Tr` slices abruptly mid-word at the right edge (add a subtle right gradient fade or show `3/4` hint); `FIG. 5` crops the `WOGNEXT` plaque to `GNEXT`.
    - `1440-savings`: Confirm whether `"Get a plan with these numbers →"` was just cropped out of the capture or actually missing/pushed way down (there's empty beige under `"Based on 46 working weeks."`).
    - Faint horizontal banding streaks appear in the hero paper texture on `1440-hero.png` (tile/scale seamlessly). *(Also note none of these captures show `<header>` or the Tools row — capture full viewports including header before sign-off.)*
    - Still missing real conversion proof (names, city, phone/WhatsApp, sample syllabus, DPDP/NDA FAQ answers).

---

### 2. Against [docs/EDIT-1.md](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/EDIT-1.md)

- **Agree:** #1 (barcode hand losing finger form), #2 (pale low-contrast X-ray & stray top-right lines), #4 (`useArrival` `threshold: 1` freezing counters), #5 (`GEAR TRAIN` undersized and high), #7b (mobile `HOURS A WEEK` wrapping / right padding).
- **Where you're wrong / risky:**
  - **#1's fix isn't copperplate yet:** `engrave-flow-ref` swaps a barcode for zebra stripes and fingertip bullseyes (see §3).
  - **#3 (`"+50 hours a week"` too small → make `h2-size` + flash):** Wrong move. Making an *illustrative example* `h2-size` competes with the real `h1` and makes CFOs feel baited by a fake guarantee. Keep it medium; build visual punch via the **red tendon signal** reaching the tip instead of a flash.
  - **#4 threshold (`60%`) + brushing off `TOTAL = 0` / missing `MOST ASKED` under "Checked and working":** Too forgiving. `60%` still breaks on tall mobile blocks and fast scrolling. Drop threshold to `0.1–0.2` **and** initialize numbers/tags to their real visible states instead of `0` / `₹00,00,000` / hidden.
  - **#2 "levels to 80% ink" alone:** Darkening a soft/blurry render amplifies grey halo mud in the palm; sharpen edges and boost the red tendon too.
  - **#6 sticky counter card:** Tightening left-column vertical spacing puts all 3 sliders, readouts, and the CTA right beside `FIG. 6` without needing sticky scroll at all.
  - **#7a removing the Contact brief's double frame:** Disagree — that double-ruled `BRIEF N° 001` frame is the most distinctive piece of UI on the page. Keep it; fix the actual Contact bugs below.
- **What `EDIT-1.md` missed:**
  1. Internal tool names leaked in the footer colophon (`"anatomy skill"`, `"radiograph-kit"`).
  2. Completely blank `FIG. 4 GEAR TRAIN` card on mobile (`390-services.png`).
  3. Contact's vertical line slicing through `01 / 02 / 03` on desktop and disappearing (with faint numerals) on mobile.
  4. Contact's double `"or"` copy, unstyled/un-underlined `Outlook` & `your mail app` links called *"Each button"*, and Gmail-first bias for Microsoft 365 buyers.
  5. Mobile hero bottom note cut off mid-sentence (`"workshops to"`) + non-full-width stacked buttons + tight `y` descender near `"pay off"` underline.
  6. Missing desktop `Savings` button (verify crop vs bug).
  7. Unexplained `FIG. 7 CALIPER` section stalling between FAQ and Contact (`GAP 1 h` / `0 h`, `MOGNEXT` thinning on `390`, redundant base ruler).
  8. Nearly invisible red tendon signal inside the X-ray hand.
  9. `1,200 px` row gap in desktop `How it works` table, raw `03 Tr` tab cut + `GNEXT` crop on mobile, faint horizontal paper texture banding, and unverified `<header>` / Tools row captures.

---

### 3. Verdict on [engrave-flow-ref.png](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/notes/edit-1/engrave-flow-ref.png) & [engrave-flow-ref-hand.png](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/notes/edit-1/engrave-flow-ref-hand.png)

**Better than `engrave-now-hand.png` on wrist flow, but NO — it does not read as a copperplate engraving.** It reads as **op-art / zebra stripes / a topographic fingerprint**.

Specific defects visible in the pixels:
- **Concentric bullseyes & blurry singularities in the fingertips:** Smoothing geodesic distance inside branching fingers creates closed zebra loops and fuzzy grey blobs inside the thumb, ring, and pinky tips. Real burin lines never spiral into thumbprints.
- **Corrugated vertical forearm (`P = 6` too coarse):** Uniform vertical bands wrap the entire arm like a dryer hose, with zero break on the sunlit top ridge — the arm loses all 3D roundness and feels dirty/striped instead of sculptural.
- **Thick black "Sharpie scar" across the hand:** The baked inner luminance edge dropped a heavy jagged horizontal line across the knuckles/palm (and a dark tick inside the wrist fold) without actually separating the middle, ring, and pinky fingers — still two webbed mittens.
- **Stair-stepped cartoon outline everywhere:** Uniform thick dark contour wraps even the sunlit upper edge of the arm and index finger.
- **No cross-hatching or burin taper:** Single stroke family can't create delicate highlights or velvety diamond (`lozenge`) shadows.

**How to make it actually read as copperplate:**
1. **Best path (recommended):** Pre-render / artist-clean **one crisp 2× copperplate plate** of Adam's hand (proper finger seams, knuckles, tapered oblique burin strokes, diamond shadow hatching, broken top silhouette) + bake a smooth monotonic `0 → 1` reveal distance map and soft normal map. Let the shader handle **only** the burin cut-in reveal and pointer-light stroke swelling.
2. **If staying procedural:**
   - Replace coarse vertical geodesic rings (`P = 6`) with a **2–3× finer oblique field (`P ≈ 2.5–3 px`, ~35–45° sweep)** solved via harmonic/skeletal tangents so fingertips don't form bullseye singularities.
   - **Open highlights to pure paper:** fade line width cleanly to `0` (tapered break) above `lum ~0.78` so the lit top of the arm breathes.
   - **Fit a smooth vector Bézier mask** to kill the pixelated outline; drop the contour line out on the sunlit top edge and keep it fine on the underside shadow.
   - **Delete the luminance-edge scar**; hand-trace 4 delicate thin curves separating the individual fingers and wrist crease into a tiny mask channel.
   - Add **50–60° cross-hatching only in core shadows (`lum < 0.28`)** for genuine diamond copperplate depth instead of solid black clumps.
