import { ButtonLink } from "../components/Button";
import { Fig, LineFigure } from "../components/Figure";
import { Section } from "../components/Section";
import { HOW, PLAN_HREF, PLAN_LABEL } from "../content";

export function How() {
  return (
    <Section id="how" name={HOW.name} labelledBy="how-title">
      <div className="grid how-head">
        <h2 id="how-title" className="h2">
          {HOW.title}
        </h2>
        <div className="plate how-figure">
          <Fig n={HOW.fig.n} name={HOW.fig.name} framing="plate">
            <LineFigure figure={HOW.fig.figure} label={HOW.fig.label} />
          </Fig>
        </div>
      </div>

      <ol className="steps">
        {HOW.steps.map((s) => (
          <li key={s.n} className="step">
            <span className="number step-n">{s.n}</span>
            <h3 className="h3">{s.name}</h3>
            <p>{s.text}</p>
          </li>
        ))}
      </ol>

      <div className="how-action">
        <ButtonLink href={PLAN_HREF}>{PLAN_LABEL}</ButtonLink>
      </div>
    </Section>
  );
}
