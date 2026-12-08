### 1. My design first (before reading v3)

- **Short, non-trapping scroll runway (`~0.6–0.8× svh`, ~550–650 px on desktop; NO full pin on phones):** 1–2 deliberate wheel notches (or 1 confident flick) drive a single progress float `p ∈ [0, 1]`. Headline, lead, and `"Get a plan for your team"` stay crisp and clickable at pixel `0` throughout.
- **Readable start state at `scroll = 0`:** Both hands finish their craft entrance fast (`~1.2 s`, not `3.5–4.5 s`), pausing with a clear open gap (`~64–80 px` desktop, `~36 px` mobile). Quiet red standby pulse at the robot's wrist (idle paid licences). Below the gap: a clean initial state line (`0 h saved · tools sitting idle`).
- **Story beats mapped to `p` (not just a silent slide):**
  - `0.00 → 0.50`: Adam reaches across as mono chapter ticks flip (`01 TOOLS PAID FOR` → `02 TEAM TRAINED ON REAL FILES`).
  - `0.50 → 0.78`: Red signal climbs the robot finger — driven by a **baked 1-channel tendon progress texture** (or triggered video play, *never* scrubbing `video.currentTime`).
  - `0.78`: One-shot **latched contact** (with hysteresis re-arm at `p < 0.45`): radial wave from gap, `"pay off"` underlined, `+50 hours a week` rolls up.
  - `0.78 → 1.00`: Brief rest, then clean handoff into Tools row / Services.
- **Direct interaction with *obvious* affordance & business value (no hidden drag):**
  - At `y = 0`, hover proximity leans Adam in; a subtle, keyboard-focusable **target ring / `<button>` in the gap** (plus `→` / `Space` / `Enter`) bridges immediately (`p → 1`) on click or tap.
  - Even better for B2B conversion: once met, allow switching a tiny compact **team preset** right under `+50 hours a week` (`Finance · Sales · HR · Ops`) so interaction reveals *relevant* numbers and carries the choice into Contact.
- **Phones & reduced motion:** On touch, avoid horizontal dragging (clashes with back-swipe and vertical scroll) and skip sticky pinning if the hero exceeds `100svh`; combine natural vertical scroll with a clear tap-the-gap trigger. Under `prefers-reduced-motion`, no runway at all — show the met state immediately.

---

### 2. Critique of v3 ([docs/HERO-STORYBOARD.md](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/HERO-STORYBOARD.md#L27-L83))

**What v3 gets right:** Refusing to scrub the `<video>` (avoids H.264/VP9 keyframe decode stalls), refusing wheel/snap hijacking, keeping buttons clickable from frame 0, and making the machine wait ready while the human reaches (actually matches *"Your team has the AI tools"* better than v1's Concept Packet — update line 19 so they agree).

**What will fail with real visitors:**

1. **Pinned scroll feels stuck / wrong gear ratio (and internal math bug)**
   - Line 62 says `120%` viewport height (*"`100%` of reach, `20%` of hold"* → `p = 0.833`), contradicting lines 47–55 (`p = 0 → 0.7` reach = `84%` vh, `0.7 → 1` hold = `36%` vh).
   - At `1440×900`, `120%` = **`1,080 px`** of extra scroll (`220vh` total) where headline, lead, and buttons freeze in place while Adam's hand crawls **`126 px`** (`140 → 14 px`, `~1:6` ratio). On `390×844`, `709 px` of thumb drag moves the hand **`56 px`** (`~1:13` ratio — **8 px per 100 px swiped**). Visitors think the page is frozen.
2. **Drag-to-contact leaves a dead scroll trap (and low discoverability)**
   - Lines 68–70 say `reach = max(scroll, drag)` and *"dragging into contact counts the same as scrolling into it, and the page doesn't move."* After a visitor drags Adam to contact at `scroll = 0` and then scrolls down to read Services, **either** Adam stays latched and they grind through **`1,080 px` of dead pinned screen where nothing moves**, **or** releasing snaps Adam back open after they just solved it.
   - Discoverability: `cursor: grab` only shows if you already hover Adam's curved arm, the text hint doesn't appear for `3.25 s+` (and sits under the gap, not on the hand), and dragging a thin box loses focus unless you add `setPointerCapture` + `user-select: none`. No keyboard equivalent (`Tab` / `Space` / `→`).
3. **Mobile `position: sticky` will trap the CTA off-screen**
   - In the prior capture (`390-hero.png`), the mobile hero **already overflowed `844 px`** (clipping `"workshops to"`). A `position: sticky` child taller than `100svh - header` locks the bottom buttons/note *below the viewport* for the entire pin until it releases. iOS Safari's collapsing address bar also shifts `svh` mid-scroll.
4. **Load-time arithmetic error & early-scroll race condition**
   - In [Hero.tsx:46-49](file:///Users/vijaysingh/unlocalhosted/wognext-site/src/sections/Hero.tsx#L46-L49) *(actual path: [Hero.tsx](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/wognext-site/src/sections/Hero.tsx#L46-L49))*, `ANSWER.startAt = 2.2`, `rate = 2`, `RED_AT_TIP = 5.7` → `(5.7 - 2.2) / 2 = 1.75 s`. Starting at `2750 ms` hits the tip at **`4500 ms`**, **not** `3.5 s`. Fading in `"Scroll, or drag his hand"` at `3250 ms` shows the hint while the red is only **29%** down the finger (`t = 3.2 s`).
   - Because scrolling now drives `p`, you must remove `wheel` / `touchmove` from the `skip` listener ([Hero.tsx](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/wognext-site/src/sections/Hero.tsx#L186)). What if a visitor scrolls/drags to `p = 0.7` at `t = 1.0 s` while Adam is half-engraved and the X-ray is still noisy grain? Unless early scroll smoothly fast-forwards arrival (`engrave`/`generate` clocks) and seeks cleanly, a half-drawn arm collides with a noise cloud.
5. **Fast scrollers bypass the `rAF` latch**
   - Flinging past the hero in one swipe trips `IntersectionObserver` (`visible = false` in [HandsCanvas.tsx](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/wognext-site/src/figures/HandsCanvas.tsx#L617-L620)). If contact detection lives inside `draw()`, fast scrollers leave the hero stuck un-met. Also add **hysteresis** (re-arm the repeat spark only when `p < 0.45`) so tiny trackpad micro-bounces around `p = 0.70` don't strobe the negative X-ray flash (`uHot`).
6. **Held video frame & perpetual idle GPU cost**
   - At `30 fps` and `2×` playback, each `requestVideoFrameCallback` steps **`~67 ms`** of film time, plus `v.pause()` takes 1–2 decoded frames — pausing cleanly "just short of the tip" can overshoot past `5.7 s`. iOS Low Power Mode can also block `.play()` outright (leaving frame 0 with no red!).
   - Because the video is *paused* at the hold frame, `"the tip glows and breathes once a second"` requires a **shader glow at the tip coordinate** — running a continuous **60 fps WebGL `rAF` loop forever** on a static hero before anyone scrolls burns laptop/mobile battery.
7. **Hybrid CSS scroll-timeline + WebGL readback performance & jitter**
   - [HandsCanvas.tsx](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/wognext-site/src/figures/HandsCanvas.tsx#L458-L517) calls `getBoundingClientRect()`, `getComputedStyle()`, and `new DOMMatrix().inverse()` every frame. Reading a compositor-driven CSS `animation-timeline` transform back on the main thread lags **1–2 frames**, desyncing the canvas hand from the spark SVG and DOM clip circle and risking **`> 17 ms` frames** alongside `texSubImage2D` video uploads.
   - Keep `<canvas>` strictly inside the `100svh` **sticky** frame — sizing it to a `220vh` hero wrapper blows a `1440px` DPR-2 framebuffer from ~19 MB to **~46 MB**.
   - Check `1920–2560 px` ultrawides: verify advancing Adam right `126 px` never pulls the flat vertical left crop of `adam-arm-tone.png` on screen.
   - Watch `uLean` + `uArc` ([HandsCanvas.tsx](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/wognext-site/src/figures/HandsCanvas.tsx#L574-L597)): right after a user finishes dragging into the gap, their cursor sits *inside* `sparkReach = 40 px`, causing an immediate jump in `uLean` and non-stop jagged lightning jitter (`uArc` also reads slightly sci-fi/Tesla-coil vs copperplate if left crackling from `gap < 40 px` all the way to `14 px`).
8. **Missing "story" + duplicated mechanic on the page**
   - Stretching one `126 px` arm slide across an entire viewport feels like a *scrubbed transition*, not scrollytelling — nothing changes in words or meaning between `p = 0` and `p = 0.69`.
   - You **already have** `FIG. 7 CALIPER` (`"Close the gap."` / `SCROLL TO CLOSE`) right before Contact. Two scroll-to-close-a-gap sections on one page dilute both.

---

### 3. Concrete changes to make (ranked)

1. **Cut the pin in half on desktop (`~55–65%` vh total: `~45%` reach, `~15%` hold → `~500–580 px`), and disable the pin on phones when hero height exceeds `100svh - header`.** Give phones natural scroll progression (over the hero exiting the viewport) + a clear tap-to-bridge target in the gap so CTAs are never trapped off-screen. **Cut `FIG. 7 CALIPER`** so the hero owns closing the gap.
2. **Drive `reach` as a single JS uniform `uReach` (drop hybrid CSS `animation-timeline` + `getComputedStyle` readback).** Compute `p` in a passive `scroll` listener, latch `met = true` even when scrolled past off-screen, add hysteresis (`re-arm at p < 0.45`), keep `<canvas>` sized to the sticky `100svh` box only, and check `engrave`/`generate` clocks so early scroll smoothly finishes the arrival instead of moving half-drawn ink.
3. **Fix the drag dead-zone & affordance.** If a visitor drags (or clicks/presses `Enter` on a focusable gap button) into contact at `scroll = 0`, smoothly **scroll-advance `window.scrollTo` to `p = 0.7` (or collapse/mark the hold done on next scroll)** *or* swap the post-drag runway into a clean unpin so they don't churn through 1,000 px of dead scroll. Add `setPointerCapture`, `user-select: none`, a subtle hairline drag rail/handle cue on desktop, and a short grace ramp before `uLean` / `uArc` engage on pointer-up.
4. **Fix the load clock & held-frame reliability.** Either trim `ENGRAVE` / `GENERATE` (to `~12–14` beats) or bump `ANSWER.rate` so the red genuinely arrives near `~2.5–3.0 s` before the hint fades in. Pause slightly early (`RED_AT_TIP - 0.15 s`) with a **shader-rendered red tip glow fallback** for iOS Low Power Mode, and throttle/step the idle breathing glow (e.g., 20–30 fps or subtle CSS pseudo-element dot over the gap) instead of repainting the entire WebGL shader at 60 fps while idle.
5. **Add 2–3 tiny scrollytelling state ticks under the gap** (`01 Tools paid for` → `02 People trained on real work` → `+50 hours a week · 25-person example`) so `p = 0 → 0.7` actually communicates *why* the gap closes, not just an arm sliding. Clean up the stale v1 `TIMING` block & contradictory Concept Packet line 19 in [HERO-STORYBOARD.md](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/HERO-STORYBOARD.md#L19-L22).
