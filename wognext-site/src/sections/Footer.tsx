import { EMAIL, FOOTER } from "../content";

export function Footer() {
  return (
    <footer className="container footer">
      <div className="grid footer-main">
        <div className="footer-brand">
          <div className="footer-mark">
            <a className="wordmark" href="#top">
              WogNext
            </a>
            <p className="footer-text">{FOOTER.line}</p>
          </div>
          <p className="footer-text footer-colophon">{FOOTER.colophon}</p>
        </div>
        <nav className="footer-nav" aria-label="Footer">
          <h2 className="label">{FOOTER.siteLabel}</h2>
          <ul className="footer-links">
            {FOOTER.links.map((link) => (
              <li key={link.href}>
                <a className="footer-link draw-line" href={link.href}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="footer-contact">
          <h2 className="label">{FOOTER.contactLabel}</h2>
          <a className="footer-link footer-email draw-line" href={`mailto:${EMAIL}`}>
            {EMAIL}
          </a>
        </div>
      </div>
      <div className="footer-base">
        <span className="number footer-text">{FOOTER.copyright}</span>
        <a className="number footer-text footer-top draw-line" href="#top">
          {FOOTER.top} ↑
        </a>
      </div>
    </footer>
  );
}
