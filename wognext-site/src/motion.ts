// The page's motion switch (DIRECTION.md, Motion). Nothing is hidden unless motion is on:
// `startMotion` adds the `motion` class to <html> before the first paint, and only when the visitor
// hasn't asked for reduced motion. Without it (or without script) the page is simply complete.

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Call before the first render. */
export function startMotion() {
  if (reducedMotion()) return;
  document.documentElement.classList.add("motion");
}
