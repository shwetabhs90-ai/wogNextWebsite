SUCCESS
### 1. Masterpiece or template? What breaks at `1440×900` and `390×844`?

**Layout: genuinely distinctive.** Replacing the black video box on a light page with borderless white-ground `mix-blend-mode: multiply` integrated straight onto paper, full-bleed from both viewport edges, solves the pasted-box problem.

**Concept: still a cliché — and inverted.** Michelangelo's *Creation of Adam* touching a robot hand is the #1 most overused AI thumbnail on LinkedIn and Shutterstock since 2016; upgrading the blend mode doesn't escape the trope. Worse, putting Adam (human) on the left and the robot arm on the right (**God's side**) literally casts AI as God animating passive humans — the opposite of an AI training consultancy.

**What breaks:**
- **Caption collision at `1440×900`:** `FIG. 1  ADAM'S HAND, MICHELANGELO, ABOUT 1512 · A ROBOT HAND, X-RAY` (~67 chars in tracked `11.5px` mono ≈ `530px` wide) starting at `x = 32px` reaches `~562px`. Band 3's centred note (`~500px` wide) starts at `x = 470px` — they **overlap by ~90px** at `1440px`, and smash into the buttons at `1024–1280px`.
- **Aspect-ratio / height squeeze:** The previous spec's film was `1080×1350` (**4:5 portrait**). At `1440×900` (`~832px` below header), after Band 1 (`~220px` with `86px` 2-line H1) and Band 3 (`~215px`), Band 2 gets **`~350px` height × `709px` width per half (2:1 landscape)** — and only **`~240px` height** on `1366×768` / `1280×720` corporate laptops. Unless the arm is re-shot horizontally (2:1 / 16:9), it gets severely cropped or shrunk.
- **Visible `multiply` seam down the centre:** Compressed H.264/VP9 video (`YUV 4:2:0`, limited-range levels, Safari/Chrome colour drift) rarely decodes pure `#FFFFFF` — even `#FBFBFB` leaves a faint grey rectangular box edge right down `50vw` under `mix-blend-mode: multiply`. Adam's warm beige fresco plaster on the left does the same unless cleanly isolated/cut out. Also, warm 1512 painted skin beside a crisp monochrome digital X-ray risks looking like a Photoshop collage unless Adam is toned into a matching print/plate.
- **Broken mobile math (`390×844`):**
  - `44px` H1 inside `350px` wraps `"Your team has the AI tools. Let's make them pay off."` to **4 lines (`~172px`)**, not `"the two lines as they are"`.
  - `1.5vw` gap = **`5.85px`** — one pixel off in tip measurement or crop and the fingers collide.
  - Band 1 (`~230px`) + Band 2 (`~130px`) + Band 3 (`~290px` with stacked buttons) + wrapped `FIG. 1` caption (`~40px`) + gaps **overflows iOS Safari's `100svh` (`~710px`)**.
- **Design-system split:** A 100% symmetrical centred hero (with centred body text, contradicting [DIRECTION.md §2](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/DIRECTION.md#L25)) abruptly switches to an asymmetric left-rail grid (`cols 1–3` / `4–12`) below the fold, and placing the hands *between* H1 and lead interrupts reading flow to the CTA.

### 2. Motion: strong vs gimmicks vs what a top studio would do

The spec swung from *"nothing moves"* to ***"everything moves"*** — classic pendulum over-correction.

- **Strong (keep):**
  - **Item 2:** Subtle scroll-linked parting of the hands (`±24px`). *(Watch the `0.85` headline parallax so it doesn't crowd the hands band while scrolling.)*
  - **Item 5:** Work Line running when visible + Services cards triggering their station mechanism on hover/focus.
  - **Item 4 (slider readout only):** Vertical rolling digits linked to the mechanical counter drums while dragging sliders.
  - **Item 7:** `1px` button press + `3px` arrow glide, left-to-right underline draw, header bottom rule draw.
- **Gimmicks (cut or trim):**
  - **Typewriter mono labels (`18 ms/char`, items 1 & 3):** Dated retro-terminal trope. The hero label alone is 36 chars (`648 ms` to read a kicker!).
  - **Slow domino chains on every section (item 3):** `900 ms` rule → typewriter label → H2 mask → `600 ms` + `70 ms` staggered `"settles 8 px"` (which *is* a fade-up with extra steps). Waiting **1.5–2 s** per section feels sluggish by section 3.
  - **2.4 s sequential hero opening (item 1):** Making the hands wait until *after* label → H1 → lead/buttons makes load feel dead. Also **mismatched velocities**: Adam rockets `~720px` in `1.2 s` while the X-ray creeps `40px` in `1.4 s`.
  - **Counting every table number from zero (item 4):** Good once for the big Savings readout; turning `8, 12, 15, 10, 9, 6` in a consulting table into a `900 ms` slot machine delays comprehension.
  - **Anchor-jump rule redraw (item 8) & full table row re-entry on every tab click (item 6):** Unnecessary flash; slows down arrow-key scrubbing between steps `01–04`.
  - **Literal bug in item 7:** Rotating a `+` by `90°` gives you **`+`**. Rotate only the vertical bar `90°` (or collapse its scale) to make `−`.
- **What a top studio adds instead:**
  - **Tightly overlapped entrances** settling in `~1.0–1.2 s` total, not daisy-chained `2.4 s` sequences.
  - **Real pointer feel** (the spec defines a spring token `170/26` *"for anything the pointer moves"* and then barely uses it) — e.g., subtle cursor proximity nudging the Creation gap by a few pixels, or sliding the `2px` active tab underline across `01–04` on a spring.
  - **Fast-scroll awareness:** Instantly finish/skip reveals when a user flings down the page or hits an anchor link, instead of leaving blank white sections waiting to draw.
  - **Hierarchy of stillness:** Make 3 moments memorable (hero, Work Line, Savings drums) and keep supporting text whisper-quiet (`200–350 ms`).

### 3. Performance & accessibility traps

- **`grid-template-rows` breaks your own GPU-only rule (item 7):** Animating it on a JS spring forces **layout reflow every frame** and pushes the page below the FAQ — high risk of dropping below 60 fps under 4× CPU throttle at `390px`.
- **`mix-blend-mode: multiply` on a full-bleed looping `<video>`:** Heavy per-frame GPU backdrop compositing on low-end mobile/Safari, plus the compressed off-white box seam above.
- **Transform collision + `animation-timeline: view()` support:** Still unsupported in Firefox and quirky in older Safari. Binding scroll-driven `transform` to the same element as the load-in slide overwrites it — use separate outer/inner wrapper nodes.
- **LCP & CLS damage:** Hiding H1/hands behind masks/opacity for `0.6–2.4 s` hurts LCP and leaves slow Indian 4G visitors staring at blank paper. Appending characters onto a **centred** typewriter label shifts its horizontal position every `18 ms` unless width is pre-reserved.
- **Screen-reader breaks:** Live typewriter text and `900 ms` counting table cells cause garbled/wrong numbers unless animated spans are `aria-hidden` beside static accessible text. Fast slider drags need **debounced `aria-live="polite"`** and **interruptible digit rolls** (never queued transitions).
- **Sticky header kill-switch:** Giving the hero `62%`-wide mobile hands requires `overflow-x: clip` on the hero section — `overflow: hidden` on a page wrapper breaks the sticky header.
- **120–160 SVG parts at 4× CPU throttle:** Must animate grouped `<g>` transforms imperatively (`rAF`/CSS), never via React re-renders, paused on off-screen *and* `visibilitychange`.
- **Custom anchor smooth-scroll (item 8):** CSS `scroll-behavior: smooth` ignores custom `cubic-bezier`; JS scroll hijacking must cancel immediately on user wheel/touch and respect `scroll-margin-top` for the sticky header. Keep buttons clickable (`pointer-events: auto`) from `t = 0`.

### 4. Top three changes, ranked

1. **Fix or replace the Creation-of-Adam hero visual before locking the shot.**
   Drop the LinkedIn-cliché "human touching robot" framing (or at minimum stop casting AI on God's right-hand side). Ideally put an original paper-blend pair across the same edge-to-edge gap (e.g., messy human document entering left → structured AI workflow exiting right). If the owner insists on the two hands: tone Adam into a matching monochrome print with clean transparency, re-shoot the X-ray arm **horizontally** (`~2:1`), and crush/feather its video whites to true `#FFFFFF` so `multiply` leaves zero seam.
2. **Fix the hero geometry and collisions at `1366×768`, `1440×900`, and `390×844`.**
   Move `FIG. 1` out of the bottom-left corner (where it overlaps Band 3's centred note), give mobile a `clamp(12px, 1.5vw, 24px)` fingertip gap instead of `5.85px`, tune mobile H1 size/spacing so all three bands actually fit inside `100svh`, use `overflow-x: clip`, and confirm vertical band sizing on `1366×768` corporate laptops. *(And ensure the outer vertical container rails don't awkwardly slice the wrists.)*
3. **Cut motion bloat in half and fix the technical bugs.**
   Delete typewriter labels, counting small table numbers, anchor-jump rule redraws, and slow `1.5 s+` sequential section chains. Overlap the hero entrance to **`~1.1 s`** with matched hand speeds (H1 visible fast for LCP), add a sliding spring tab indicator on `01–04`, keep subtle pointer response in the hero, and fix the implementation bugs: nested wrappers for entrance vs scroll `transform`, rotating only the vertical bar of `+` by `90°`, avoiding `grid-template-rows` layout-thrash springs, and adding `aria-hidden` + debounced `aria-live` on animated numbers.


---
Art director's response (2026-12-08):
- Agreed and changed: the caption moves under the hands, centred on the gap; the gap becomes clamp(12px, 1.5vw, 24px); mobile flows without min-height; overflow-x: clip; typewriter labels cut; small table numbers no longer count; section chains settle within 900 ms and skip on fast scroll or anchor jumps; the hero opening is about 1.1 s with the h1 readable at once and matched hand speeds; separate wrappers for entrance and scroll transforms; the FAQ icon's bar rotates, not the whole +; the FAQ uses a CSS transition, not a JS spring; aria-hidden digits with a debounced live region; a spring tab underline; no anchor redraw or row re-entry.
- Not changed: the two-hands Creation concept. It is the owner's own idea, and the passive human hand beside the reaching AI hand is the headline in a picture (the tools are there, the team hasn't reached yet). The owner has seen it and kept it. Adam stays in colour: the warm painted hand beside the ink X-ray is the human/machine contrast the owner picked.
- The multiply seam: the film session is checking that white stays 255 after H.264 and VP9 encoding.
