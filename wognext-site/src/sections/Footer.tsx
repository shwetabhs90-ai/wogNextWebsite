import { useState } from "react";
import { EMAIL, FOOTER } from "../content";
import { Icon } from "../components/Icon";

/**
 * The footer on the page's 12 columns (DIRECTION.md, Rhythm and hierarchy: the end of the page): the
 * wordmark and what WogNext does (1 to 6), the page's sections (7 to 9), the address (10 to 12); then
 * the bottom band with the colophon in Fine and the small print.
 */
/** Today's anniversary line, if today (on the visitor's own clock) is one of the two days */
function onThisDay() {
  const d = new Date();
  return FOOTER.onThisDay[`${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`];
}

export function Footer() {
  const [anniversary] = useState(onThisDay);
  return (
    <footer className="container footer">
      <div className="grid footer-main">
        <div className="footer-brand">
          <a className="footer-wordmark" href="#top">
            WogNext
          </a>
          <p className="small footer-tagline">{FOOTER.line}</p>
        </div>
        <nav className="footer-group footer-nav" aria-label="Footer">
          <h2 className="label">{FOOTER.siteLabel}</h2>
          <ul className="footer-links">
            {FOOTER.links.map((link) => (
              <li key={link.href}>
                <a className="small footer-link draw-line" href={link.href}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="footer-group footer-contact">
          <h2 className="label">{FOOTER.contactLabel}</h2>
          <div className="footer-address">
            <a className="small footer-link draw-line" href={`mailto:${EMAIL}`}>
              {EMAIL}
            </a>
            <p className="small footer-where">{FOOTER.where}</p>
          </div>
        </div>
      </div>
      <div className="grid footer-base">
        <p className="fine footer-colophon">
          {FOOTER.colophon}
          {anniversary && <span className="footer-anniversary">{anniversary}</span>}
        </p>
        <p className="label footer-small">
          <span>{FOOTER.copyright}</span>
          <a className="footer-top draw-line" href="#top">
            {FOOTER.top}
            <Icon name="arrow-up" size={12} />
          </a>
        </p>
      </div>
    </footer>
  );
}
