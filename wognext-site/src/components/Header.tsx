import { useEffect, useRef, useState } from "react";
import { NAV, PLAN_HREF, PLAN_LABEL, PLAN_SHORT } from "../content";
import { Button, ButtonLink } from "./Button";
import { Icon } from "./Icon";

/**
 * True while any main (red) button outside the header is on screen: one red button per screen.
 * Every `.btn-main` in the page is watched, including ones that mount later.
 */
function useOtherMainInView() {
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const seen = new Set<Element>();
    const visible = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target);
          else visible.delete(e.target);
        }
        setInView(visible.size > 0);
      },
      { rootMargin: "-64px 0px 0px 0px" },
    );
    // The header starts outlined and turns red only on the observer's own report that no other main
    // button is in view: deciding before that report would flash it red on the first frame.
    const scan = () => {
      document.querySelectorAll(".btn-main").forEach((el) => {
        if (seen.has(el) || el.closest(".header")) return;
        seen.add(el);
        io.observe(el);
      });
      let removed = false;
      for (const el of seen) {
        if (!el.isConnected) {
          seen.delete(el);
          visible.delete(el);
          io.unobserve(el);
          removed = true;
        }
      }
      if (seen.size === 0) setInView(false); // no other main button anywhere: the header's is the one
      else if (removed) setInView(visible.size > 0);
    };
    scan();
    // Rescan only when nodes with a main button come or go (the figures rewrite their own markup
    // every frame, and that must not cost a page scan).
    const touchesButton = (nodes: NodeList) =>
      [...nodes].some((n) => n instanceof Element && (n.matches(".btn-main") || n.querySelector(".btn-main")));
    const mo = new MutationObserver((records) => {
      if (records.some((r) => touchesButton(r.addedNodes) || touchesButton(r.removedNodes))) scan();
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      io.disconnect();
    };
  }, []);
  return inView;
}

/** px of scroll that closes the open menu */
const SCROLL_CLOSES = 40;

const SECTIONS = NAV.map((item) => item.href.slice(1));

/** The section being read: the one crossing a thin band 40 % down the screen (none over the hero or contact) */
function useCurrentSection() {
  const [current, setCurrent] = useState<string | null>(null);
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setCurrent(e.target.id);
          else setCurrent((c) => (c === e.target.id ? null : c));
        }
      },
      { rootMargin: "-40% 0px -59% 0px" },
    );
    SECTIONS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);
  return current;
}

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const otherRed = useOtherMainInView();
  const current = useCurrentSection();
  const headerRef = useRef<HTMLElement>(null);

  // Set the open state on the header in the tap itself, so the grow starts on that frame rather than
  // waiting for React to render; React then renders the same value.
  const toggle = () => {
    const next = !open;
    headerRef.current?.setAttribute("data-open", String(next));
    setOpen(next);
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The open menu closes on Escape (focus goes back to the button), on a tap outside the header, and on a
  // scroll of more than 40 px: the reader has moved on.
  useEffect(() => {
    if (!open) return;
    const header = headerRef.current;
    // The panel grows inside the sticky header, and the browser scrolls by as much to keep the page still;
    // that is not the reader scrolling, so the header's own growth is taken off.
    const from = window.scrollY;
    const tall = header?.offsetHeight ?? 0;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      header?.querySelector<HTMLElement>(".menu-btn")?.focus({ preventScroll: true });
    };
    const onResize = () => window.innerWidth > 900 && setOpen(false);
    const onPointer = (e: PointerEvent) => {
      if (header && !header.contains(e.target as Node)) setOpen(false);
    };
    const onScroll = () => {
      const grew = (header?.offsetHeight ?? tall) - tall;
      if (Math.abs(window.scrollY - from - grew) > SCROLL_CLOSES) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [open]);

  return (
    <header ref={headerRef} className="header" data-scrolled={scrolled} data-open={open} data-other-red={otherRed}>
      <div className="container header-bar">
        <a className="wordmark" href="#top">
          WogNext
        </a>
        <nav className="header-nav" aria-label="Main">
          {NAV.map((item) => (
            <a
              key={item.href}
              className="header-link"
              href={item.href}
              aria-current={current === item.href.slice(1) ? "location" : undefined}
            >
              <span className="draw-line">
              {item.label}
              </span>
            </a>
          ))}
        </nav>
        {/* Desktop: outline while another red button is in view, red when none is. */}
        <ButtonLink href={PLAN_HREF} variant={otherRed ? "second" : "main"} arrow className="header-cta">
          {PLAN_LABEL}
        </ButtonLink>
        {/* Under 900 px: a short red button joins only when no other red button is in view. */}
        <ButtonLink
          href={PLAN_HREF}
          className="header-cta-short"
          aria-hidden={otherRed}
          tabIndex={otherRed ? -1 : undefined}
        >
          {PLAN_SHORT}
        </ButtonLink>
        <Button variant="second" className="menu-btn" aria-expanded={open} aria-controls="menu-panel" onClick={toggle}>
          <Icon name={open ? "close" : "menu"} />
          {open ? "Close" : "Menu"}
        </Button>
      </div>
      <div className="header-panel" id="menu-panel" inert={!open}>
        <div className="header-panel-in">
          <nav className="container panel-nav" aria-label="Main">
            {NAV.map((item, i) => (
              <a
                key={item.href}
                className="panel-link"
                href={item.href}
                style={{ ["--i" as string]: i }}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </header>
  );
}
