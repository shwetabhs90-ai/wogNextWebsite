import { useEffect, useMemo, useRef, useState } from "react";
import { arrivedFast, beat, stillMotion } from "./workline-motion";
import { useNear } from "./workline-near";
import "./workline.css";

// Stations of the work line, framed one at a time for the Services plates (FIG. 2 to 4): the same
// drawing as FIG. 5, cropped by the build to a 5:4 frame, and run by the same engine. Each plays its
// station's action once as the section arrives, left to right one beat apart, so the three ways of
// working are shown working: the press seats a cartridge (training), the arch scans a stack
// (consulting), the rack takes a finished tray (transformation). Hover or keyboard focus runs it again;
// otherwise each idles slowly. The drawings load as the plates near view. Under reduced motion, or
// when the section arrives by a jump or a fast scroll, each rests at a readable pose.
export type Station = "fit" | "scan" | "output";

/** Left to right on the page: the order the stations run in as the section arrives. */
const ORDER: Record<Station, number> = { fit: 0, scan: 1, output: 2 };

const LABELS: Record<Station, string> = {
  fit: "A press seats each tray's tool cartridge, and its paper stack presses down to the hours it takes after training.",
  scan: "The scan arch sweeps each tray of paperwork, its dial reads the hours, and a tag plate drops into the tray.",
  output: "The end of the line: fitted trays are stacked in the output rack, and the hour counter adds up the hours saved.",
};

type Live = typeof import("./workline-stations-live");

export function StationFigure({ station }: { station: Station }) {
  const host = useRef<HTMLDivElement>(null);
  const near = useNear(host);
  const [live, setLive] = useState<Live | null>(null);
  const player = useRef<{ play: () => void; dispose: () => void } | null>(null);

  useEffect(() => {
    if (!near || live) return;
    let alive = true;
    import("./workline-stations-live").then((m) => alive && setLive(m));
    return () => {
      alive = false;
    };
  }, [near, live]);

  const html = useMemo(() => (live ? { __html: live.STATION_SVG[station] } : undefined), [live, station]);

  useEffect(() => {
    const root = host.current;
    if (!root || !live) return;
    player.current = live.startStation(root, station);
    return () => {
      player.current?.dispose();
      player.current = null;
    };
  }, [live, station]);

  // The section arrives: once the figure is half in view, it runs once, a beat after the one on its left.
  useEffect(() => {
    const root = host.current;
    if (!root || !live || stillMotion()) return;
    let timer = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < 0.5) return;
        io.disconnect();
        if (arrivedFast(root)) return;
        timer = window.setTimeout(() => player.current?.play(), ORDER[station] * beat());
      },
      { threshold: [0.5] },
    );
    io.observe(root);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, [live, station]);

  const play = () => player.current?.play();

  return (
    <div
      ref={host}
      className="station-figure wl wl-station"
      data-station={station}
      data-lit={(live && live.STATION_LIT[station]) || undefined}
      role="img"
      tabIndex={0}
      aria-label={LABELS[station]}
      onPointerEnter={play}
      onFocus={play}
      dangerouslySetInnerHTML={html}
    />
  );
}
