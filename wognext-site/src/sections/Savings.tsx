import { Button } from "../components/Button";
import { Section, SectionHead } from "../components/Section";
import { RollingNumber } from "../components/RollingNumber";
import { Slider } from "../components/Slider";
import { SAVINGS } from "../content";
import { HourCounter } from "../figures/HourCounter";
import { BEAT, springFor, springLinear } from "../motion";
import { useArrival } from "../useArrival";
import {
  SLIDERS,
  START,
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
};

/** The drums and the readouts roll together, over 6 beats on one spring (DIRECTION.md, Motion). */
const ROLL_MS = 6 * BEAT;
const ROLL = springFor(ROLL_MS);
const ROLL_EASE = springLinear(ROLL.k, ROLL.c, ROLL_MS);

export function Savings({ inputs, onChange, onPlan }: Props) {
  const set = (key: keyof Inputs) => (v: number) => onChange({ ...inputs, [key]: v });
  // The readouts arrive as they come into view, rolling up from 0 to the default; the hour counter when its
  // own figure does (on a phone it sits above the readouts, a screen apart).
  const [readout, arrival] = useArrival<HTMLDListElement>();
  const [figure, figureArrival] = useArrival<HTMLDivElement>();
  const rest = arrival === "waiting";
  const jump = arrival === "still";
  return (
    <Section id="savings" labelledBy="savings-title">
      <div className="grid savings" style={{ ["--roll-ease" as string]: ROLL_EASE }}>
        <div className="savings-controls">
          <SectionHead eyebrow={SAVINGS.name} title={SAVINGS.title} titleId="savings-title" lead={SAVINGS.lead} className="savings-head" />

          <div className="sliders">
            <Slider {...SLIDERS.people} value={inputs.people} display={formatNumber(inputs.people)} onChange={set("people")} />
            <Slider {...SLIDERS.hours} value={inputs.hours} display={String(inputs.hours)} onChange={set("hours")} />
            <Slider {...SLIDERS.rate} value={inputs.rate} display={formatRupees(inputs.rate)} onChange={set("rate")} />
          </div>

          <dl ref={readout} className="readout" aria-live="polite">
            <div className="readout-row">
              <dt className="label">{SAVINGS.hoursLabel}</dt>
              <dd className="big-number">
                <RollingNumber text={formatNumber(hoursPerYear(inputs))} rest={rest} jump={jump} />
              </dd>
            </div>
            <div className="readout-row">
              <dt className="label">{SAVINGS.valueLabel}</dt>
              <dd className="big-number">
                <RollingNumber text={formatRupees(valuePerYear(inputs))} rest={rest} jump={jump} />
              </dd>
            </div>
          </dl>
          <p className="readout-basis">{SAVINGS.basis}</p>

          <div className="savings-action">
            <Button onClick={onPlan}>{SAVINGS.action}</Button>
          </div>
        </div>

        <div ref={figure} className="savings-figure cap-aligned">
          <HourCounter
            inputs={inputs}
            arrival={figureArrival}
            spring={ROLL}
            fig={SAVINGS.fig.n}
            title={SAVINGS.fig.name}
            hint={SAVINGS.fig.hint}
            reset={SAVINGS.reset}
            onReset={() => onChange(START)}
            fullHint={SAVINGS.full}
          />
        </div>
      </div>
    </Section>
  );
}
