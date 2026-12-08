import { useEffect, useState } from "react";
import { NAV, PLAN_HREF, PLAN_LABEL } from "../content";
import { Button, ButtonLink } from "./Button";

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onResize = () => window.innerWidth > 900 && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  return (
    <header className="header" data-scrolled={scrolled} data-open={open}>
      <div className="container header-bar">
        <a className="wordmark" href="#top">
          WogNext
        </a>
        <nav className="header-nav" aria-label="Main">
          {NAV.map((item) => (
            <a key={item.href} className="header-link" href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>
        <ButtonLink href={PLAN_HREF} size="tight" className="header-cta">
          {PLAN_LABEL}
        </ButtonLink>
        <Button
          variant="second"
          size="tight"
          className="menu-btn"
          aria-expanded={open}
          aria-controls="menu-panel"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "Close" : "Menu"}
        </Button>
      </div>
      <div className="header-panel" id="menu-panel" inert={!open}>
        <div className="header-panel-in">
          <nav className="container panel-nav" aria-label="Main">
            {NAV.map((item) => (
              <a key={item.href} className="panel-link" href={item.href} onClick={() => setOpen(false)}>
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </header>
  );
}
