import { useEffect, useMemo, useRef, useState } from "react";
import { IDLE, LINE } from "../workline.model";
import { useNear } from "./workline-near";
import "./workline.css";

// Stations of the work line, framed one at a time for the Services plates (FIG. 2 to 4): the same
// drawing as FIG. 5, posed at one moment and cropped by the build to a 5:4 frame. The drawings load
// as the plates near view. Their only motion is idle: the belt creeps and the scan gauge's needle
// settles. It runs only on screen, and not at all under reduced motion.
export type Station = "fit" | "scan" | "output";

const LABELS: Record<Station, string> = {
  fit: "A press seats the Copilot in Outlook cartridge in the email tray, and its paper stack presses down from 30 to 18 hours.",
  scan: "The scan arch's dial reads the email tray at 30 hours a week as a tag plate drops into its holder.",
  output: "The end of the line: the six fitted trays stacked in the output rack, and the hour counter at 50 hours saved a week.",
};

type Art = typeof import("./workline-stations-art");

export function StationFigure({ station }: { station: Station }) {
  const host = useRef<HTMLDivElement>(null);
  const near = useNear(host);
  const [art, setArt] = useState<Art | null>(null);

  useEffect(() => {
    if (!near || art) return;
    let live = true;
    import("./workline-stations-art").then((m) => live && setArt(m));
    return () => {
      live = false;
    };
  }, [near, art]);

  const html = useMemo(() => (art ? { __html: art.STATION_SVG[station] } : undefined), [art, station]);

  useEffect(() => {
    const root = host.current;
    if (!root || !art || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seams = root.querySelector<SVGPathElement>('[data-part="seams"]');
    const needle = root.querySelector<SVGGElement>('[data-part="gauge-needle"]');
    const [dx, dy] = art.STATION_SEAM.screen;
    const period = art.STATION_SEAM.length / (LINE.speed * IDLE.belt);
    let frame = 0;
    let start = 0;
    const tick = (now: number) => {
      if (!start) start = now;
      const t = (now - start) / 1000;
      const share = (t % period) / period;
      seams?.setAttribute("transform", `translate(${(dx * share).toFixed(2)} ${(dy * share).toFixed(2)})`);
      if (needle) needle.style.transform = `rotate(${(Math.sin((t / IDLE.period) * Math.PI * 2) * IDLE.needle).toFixed(2)}deg)`;
      frame = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !frame) frame = requestAnimationFrame(tick);
      if (!entry.isIntersecting && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    io.observe(root);
    return () => {
      io.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [art, station]);

  return (
    <div
      ref={host}
      className="station-figure wl wl-station"
      data-station={station}
      data-lit={(art && art.STATION_LIT[station]) || undefined}
      role="img"
      aria-label={LABELS[station]}
      dangerouslySetInnerHTML={html}
    />
  );
}
