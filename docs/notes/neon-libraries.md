SUCCESS
### 1. Catalogue verdict (one line each)

- **Border beam (`border-beam`):** **Doesn't fit** — peak 2024 AI-wrapper / Magic UI pricing-card cliché; a looping neon border glow breaks your own light-beam ban ([DIRECTION.md](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/DIRECTION.md#L29-L32), [HERO-STORYBOARD.md](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/HERO-STORYBOARD.md#L21-L22)) and turns muddy on warm `#F3F2EE` paper.
- **Thinking orbs (`thinking-orbs`):** **Doesn't fit** — pure AI-chatbot slop (banned under glow blobs), and WogNext has no async inference wait, so an idle "thinking" orb is fake telemetry ([DIRECTION.md](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/DIRECTION.md#L32)).
- **Gooey (`liquid-gooey`):** **Doesn't fit** — blobby jelly metaball physics directly fight crisp `3px` drafting-sheet corners and `1px` `--rule` hairlines (SVG alpha-threshold blur also destroys sharp edges).
- **Voice / Voice ring:** **Doesn't fit** — Siri / ChatGPT-voice cliché with zero voice feature on the site; requesting a mic permission on a B2B consulting page breaks trust.
- **Distortion waves (`distortion-waves`):** **Fits (concept only, stripped of rainbow glow)** — default colourful screen waves feel like consumer iOS hype, but a subtle ink-and-paper physical displacement pulse radiating from the fingertip gap cleanly carries the hero's contact moment.
- **Bot avatars:** **Doesn't fit** — animated mascot faces scream consumer SaaS widget, erode CFO/CIO credibility, and contradict selling human-led enterprise training.
- **Liquid Metal (`metal-fx`):** **Doesn't fit** — glossy specular mercury chrome pasted onto a flat, shadowless ink-on-paper broadsheet reads like crypto / 2008 Photoshop bevels.
- **Image generation (`img-fx`):** **Fits (concept only, heavily adapted)** — the strongest semantic match in the suite: a mechanical pixel-mosaic resolving the X-ray arm pairs meaningfully with Adam's hand engraving itself via burin lines, provided you drop the dark card backgrounds and `Ocean`/`Ember` palettes.
- **Model — Magnetic UI:** **Doesn't fit** — phone-only magnetometer gimmick; invisible on desktop where corporate buyers browse and unrelated to the offer.
- **Model — Voice position:** **Doesn't fit** — live microphone ML with no voice product; instant security red flag for an enterprise CIO.
- **Model — Mood recognition:** **Doesn't fit** — webcam facial inference on a corporate landing page is actively creepy and a DPDP / Responsible AI own-goal.

### 2. How the two that fit adapt to WogNext

1. **Image generation pattern (`img-fx`)**
   - **Where & when:** Hero, right half of the hands band — `t = 125 ms` (or `250 ms`) resolving into frame 0 of the X-ray arm video ([HERO-STORYBOARD.md](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/HERO-STORYBOARD.md#L38-L40)), then immediately handing off to the live frame.
   - **What it means:** Contrast of craft — *human* work arrives via **1512 copperplate burin lines** (Adam); *machine* intelligence arrives via **discrete computational inference** (pixel/halftone grid resolving right-to-left toward the gap). Zero words needed.
   - **Adaptation:** Use the `mechanic` discrete grid aesthetic (not `organic` blobs). No card background (`transparent` onto `#F3F2EE` paper). Restrict cell tints strictly to soft `--ink` steps (`rgba(18, 20, 23, 0.05–0.42)`) converging on the X-ray's exact frame-0 luminance, with **no red** in the mosaic (save `#D2381A` for the tendon signal). Snap settle timing to **8–10 beats (`1000–1250 ms`)** sweeping wrist → fingertip to mirror Adam's `8-beat` engraving front.

2. **Distortion waves pattern (`distortion-waves`)**
   - **Where & when:** Hero, radiating `center` from the fingertip gap (`50vw`) at the exact video frame where the red tendon signal hits the robot fingertip ([HERO-STORYBOARD.md](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/HERO-STORYBOARD.md#L41-L45)).
   - **What it means:** *Cause and payoff* — closing the gap between people and tools isn't decorative; it physically converts idle tools ("before") into recovered hours ("after").
   - **Adaptation:** Drop multi-colour chromatic edges completely. Keep displacement monochrome and restrained (**3–6 px max** amplitude inside the hands band, zero permanent blur), with a single thin fading `#D2381A` trace along the leading crest (`opacity ≤ 0.35`, dying inside 2 beats). Beat timing: **1 beat (`125 ms`)** subtle inward pull toward the gap → **6 beats (`750 ms`)** outward propagation (`cubic-bezier(0.22, 1, 0.36, 1)`). Behind the expanding front, reveal the ink underline under `"pay off"` and `"+50 hours a week"`. Free `center` origin is enough; no Pro tier needed.

### 3. Use as-is, restyle, or rebuild? (Performance & bundle cost)

**Rebuild both ideas yourself — do not install the npm packages.**

- **Bundle blow-up:** `img-fx` requires `three` (~120–165 KB gzipped even partially tree-shaken) plus the package weight. Alongside React, fonts, and the isometric `anatomy` geometry, installing `img-fx` + `distortion-waves` pushes first load **straight past your `250 KB` gzipped JS cap** ([DIRECTION.md](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/DIRECTION.md#L431)) just to run two 2D fullscreen quad shaders.
- **Multiple WebGL contexts trap:** You already have a raw WebGL fragment shader for Adam's engraving ([DIRECTION.md](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/DIRECTION.md#L204-L220)). Stacking `img-fx`'s Three.js `WebGLRenderer` + a `distortion-waves` layer + a `1920×960` `<video>` under CSS `mix-blend-mode: multiply` + a 160-part SVG machine risks Safari context eviction, shader-compile jank on first paint, and sub-30 fps on mid-tier corporate laptops/phones.
- **`distortion-waves` cannot cleanly warp live DOM + `<video>`:** A WebGL transition needs textures, not live HTML text (`html2canvas` is slow/blurry), while full-viewport SVG `feDisplacementMap` over live `<video>` murders Safari/Firefox FPS.
- **The clean architecture (~4–8 KB gzipped, zero `three`, zero Pro lock-in):**
  - Combine **Adam's engraving shader + the X-ray `img-fx` mosaic + the `<video>` frame texture (`texImage2D`) + the radial displacement wave** into **ONE single WebGL `<canvas>`** spanning the hands band. Bonus: multiplying onto `#F3F2EE` *inside* the shader also kills the CSS `mix-blend-mode: multiply` compressed-video off-white box seam!
  - For the DOM headline (`"pay off"` underline) and `"+50 hours a week"` readout above/below the canvas, **don't warp crisp text** — drive a synced radial CSS `clip-path: circle(r at 50% y)` mask from the gap with a thin `#D2381A` hairline ring edge so the wave visually sweeps across the whole hero at 60 fps.
  - Pause/stop the rAF loop when scrolled off-screen or when resting between interactions; cap DPR at `2` (consider `1.5` during the active wave on mobile).

### 4. Conversion & accessibility traps

- **Payoff waits `4.5 s` (`6.25 s` total) — too slow ([HERO-STORYBOARD.md](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/HERO-STORYBOARD.md#L66-L69)).** Good that v2 keeps all text and buttons visible/clickable at `t = 0 ms`, but most B2B visitors start scrolling by `2.5–3.5 s` and will miss the contact wave and `"+50 hours a week"` completely. Compress the sequence so contact fires around **`2.5–2.75 s`** (overlap engraving + mosaic from `0–1000 ms`, cut the `4-beat` wait to `2 beats`, speed tendon signal to `2×`).
- **Warping live `<h1>` text mid-read ([HERO-STORYBOARD.md](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/HERO-STORYBOARD.md#L41-L42)).** Rippling letters while a visitor is actively reading hurts legibility and triggers vestibular discomfort (WCAG 2.3.3). Displace the *canvas artwork* only; use the clean radial `clip-path` wipe for the underline/readout.
- **High-contrast mosaic flicker.** Binary flashing between `#121417` and `#F3F2EE` across half the viewport can cause photosensitive discomfort. Interpolate cell alphas smoothly and clamp pre-resolve mosaic darkness to subtle paper-grey tones (`≤ 0.42` alpha).
- **Reduced motion & Save-Data.** Under `prefers-reduced-motion: reduce` (or `navigator.connection?.saveData`), skip WebGL and video entirely — serve the static pre-rendered engraving PNG, X-ray poster, red gap dot, ink underline, and `"+50 hours a week"`. Give `<canvas>` `aria-hidden="true"` with proper `<figcaption>` text.
- **Unqualified `"+50 hours a week"` skim risk.** Ensure `"Example, 25-person finance & ops team"` sits legibly right beside/under `+50 hours a week` so sceptical CFOs don't misread it as a guaranteed claim.
- **The bigger conversion leak remains non-motion.** Polishing hero shaders won't offset missing real proof (founder/trainer names, city, phone/WhatsApp, sample syllabus, starting price) or lacking a direct calendar booking link / serverless form endpoint ([DIRECTION.md](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/DIRECTION.md#L438-L442)).
- *(Spec cleanup note before building: [DIRECTION.md §1](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/DIRECTION.md#L15-L21) still describes the old dark lightbox box, and [HERO-STORYBOARD.md](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/HERO-STORYBOARD.md#L108-L125)'s `TIMING` object still lists superseded v1 stages/slides.)*

### 5. Top three placements, ranked

1. **Hero — X-ray arm arrival (`img-fx` pattern, rebuilt inside the hero's single WebGL canvas):** `t = 125 ms`, `8–10 beats`, monochrome `mechanic` ink mosaic resolving frame 0 right-to-left against Adam's live burin engraving. Highest conceptual payoff per kilobyte.
2. **Hero — Contact payoff wave (`distortion-waves` pattern, canvas shader + synced CSS `clip-path`):** Fired around `t = 2.5–2.75 s` (pulled up from `4.5 s`), `1-beat` inward pull + `6-beat` outward ripple from the `50vw` gap with a fading `#D2381A` crest, uncovering the `"pay off"` underline and `"+50 hours a week"`.
3. **Stop at two (or at most, a glow-free 1-shot trace on the Savings → Contact handoff):** Don't scatter a third shader effect below the fold — keep the hero the sole atmospheric event and leave Services / Work Line / Savings pure mechanical drafting ink. The only optional #3 worth considering is borrowing `border-beam`'s *idea* minus the glow: a single-shot **4-beat `1px` `#D2381A` perimeter draw** around the pre-filled Contact textarea when `"Get a plan with these numbers"` drops the user's calculator figures into it ([DIRECTION.md](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/DIRECTION.md#L349-L350)), confirming handoff in pure CSS/SVG (`0 KB` extra JS).

