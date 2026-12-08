import { useEffect, useId, useRef } from "react";

type Props = {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
};

/**
 * A range slider: mono label, the value in mono at the right, a 2 px track with the filled part in ink.
 * V1 (docs/MICRO.md): while a pointer drags it, the section is marked [data-sliding] so the readouts roll
 * in 2 beats, not 6 (controls.css); a double-click puts it back to where it started. The value beside the
 * label is for the eye: the range's own value text and the results' one live region speak, once.
 */
export function Slider({ label, value, min, max, step, display, onChange }: Props) {
  const id = useId();
  const fill = `${((value - min) / (max - min)) * 100}%`;
  const start = useRef(value); // the default: what it showed first
  const input = useRef<HTMLInputElement>(null);
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);
  const onPointerDown = () => {
    const host = input.current?.closest("section") ?? null;
    host?.setAttribute("data-sliding", "");
    const end = () => {
      host?.removeAttribute("data-sliding");
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    stop.current = end;
  };
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        <span className="label">{label}</span>
        <output className="number" htmlFor={id} aria-hidden="true">
          {display}
        </output>
      </label>
      <input
        ref={input}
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
        onPointerDown={onPointerDown}
        onDoubleClick={() => onChange(start.current)}
      />
    </div>
  );
}
