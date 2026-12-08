/**
 * The favicon shows the gap first, and the red point once the hero's hands have met (DIRECTION.md eggs, A2).
 * The site dispatches `wog:met` on window at the hero's contact; the icon swaps once, a cut, never back.
 * With reduced motion there is no meeting to wait for, so the met icon (the one index.html links) stays.
 */
const MET = "/favicon.svg";
const GAP = "/favicon-gap.svg";

export function startFavicon() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"][type="image/svg+xml"]');
  if (!link) return;
  link.href = GAP;
  window.addEventListener("wog:met", () => (link.href = MET), { once: true });
}
