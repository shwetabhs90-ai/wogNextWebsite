import { useEffect, useMemo, useRef, useState } from "react";
import { beat, stillMotion } from "./workline-motion";
import { useNear } from "./workline-near";
import "./workline.css";
import "./services.css";

// The Services figures (FIG. 2 to 4), one per way of working: the typewriter (training), the balance
// (consulting) and the gear train (transformation). Each acts out its service once as its card is
// half in view, left to right one beat apart, and again on hover or keyboard focus; otherwise it
// idles slowly. The drawings load as the cards near view. Under reduced motion each rests at its
// drawn pose.
export type ServiceKind = "typewriter" | "balance" | "gears";

/** Left to right on the page: the order they play in as the section arrives. */
const ORDER: Record<ServiceKind, number> = { typewriter: 0, balance: 1, gears: 2 };

const LABELS: Record<ServiceKind, string> = {
  typewriter:
    "A desk typewriter with a small AI module clipped to its side. A line types itself key by key; when the module's lens lights, the typing doubles and the lines complete themselves.",
  balance:
    "A beam balance: a ream of paper, the hours of work, in one pan, and licence cards, the cost, in the other. Released, the beam swings and settles tipped toward the paper: the work outweighs the cost.",
  gears:
    "A gear train from a small pilot gear to the largest. The pilot starts, and each larger gear drops into mesh in turn until the whole train turns.",
};

// EE3: the typewriter can be typed on (not under reduced motion, where it holds still); its label says so.
const TRY = "Focus it and type to try it.";

type Live = typeof import("./services-live");
type Player = import("./services-live").Player;

export function ServiceFigure({ kind }: { kind: ServiceKind }) {
  const host = useRef<HTMLDivElement>(null);
  // The three drawings share one 70 KB script. They sit just under the hero, about 400 px below the first
  // screen, so they load on the first scroll rather than alongside the film.
  const near = useNear(host, "300px 0px");
  const [live, setLive] = useState<Live | null>(null);
  const player = useRef<Player | null>(null);

  useEffect(() => {
    if (!near || live) return;
    let alive = true;
    import("./services-live").then((m) => alive && setLive(m));
    return () => {
      alive = false;
    };
  }, [near, live]);

  const html = useMemo(() => (live ? { __html: live.SERVICE_SVG[kind] } : undefined), [live, kind]);

  useEffect(() => {
    const root = host.current;
    if (!root || !live) return;
    player.current = live.startFigure(root, kind);
    return () => {
      player.current?.dispose();
      player.current = null;
    };
  }, [live, kind]);

  // The card arrives: once 15 % of the figure is in view it plays, a beat after the one on its left
  // (as useArrival: a phone never waited on a blank card).
  useEffect(() => {
    const root = host.current;
    if (!root || !live || stillMotion()) return;
    let timer = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < 0.15) return;
        io.disconnect();
        timer = window.setTimeout(() => player.current?.play(), ORDER[kind] * beat());
      },
      { threshold: [0.15] },
    );
    io.observe(root);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, [live, kind]);

  const play = () => player.current?.play();

  // EE3: the typewriter can be typed on while it has focus, and only then: each key a letter, Enter a
  // carriage return. Shortcuts (with Ctrl, Cmd or Alt) and Tab pass through.
  const onKeyDown = (e: React.KeyboardEvent) => {
    const p = player.current;
    if (!p?.type || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Enter") {
      e.preventDefault();
      p.enter?.();
    } else if (e.key.length === 1) {
      e.preventDefault();
      p.type(e.key);
    }
  };

  // The whole card plays its machine: once each time the pointer or focus comes into it (moving
  // about inside it doesn't replay). A tap on the figure replays it on touch.
  useEffect(() => {
    const card = host.current?.closest<HTMLElement>(".service");
    if (!card) return;
    let focused = false;
    const onEnter = () => player.current?.play();
    const onFocusIn = () => {
      if (!focused) player.current?.play();
      focused = true;
    };
    const onFocusOut = (e: FocusEvent) => {
      if (!card.contains(e.relatedTarget as Node | null)) focused = false;
    };
    card.addEventListener("pointerenter", onEnter);
    card.addEventListener("focusin", onFocusIn);
    card.addEventListener("focusout", onFocusOut);
    return () => {
      card.removeEventListener("pointerenter", onEnter);
      card.removeEventListener("focusin", onFocusIn);
      card.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  return (
    <div
      ref={host}
      className="sv"
      data-figure={kind}
      role="img"
      tabIndex={0}
      aria-label={kind === "typewriter" && !stillMotion() ? `${LABELS[kind]} ${TRY}` : LABELS[kind]}
      onClick={play}
      onKeyDown={kind === "typewriter" ? onKeyDown : undefined}
      onBlur={kind === "typewriter" ? () => player.current?.blur?.() : undefined}
      dangerouslySetInnerHTML={html}
    />
  );
}
