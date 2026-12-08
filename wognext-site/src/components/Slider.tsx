import { useId } from "react";

type Props = {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
};

/** A range slider: mono label, the value in mono at the right, a 2 px track with the filled part in ink. */
export function Slider({ label, value, min, max, step, display, onChange }: Props) {
  const id = useId();
  const fill = `${((value - min) / (max - min)) * 100}%`;
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        <span className="label">{label}</span>
        <output className="number" htmlFor={id}>
          {display}
        </output>
      </label>
      <input
        id={id}
        className="range"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={display}
        style={{ ["--fill" as string]: fill }}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
