SUCCESS
### 1. Does it land expertise or read like a clever toy?

**It lands *craft* (memorable, not slop), not yet *consulting expertise*.** Unifying the drawings under `anatomy` and anchoring `How it works` to one data model (`workline.model.ts`) is a big step up over v1. Still, a 120–160 part isometric conveyor belt proves you can build interactive graphics — not that you can roll out Copilot inside a 500-person Indian company without hitting IT security, dirty ERP data, or dead adoption at day 60.

What holds it back and would make it land harder:
- **Steps 03 and 04 go empty.** Steps `01` and `02` show structured tables; `03 Train and build` and `04 Sustain` drop to two sentences of prose — right at the two phases clients actually pay for. Put a concrete artifact under all four tabs (e.g., `03`: sample 2-hour role workshop agenda + one before/after prompt/flow; `04`: a 30/60/90-day adoption scorecard).
- **No timeline or buyer commitment.** Add phase duration and client time required (`Week 1 · ~4 hrs of lead interviews`, `Week 2`, `Weeks 3–4`, `Days 30–90`) plus exact tangible deliverables.
- **No governance or ₹ lens.** A CIO asks about data boundaries/NDA; a CFO asks about licence cost vs hours recovered. Neither appears in any step.
- **Table UX trap:** Auto-advancing every `6 s` while someone reads a 6-row table will yank them off the tab mid-read — pause on hover/focus inside the panel, not only on click/key.
- **Residual theme split:** Every `anatomy` figure is now **light theme**, while the hero is still a dark `radiograph-kit` X-ray video. If the page moved to light, fine — otherwise light drawings on `#08090B` clash. Also, cropping stations into Services (`FIG. 2–4`) right above `FIG. 5` spoils the surprise of the centrepiece unless framed as tight macro details.

### 2. The example team table: credible? What would a buyer doubt?

**A sharp CFO or CIO will poke five holes in it immediately:**

1. **Savings are unrealistically high (63% average, every task 53%–75%).** `60 h → 22 h` leaves almost no time for verification, exceptions, or source-data cleanup. `Weekly sales report: 8 h → 2 h` (**75% cut**) invites eye-rolls — most of those 8 hours are chasing messy inputs across CRM/Tally/SAP, not writing Excel formulas. Realistic benchmarks sit around **30–45%** with explicit human review time.
2. **Wrong tool on `Policy and contract lookups`.** Listing `Copilot in Word` for cross-document lookups is a technical mistake a CIO will catch immediately — Word operates on one open document. That job belongs to **Microsoft 365 Copilot Chat / SharePoint agent** (or Claude Projects / enterprise search).
3. **Oversimplified `Invoice data entry` (`Power Automate`, 70% cut).** Indian vendor invoices are messy PDFs/scans (GSTIN, HSN codes, mixed templates) feeding Tally/Zoho/SAP. Plain Power Automate can't read them without **AI Builder / OCR credits + ERP connectors + exception routing**.
4. **Frankenstein team & broken math vs the Savings calculator.** Sales (`proposals`), support (`customer email`), finance/AP (`invoices`), and legal/HR (`contracts`) aren't one "team of 25." Per person, `12 h/wk` of meeting notes is only ~29 min/person/week. Worse: `38 h back ÷ 25 people = 1.52 h/person/week` — **half** of the Savings calculator's own default (`3 h/person/week` = `75 h/wk` for 25 people) right below it in [DIRECTION.md](file:///Users/vijaysingh/unlocalhosted/wogNextWebsite/docs/DIRECTION.md#L147).
5. **Internal mismatches.**
   - **6 tools vs 5 cartridges:** The table lists 6 tool entries (4 Copilot apps + Power Automate + `ChatGPT or Claude`), yet Station 3 specifies *"five AI cartridges"* (likely the 5 Tools-strip names, except Gemini isn't used and 4 trays share Copilot). Also pick `ChatGPT` *or* `Claude` — `"or"` reads indecisive.
   - **Tie at #1 in `02 Prioritise`:** Both `Meeting notes` (`12 → 4`) and `Customer email replies` (`15 → 7`) save **8 h/wk**, making `"biggest saving first"` ambiguous without a tie-breaker.
   - **Missing column promised by prose:** `02` says *"and how hard it is to set up"*, then omits Setup effort from its table (`Task, Hours saved a week, Tool`).

### 3. Machine metaphors: instant vs needs words

- **Reads instantly:**
  - **Scan arch (`01 Discover`)** — sweeping lit bar + gauge + tag drop reads cleanly as inspect/measure/tag.
  - **Hour counter + rising needle (`04 Sustain`)** — self-explanatory tally and adoption lift.
- **Works only with fixes:**
  - **Object height = hours** — instant on **stackable paper** (report stack, envelope bundle), where pressing down visibly shrinks the pile. Fails on rigid single objects (spreadsheet board, single clipboard, spiral notepad) unless they hold visible sheet stacks. Also, `6 h` vs `8 h` vs `9 h` vs `10 h` is too subtle at 2:1 full width (~300 px per station on desktop) — exaggerate thickness deltas. *(Side note: paper envelopes for customer emails reads slightly dated, though recognizable.)*
- **Needs words (won't read visually alone):**
  - **Ranking rack (`02 Prioritise`)** — a lift arm shelving trays beside a belt looks like warehouse storage/buffering, not ROI ranking. Because the tallest tray (`15 h` emails) only *ties* a shorter tray (`12 h` notes) on savings (`8 h`), visual height even contradicts shelf order.
  - **Notched AI cartridges (`03 Train and build`)** — telling 5 tiny isometric cartridges apart *"by their notch profiles, not by text"* is completely invisible at `1440px` (and hopeless on mobile). Conceptually, stamping a cartridge into a tray communicates **automation/software install**, *not* **human training** (your core product). It needs an explicit live readout label when seated.

### 4. Panel copy: machine-written or vague lines

- `"How an engagement runs"` — stiff nominalisation; try `"How four weeks with us work"`.
- `"Follow an example team's week through it. Pick a step to see what we do there and what you get."` — robotic museum-plaque tone (`"through it"` has an awkward antecedent).
- `"A map of your team's week, task by task."` (`01`) — vague `"map"`; name the file/output (e.g., *a task-and-hours audit sheet by role*).
- `"how much AI can take over"` (`02`) — stiff phrasing *and* triggers job-replacement anxiety (`"how much AI can draft or automate"` lands better).
- `"A ranked list, biggest saving first."` (`02`) — naive; real consulting ranks by saving *against* setup effort and data risk.
- `"Where a task is the same every week, we build an automation for it."` (`03`) — flat, oversimplified rule.
- `"People who use the tools on their real work, and automations for the repeat jobs."` (`03`) — **weakest line in the spec.** That's an aspiration, not a deliverable. State what the client keeps: recorded role sessions, prompt playbook on their files, tested workflows with handover docs.
- `"We track who uses the tools and how much time comes back, coach your champions, and fix what isn't working."` (`04`) — LLM rule-of-three (`track / coach / fix`), hand-wavy ending (`"fix what isn't working"`), and `"who uses the tools"` sounds slightly surveillance-y without clarifying aggregate telemetry.
- `"A running count of adoption and hours returned."` (`04`) — robotic (`"hours returned"`). Pick one term across the page — right now it mixes `hours saved`, `hours back`, and `hours returned`.
- `"An example team of 25. The numbers are illustrative."` — dry legal tone; state the team type and point back to step 01.
- **Static readout bug:** Always showing `Weekly sales report  8 h → 2 h` leaks the step-03 answer during steps `01` and `02`. Scope the readout to the active station (`8 h/wk now` → `saves 6 h/wk · #4` → `+Copilot Excel · 8 h → 2 h` → `+6 h/wk logged`).

### 5. Top three changes, ranked

1. **Fix `workline.model.ts` so a CFO and CIO trust it.**
   Model one plausible team (or label it a 25-person cross-functional pilot), dial cuts down from **63%** to a defensible **30–45%** with review time intact, add one **Setup effort** column (`Quick win` / `IT build`) to `02`, break the `8 h` tie, fix `Copilot in Word` → `M365 Copilot Chat / SharePoint`, note OCR/AI Builder nuance on invoice entry, align the **5 cartridges** with the actual tools in the table, and match the team-of-25 savings rate to the Savings calculator's default right below it.
2. **Put concrete deliverables and durations in every step panel (especially `03` and `04`).**
   Add week/duration tags and client-time effort to all four tabs. Give `03` a real mini-artifact (sample role agenda / prompt pattern / NDA & data boundary note) and `04` a 30/60/90-day scorecard preview. Rewrite `WHAT YOU GET` into tangible artifacts clients take away.
3. **Make the machine self-explanatory at `1×` and fix interaction friction.**
   Use visibly stackable volumes on all 6 trays so height = hours reads consistently; drop invisible cartridge notch coding in favour of step-aware readout labels (`+Copilot Excel`, `Rank #1 · saves X h`); pause the `6 s` auto-tour on panel hover/focus (and sync it closer to the tray dwell cycle); resolve the light-theme `anatomy` vs dark hero X-ray split. *(Plus keep fixing the v1 conversion blockers — real form endpoint, calendar link, `Enquires@` typo, real bios/proof — ahead of polishing 160 SVG parts.)*


---
Art director's response (2026-12-08):
- Agreed and changed: the example model (one finance and operations team, cuts of 40 to 46 %, 2 h per person to match the calculator, no ties, a Setup column, Microsoft 365 Copilot Chat for lookups, AI Builder for invoices, six cartridges for six tools); readouts per station; the tour pauses on panel hover and focus; every tray is a paper stack with an exaggerated height scale; Services figures become tight close-ups; "hours saved" everywhere; panel copy rewritten with tangible deliverables.
- Not changed: durations and client-time per step (we can't invent them; asked the owner); the cartridge metaphor stays, with the readout naming the tool and the panel explaining training. The robot-hand hero stays for the owner's call at the stills gate.
