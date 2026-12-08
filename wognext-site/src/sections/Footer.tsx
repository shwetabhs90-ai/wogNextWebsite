import { EMAIL, FOOTER } from "../content";

export function Footer() {
  return (
    <footer className="container footer">
      <span className="number footer-text">{FOOTER.copyright}</span>
      <a className="number footer-text footer-email" href={`mailto:${EMAIL}`}>
        {EMAIL}
      </a>
    </footer>
  );
}
