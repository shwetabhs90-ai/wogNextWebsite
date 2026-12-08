import { EMAIL } from "./content";

/**
 * One plate in the developer console (docs/EGGS.md, A4), for the engineer doing due diligence: the
 * wordmark on the site's paper with its red point, how the page is made, and where to write. Its colours
 * and type come from the page's own tokens, read once at start.
 */
export function printPlate() {
  if (typeof window === "undefined") return;
  const css = getComputedStyle(document.documentElement);
  const t = (name: string) => css.getPropertyValue(name).trim();
  const paper = t("--paper");
  const ink = t("--ink");
  const ink2 = t("--ink-2");
  const signal = t("--signal");
  const mono = t("--font-mono");
  const font = `font-family: ${mono};`;
  // The wordmark line is the plate: paper, a hairline frame, the red point; the notes follow in plain mono
  const frame = `background: ${paper}; border-top: 1px solid ${ink}; border-bottom: 1px solid ${ink}; padding: 6px 0;`;
  console.log(
    `%c ● %cWOGNEXT%c  AI training and consulting for teams %c\n\nSet in Instrument Sans and IBM Plex Mono.\nEvery move keeps one tempo: a 125 ms beat.\nWrite to us: ${EMAIL}`,
    `${font} ${frame} color: ${signal}; border-left: 1px solid ${ink}; padding-left: 4px;`,
    `${font} ${frame} color: ${ink}; font-weight: 600; letter-spacing: 0.08em;`,
    `${font} ${frame} color: ${ink2}; border-right: 1px solid ${ink}; padding-right: 4px;`,
    `${font} color: ${ink2}; line-height: 1.6;`,
  );
}
