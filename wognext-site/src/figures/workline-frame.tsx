import type { ReactNode } from "react";

type Props = { fig: number; title: string; hint: string; readout: string; children: ReactNode };

/** FIG. 5's card: the corners and the readout. The drawing inside it loads as it nears view. */
export function WorkLineFrame({ fig, title, hint, readout, children }: Props) {
  return (
    <figure className="plate figure-card wl-card" aria-label={`Fig. ${fig}, ${title}`}>
      <div className="figure-corners" aria-hidden="true">
        <span className="label">Fig. {fig}</span>
        <span className="label">{title}</span>
      </div>
      {children}
      <div className="figure-corners">
        <span className="label">{hint}</span>
        <span className="number figure-value" aria-live="polite">
          {readout}
        </span>
      </div>
    </figure>
  );
}
