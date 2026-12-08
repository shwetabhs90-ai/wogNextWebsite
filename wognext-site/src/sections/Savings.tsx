import type { ReactNode } from "react";
import { Button } from "../components/Button";
import { FigCaption } from "../components/Figure";
import { Section } from "../components/Section";
import { Slider } from "../components/Slider";
import { SAVINGS } from "../content";
import {
  SLIDERS,
  formatNumber,
  formatRupees,
  hoursPerYear,
  valuePerYear,
  type Inputs,
} from "../model";

type Props = {
  inputs: Inputs;
  onChange: (next: Inputs) => void;
  onPlan: () => void;
  figure?: ReactNode;
};

export function Savings({ inputs, onChange, onPlan, figure }: Props) {
  const set = (key: keyof Inputs) => (v: number) => onChange({ ...inputs, [key]: v });
  return (
    <Section id="savings" name={SAVINGS.name} labelledBy="savings-title">
      <div className="grid savings">
        <div className="savings-controls">
          <div className="savings-head">
            <h2 id="savings-title" className="h2">
              {SAVINGS.title}
            </h2>
            <p className="lead">{SAVINGS.lead}</p>
          </div>

          <div className="sliders">
            <Slider {...SLIDERS.people} value={inputs.people} display={formatNumber(inputs.people)} onChange={set("people")} />
            <Slider {...SLIDERS.hours} value={inputs.hours} display={String(inputs.hours)} onChange={set("hours")} />
            <Slider {...SLIDERS.rate} value={inputs.rate} display={formatRupees(inputs.rate)} onChange={set("rate")} />
          </div>

          <dl className="readout" aria-live="polite">
            <div className="readout-row">
              <dt className="label">{SAVINGS.hoursLabel}</dt>
              <dd className="big-number">{formatNumber(hoursPerYear(inputs))}</dd>
            </div>
            <div className="readout-row">
              <dt className="label">{SAVINGS.valueLabel}</dt>
              <dd className="big-number">{formatRupees(valuePerYear(inputs))}</dd>
            </div>
          </dl>
          <p className="readout-basis">{SAVINGS.basis}</p>

          <div>
            <Button onClick={onPlan}>{SAVINGS.action}</Button>
          </div>
        </div>

        <div className="savings-figure">
          {figure ?? (
            <figure className="fig">
              <div className="plate counter-placeholder" />
              <FigCaption n={SAVINGS.fig.n} name={SAVINGS.fig.name} />
            </figure>
          )}
        </div>
      </div>
    </Section>
  );
}
