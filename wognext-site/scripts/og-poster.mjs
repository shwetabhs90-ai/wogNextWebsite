// The share layout, shared by the picture and the video: the hero as a poster. The page draws everything
// with its own fonts and tokens; this hides what a poster doesn't need (the nav, the button, the small
// print, the lead and buttons) and sets the payoff a step larger, so it reads at a feed's half size.
export const POSTER = `
  .header { position: absolute; inset: 0 0 auto; background: transparent; }
  .header::after, .header-nav, .header-cta, .header-cta-short, .menu-btn { display: none !important; }
  .hero { min-height: 100svh; padding-block: var(--s-6) var(--s-5); }
  .hero-head > .label, .hours-caption, .hero-foot { display: none; }
  html { scrollbar-width: none; }
  .hours-big { font-size: var(--display-size); }
  .hours-unit { font-size: var(--h2-size); }
`;
