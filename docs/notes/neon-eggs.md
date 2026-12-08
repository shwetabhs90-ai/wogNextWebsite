Grounded in the live drafting-sheet world (`#F3F2EE` paper, `#121417` ink, `#D2381A` signal, `125 ms` beat) and respecting every cut already locked in [MICRO.md](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/MICRO.md). First, note a live bug caught while checking metadata: both [index.html](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/wognext-site/index.html#L7) (`theme-color="#08090B"`) and [favicon.svg](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/wognext-site/public/favicon.svg) (`#08090B` + `#FF5A36`) are still on the old v1 dark palette.

---

### Part 1 — On-world Easter eggs

- **EE1 — Maxed-out calculator reality check ("Scale full")**
  - *Trigger:* Dragging all three Savings sliders to maximum (`500` people, `6` h/wk, `₹3,000`/h → `1,38,000` h / `₹41.4 crore`).
  - *What happens:* The rate-dial needle pins past the top tick with a **`2-beat` damped shudder** (`±2°`), the drums settle on `138000` (`6 beats`), and the card's bottom-left mono hint crossfades (`1 beat`) to `SCALE FULL · START WITH ONE PILOT TEAM` until any slider moves back.
  - *Why it fits:* Every executive testing an ROI calculator slams all sliders right to try to break it. Meeting that test with calm consulting restraint reinforces anti-hype authority.
  - *Buyer risk:* **None** — actively *builds* trust with a sceptical CFO.
  - *Cost:* **S**

- **EE2 — Röntgen negative plate (`xray` / `Shift+X`)**
  - *Trigger:* Type `xray` (or press `Shift+X`) when focus is outside form fields (`!metaKey && !ctrlKey && !altKey`). `Escape` or repeating restores paper.
  - *What happens:* Page tokens invert from paper-and-ink (`#F3F2EE` / `#121417`) into a dark glass radiograph plate (`#0A0B0D` / `#E8EBEE`) keeping `--signal` `#D2381A`, over a **`4-beat` radial `clip-path` wipe** (or `2-beat` crossfade on low-power devices); `HandsCanvas` receives swapped `uPaper`/`uInk` uniforms. A tiny corner label fades in: `NEGATIVE · ESC FOR PAPER`.
  - *Why it fits:* Turns the drafting sheet into the literal 1895 glass negative — *"looking inside how a company works"*.
  - *Buyer risk:* **Low** — `xray` sequence / `Shift+X` won't trip accidentally while browsing or cutting text (`⌘X`).
  - *Cost:* **S**

- **EE3 — Playable `FIG. 2` Typewriter with AI autocomplete**
  - *Trigger:* Focus `FIG. 2` (`tabIndex={0}` already exists in [ServiceFigure.tsx](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/wognext-site/src/figures/ServiceFigure.tsx#L86)) and type on the keyboard.
  - *What happens:* Each keystroke dips a key (`1 beat`), advances the carriage `2 px`, and inks a short stroke onto the sheet; `Enter` throws the carriage back (`3 beats`, `--ease-out`). After ~10 keys, the red AI module lens flips on (`--signal`, `1 beat`) and completes the line at `2×` speed.
  - *Why it fits:* Literally acts out WogNext's Training offer — human starts the draft, AI finishes the repeat work.
  - *Buyer risk:* **None** — scoped strictly to explicit focus on `FIG. 2`.
  - *Cost:* **M**

- **EE4 — Incrementing `BRIEF N°` & drafted ink stamp**
  - *Trigger:* Clicking send (Gmail / Outlook / mail app) on a non-empty Contact brief.
  - *What happens:* `BRIEF N° 001` increments (`localStorage` integer only, zero PII, wrapped in `try/catch`) rolling `001 → 002` (`2 beats`) on return; beside today's date, a thin hairline mono stamp (`DRAFTED`) lands (`scale(1.06 → 1)`, `opacity: 0 → 0.85`, `1 beat` snap).
  - *Why it fits:* Makes the printed correspondence brief behave like a numbered press sheet.
  - *Buyer risk:* **Very low** — looks disciplined and confirms a draft was generated.
  - *Cost:* **S**

- **EE5 — Working drive-motor clutch knob on `FIG. 5 THE WORK LINE`**
  - *Trigger:* Click the small knurled drive-motor knob at the left end of the bench.
  - *What happens:* Cycles belt pace `1× → 2× → paused` (`2-beat` eased speed ramp, knob turns `45°` per detent), flashing `BELT 2×` / `BELT HELD` / `BELT 1×` for `8 beats` in the card's bottom-left hint.
  - *Why it fits:* Drawn knobs on an instrument sheet should work when touched (same spirit as `V3`'s reset knob in [MICRO.md](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/MICRO.md#L11)).
  - *Buyer risk:* **None** — useful if an L&D lead freezes the line during a team screen-share.
  - *Cost:* **S–M**

- **EE6 — Hero sustained hold in the gap**
  - *Trigger:* Press-and-hold (`8 beats` / `1 s`) inside the fingertip gap after contact.
  - *What happens:* Fingertips pull gently to `minGap` without ever touching (`4 beats`, spring `170/26`), red holds warm at Adam's tip, and a quiet thin hairline pulse radiates every `8 beats` until release (`4 beats` settle).
  - *Why it fits:* Reinforces the fresco rule — close the gap without collapsing human agency.
  - *Buyer risk:* **None** (watch conflict if v3 adds touch-tap replay — distinguish short tap `< 250 ms` vs hold).
  - *Cost:* **S**

- **EE7 — 12-column registration grid (`Shift+G`)**
  - *Trigger:* `Shift+G` outside form inputs.
  - *What happens:* Fades in faint `1 px` `rgba(210, 56, 26, 0.14)` 12-column grid rails, outer registration ticks, and container edges (`opacity: 0 → 1`, `2 beats`, `pointer-events: none`).
  - *Why it fits:* Reveals the actual `1240 px` drafting grid for visiting designers and engineers.
  - *Buyer risk:* **Low** — requires explicit `Shift+G`.
  - *Cost:* **S**

- **EE8 — Historical anniversary line in colophon (`22 Dec` / `1 Nov`)**
  - *Trigger:* Visitor's local date (like `printedToday()` in [Contact.tsx](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/wognext-site/src/sections/Contact.tsx#L14)) matches `22 Dec` (Röntgen's first ringed-hand radiograph, 1895) or `1 Nov` (Sistine Chapel ceiling unveiled, 1512).
  - *What happens:* Silent static `Fine` note appended to the footer colophon (`--ink-3`, zero animation).
  - *Why it fits:* Book-publisher erudition referencing the hero's exact two sources.
  - *Buyer risk:* **None**.
  - *Cost:* **S**

- **EE9 — `view-source` blind-leaf colophon**
  - *Trigger:* `⌘⌥U` / `Ctrl+U` in [index.html](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/wognext-site/index.html).
  - *What happens:* A single ruled monospaced HTML comment naming the typefaces, `125 ms` tempo, single WebGL surface, and `enquiries@wognext.com` (no internal AI skill names, no ASCII cartoons).
  - *Why it fits:* Like the colophon leaf of a printed monograph.
  - *Buyer risk:* **None**.
  - *Cost:* **S**

---

### Part 2 — The "and such"

- **A1 — A4 Print stylesheet (`@media print`)** *(real conversion tool, not just a perk)*
  - *Trigger:* `⌘P` / `Ctrl+P` / Save as PDF.
  - *What happens:* `@page { size: A4; margin: 16mm; }` (India uses A4, not US Letter). Hides sticky header/nav/interactive buttons; swaps live WebGL/video for static baked engraving + X-ray poster + `+50 hours a week`; expands **all 4 FAQ `<details>`**; prints **all 4 `How it works` steps and both tables** (not only the active tab); freezes the visitor's **actual chosen Savings inputs and ₹ readout** as a ruled table; keeps `BRIEF N°` as real blank printable writing lines with `enquiries@wognext.com`; `#000` on `#fff`, `break-inside: avoid` on figures. Zero motion.
  - *Meaning & risk:* Indian HR/L&D and procurement leads constantly Save-as-PDF to forward vendor shortlists to CFOs. **Negative risk — lifts conversion.**
  - *Cost:* **M**

- **A2 — Favicon + `theme-color` fix + post-contact red point**
  - *Trigger:* First load (static) + hero contact event (one-shot swap).
  - *What happens:* Fix `theme-color` in [index.html](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/wognext-site/index.html#L7) to `#F3F2EE`. Replace stale `#08090B`/`#FF5A36` [favicon.svg](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/wognext-site/public/favicon.svg) with two opposing fine `#121417` hairline bars meeting across a tiny gap on `#F3F2EE` paper (with embedded `@media (prefers-color-scheme: dark)` so it reads in dark tabs). Once hero contact fires, swap once (`1 beat` cut, never looping) to place a crisp `#D2381A` dot inside the gap.
  - *Meaning & risk:* Condenses the entire brand mark into `32×32` and fixes two visible v1 leftovers. **Zero risk.**
  - *Cost:* **S**

- **A3 — 404 page (`dist/404.html` on Cloudflare Pages)**
  - *Trigger:* Any unknown path (e.g. a mistyped forwarded link like `/training`).
  - *What happens:* `FIG. 404  MISSING SHEET` — same `#F3F2EE` paper, header, an empty `--plate` frame with subtle registration hairlines (lightweight, no heavy SVG/WebGL chunks), one calm line, and a single `--signal` button back to `/`. Optional `2-beat` hairline reveal.
  - *Meaning & risk:* Treats a dead link like a missing plate in an instrument catalogue. **Zero risk** — protects authority on broken links.
  - *Cost:* **S**

- **A4 — Developer console plate (`main.tsx`)**
  - *Trigger:* Opening DevTools (`F12` / `⌘⌥I`).
  - *What happens:* One single styled `%c` `console.log` mirroring the site's exact tokens (`#F3F2EE` bg, `#121417` border & ink, `#D2381A` square, `IBM Plex Mono`): `WOGNEXT` · single-line craft note (`125 ms beat · single WebGL canvas · Shift+G for grid`) + `enquiries@wognext.com`. No internal tool/skill names.
  - *Meaning & risk:* Quietly impresses IT/engineering reviewers doing vendor due diligence. **Zero risk.**
  - *Cost:* **S**

- **A5 — Keyboard shortcuts (`g` chords + `?` keycard)**
  - *Trigger:* Non-modifier keys outside `<input>`/`<textarea>`/`<select>` (`!metaKey && !ctrlKey && !altKey`).
  - *What happens:* Use **two-key chords** (`g` then `s`/`h`/`v`/`f`/`c`/`t` → jump to section via `markJump()`) to stay **WCAG 2.1.4 compliant** (avoiding accidental bare single-letter misfires); `1`–`4` changes steps only while `#how` is focused/in view; `?` opens a minimal mono hairline cheat-sheet (`1 beat`, `opacity` + `translateY(4px → 0)`, closes on `Escape`).
  - *Meaning & risk:* Crisp power-user feel without interrupting assistive tech or typing. **Low risk** if chords + focus guards are strict.
  - *Cost:* **S**

- **A6 — Page title when tab is hidden (`visibilitychange`)**
  - *Recommendation:* **Leave steady** (`WogNext · AI training and consulting for teams`). *Only* acceptable variant: if the user actively dragged the Savings sliders before switching tabs, calmly prepend their own saved figure (`WogNext · 3,450 h/yr`) so they can locate the tab while comparing vendors.
  - *Risk:* Begging copy (`"Come back!"`) = **High risk** (looks desperate). Steady/numeric = **Zero risk**.
  - *Cost:* **S**

---

### Ranked list

1. **A1** — A4 Print stylesheet (**M**)
2. **A2** — Paper/ink SVG favicon + `theme-color` fix + post-contact red gap dot (**S**)
3. **A3** — `FIG. 404  MISSING SHEET` page (**S**)
4. **EE1** — Maxed calculator needle shudder + `START WITH ONE PILOT TEAM` (**S**)
5. **A4 + EE9** — Styled console plate + HTML `view-source` colophon (**S**)
6. **EE4** — Incrementing `BRIEF N°` + `DRAFTED` ink stamp (**S**)
7. **EE2** — `xray` / `Shift+X` Röntgen negative plate (**S**)
8. **EE5** — Work Line drive-motor knob (`1× / 2× / hold`) (**S–M**)
9. **EE3** — Playable `FIG. 2` Typewriter with AI autocomplete (**M**)
10. **EE7** — `Shift+G` 12-column registration grid (**S**)
11. **EE6** — Hero long-press sustained pulse in gap (**S**)
12. **A5** — `g`-chord keyboard shortcuts + `?` card (**S**)
13. **EE8** — `22 Dec` / `1 Nov` colophon anniversary line (**S**)
14. **A6** — Hidden tab title *(steady default; skip or passive savings figure only)* (**S**)

---

### Ship three · Refuse the rest

- **The 3 to ship first:**
  1. **A1 — A4 Print stylesheet** (real B2B procurement utility *and* the ultimate fulfillment of the printed-sheet concept).
  2. **A2 — Updated paper/ink SVG favicon + `theme-color` fix + post-contact red gap dot** (fixes live dark-mode remnants in 20 lines and lands an effortless micro-delight).
  3. **EE1 — Maxed-out calculator needle shudder + `START WITH ONE PILOT TEAM`** (the single easter egg real CFOs/L&D buyers will actually trigger, and it builds trust instead of breaking it).
  *(If you treat A1/A2/A3 as baseline production hygiene, your 3 pure easter eggs are **EE1**, **EE2 (`xray` negative plate)**, and **EE4 (`BRIEF N°` + stamp)**.)*

- **Refuse (do not ship):**
  - **Cutesy/begging hidden-tab `<title>`** (*"Your AI tools miss you"*, *"Come back!"*) — D2C spam energy that cheapens consulting authority.
  - **Konami code, confetti, emoji rain, dancing bots** — wrong buyer, instant startup cringe.
  - **Calculator joke numbers (`42`, `69`, `420`, `1337`, `9000`)** — embarrassing if hit live on a boardroom screen-share.
  - **Novelty tray on `FIG. 5`** (chai cup / pizza / cat riding the conveyor) — undermines seriousness on your flagship operational diagram.
  - **Glitch / Matrix / "AI takeover" effects** — fuels employee replacement anxiety and clashes with Responsible AI.
  - **Continuously animated favicon / scrolling tab title** — wastes CPU and looks shady.
  - **Unmodified global single-letter shortcuts (`s`, `h`, `x`, `c`)** — violates WCAG 2.1.4 and trips stray keystrokes/voice tools.
  - **Sound effects / typewriter clacks** — disruptive in open offices and Zoom calls.
  - **Internal AI skill/agent names in DevTools console or `view-source`** — same fourth-wall rule as the footer colophon.
