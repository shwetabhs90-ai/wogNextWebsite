import { useEffect, useState } from "react";
import { NAV, PLAN_HREF, PLAN_LABEL, PLAN_SHORT } from "../content";
import { Button, ButtonLink } from "./Button";

/** True while the hero's main button is on screen (one red button per screen). */
function useHeroCtaInView() {
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const el = document.getElementById("hero-cta");
    if (!el) {
      setInView(false);
      return;
    }
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin: "-64px 0px 0px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return inView;
}

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const heroCta = useHeroCtaInView();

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
    <header className="header" data-scrolled={scrolled} data-open={open} data-hero-cta={heroCta}>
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
        {/* Desktop: outline while the hero's red button is in view, red once it has gone. */}
        <ButtonLink href={PLAN_HREF} variant={heroCta ? "second" : "main"} arrow className="header-cta">
          {PLAN_LABEL}
        </ButtonLink>
        {/* Under 900 px: a short red button joins only after the hero's has gone. */}
        <ButtonLink
          href={PLAN_HREF}
          className="header-cta-short"
          aria-hidden={heroCta}
          tabIndex={heroCta ? -1 : undefined}
        >
          {PLAN_SHORT}
        </ButtonLink>
        <Button variant="second" className="menu-btn" aria-expanded={open} aria-controls="menu-panel" onClick={() => setOpen((o) => !o)}>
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
