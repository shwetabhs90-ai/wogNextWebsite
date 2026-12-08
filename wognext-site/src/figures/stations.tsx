// Stations of the work line, framed one at a time for the Services plates (FIG. 2 to 4).
// A stub: it draws the empty 5:4 area. The work line session owns this file from here on.
export type Station = "fit" | "scan" | "output";

export function StationFigure({ station }: { station: Station }) {
  return <div className="station-figure" data-station={station} aria-hidden="true" />;
}
