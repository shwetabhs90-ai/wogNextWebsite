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

## Open gaps
- Proof that only WogNext can supply: trainer names, a city, a phone number, named clients, a sample agenda, prices.
- A booking link, so "Get a plan for your team" can go straight to a calendar.
- Answers to the buyer questions only WogNext can give: NDAs and data handling (DPDP), batch sizes, on-site cities.
- The example team in How it works uses illustrative numbers. Real ones from a client would be stronger.
- The hero film is not rendered yet: the robot is being reposed as God's hand, and the stills go to the owner before the render.

## Shipped · 2026-W50
- (nothing shipped yet; the new site runs locally at http://localhost:5481)
