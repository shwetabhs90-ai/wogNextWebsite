// React Plumber rules for the WogNext site. Every family points at src/styles/tokens.css,
// which holds the values in docs/DIRECTION.md section 3 (v2).
const T = "css:src/styles/tokens.css#";

export default {
  decisions: {
    color: {
      from: [
        `${T}--paper`, // page
        `${T}--plate`, // raised plates: figure cards, the form
        `${T}--film`, // the hero film plate only
        `${T}--rule`, // hairlines
        `${T}--rule-strong`, // input borders, second button
        `${T}--ink`, // headings, key text
        `${T}--ink-2`, // body
        `${T}--ink-3`, // labels, captions
        `${T}--signal`, // main button, the counter's lit part
        `${T}--signal-hover`, // main button on hover, 6 % darker
        `${T}--on-signal`, // text on red
        `${T}--hairline-*`, // the line figures, light theme
        `${T}--figure-*`, // the hour counter's four face tones and its halo
      ],
    },
    spacing: {
      from: [
        `${T}--s-*`, // the 4 px scale: 4 to 128
        `${T}--gutter`, // 24 px between columns
        `${T}--side`, // page side margin
        `${T}--section-pad`, // 112 px desktop, 72 px mobile
        `${T}--button-pad`, // 0 20 inside buttons
        `${T}--focus-offset`, // focus ring offset
        `${T}--press`, // buttons press 1 px down
        `${T}--nudge`, // the arrow moves 2 px on hover
        `${T}--rise`, // entrances fade up 12 px
        `${T}--settle`, // content settles 8 px
        `${T}--part`, // the hands part 24 px on scroll
      ],
    },
    size: {
      from: [
        `${T}--container`, // 1240 px
        `${T}--control-h`, // 48 px buttons and inputs
        `${T}--header-h`, // 64 px
        `${T}--hairline`, // 1 px rules
        `${T}--thumb`, // 14 px slider thumb
        `${T}--track`, // 2 px slider track
        `${T}--focus-ring`, // 2 px focus ring
        `${T}--body-measure`, // 60ch text measure
        `${T}--hero-measure`, // 46ch, the hero's lead
      ],
    },
    radius: {
      from: [`${T}--radius`], // 3 px everywhere, no pills
    },
    type: {
      from: [
        `${T}--font-*`,
        `${T}--display-*`,
        `${T}--hero-size`, // the hero's h1, clamp(44px, 6vw, 92px)
        `${T}--h2-*`,
        `${T}--h3-*`,
        `${T}--body-*`,
        `${T}--label-*`,
        `${T}--number-*`,
        `${T}--wordmark-*`,
        `${T}--button-*`,
      ],
    },
    motion: {
      from: [`${T}--dur`, `${T}--ease`, `${T}--dur-grow`, `${T}--stagger`, `${T}--ease-grow`, `${T}--ease-out`, `${T}--ease-in-out`, `${T}--ease-spring`, `${T}--spring-*`, `${T}--dur-*`, `${T}--stagger-*`, `${T}--ease-scroll`, `${T}--at-*`], // 180 ms, cubic-bezier(0.2, 0, 0, 1); 220 ms menu, 30 ms stagger
    },
    z: {
      from: [`${T}--z-*`],
    },
  },
  components: {
    from: "directory:src/components",
  },
  habits: [
    "hover-gate",
    "focus-outline",
    "transition-named",
    "no-ease-in",
    "tracking-em",
    "composited-motion",
    "color-scheme",
    "real-quotes",
  ],
};
