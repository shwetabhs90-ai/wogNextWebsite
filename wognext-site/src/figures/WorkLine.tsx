import { READOUT, STATIONS, TASKS } from "../workline.model";

type Props = { step: number; fig: number; title: string; hint: string };

/** FIG. 5, the work line. The anatomy drawing goes in the stage; this card frames it. */
export function WorkLine({ step, fig, title, hint }: Props) {
  const tray = TASKS[step % TASKS.length];
  return (
    <figure className="plate figure-card" aria-label={`Fig. ${fig}, ${title}`}>
      <div className="figure-corners" aria-hidden="true">
        <span className="label">Fig. {fig}</span>
        <span className="label">{title}</span>
      </div>
      <div className="workline-stage" data-step={step} />
      <div className="figure-corners">
        <span className="label">{hint}</span>
        <span className="number figure-value" aria-live="polite">
          {READOUT[STATIONS[step % STATIONS.length]](tray)}
        </span>
      </div>
    </figure>
  );
}
