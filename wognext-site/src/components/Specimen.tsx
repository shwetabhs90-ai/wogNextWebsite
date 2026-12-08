import { useState } from "react";
import { Button, ButtonLink } from "./Button";

/** Foundations specimen, shown at ?specimen: type and every control state. */
export function Specimen() {
  const [v, setV] = useState(25);
  const fill = `${((v - 5) / (500 - 5)) * 100}%`;
  return (
    <section className="container section" aria-label="Specimen">
      <header className="section-head">
        <p className="label">Specimen</p>
      </header>
      <div className="specimen">
        <div className="specimen-stack">
          <h1 className="display">Your team has the AI tools.</h1>
          <h2 className="h2">Three ways to work with us</h2>
          <h3 className="h3">Training</h3>
          <p className="body">Start with one workshop, or bring us in to change how a whole department works.</p>
          <p className="number">12,450 HOURS · ₹74,70,000</p>
        </div>
        <div className="specimen-row">
          <ButtonLink href="#">Get a plan for your team</ButtonLink>
          <ButtonLink href="#" variant="second">
            How it works
          </ButtonLink>
          <Button disabled>Disabled</Button>
          <Button variant="second" disabled>
            Disabled
          </Button>
        </div>
        <div className="specimen-stack specimen-fields">
          <label className="field">
            <span className="label">Your name</span>
            <input className="input" placeholder="Asha Rao" />
          </label>
          <label className="field">
            <span className="label">Disabled</span>
            <input className="input" disabled value="Not editable" />
          </label>
          <label className="field">
            <span className="label">I’m interested in</span>
            <select className="input">
              <option>AI training</option>
              <option>Not sure yet</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label">
              <span className="label">People who will use AI</span>
              <span className="number">{v}</span>
            </span>
            <input
              className="range"
              type="range"
              min={5}
              max={500}
              step={5}
              value={v}
              style={{ ["--fill" as string]: fill }}
              onChange={(e) => setV(Number(e.target.value))}
            />
          </label>
        </div>
      </div>
    </section>
  );
}
