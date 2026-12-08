import { Suspense, lazy, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ButtonLink } from "../components/Button";
import { Section } from "../components/Section";
import { HOW, PLAN_HREF, PLAN_LABEL } from "../content";
import { WorkLineFrame } from "../figures/workline-frame";
import { useNear } from "../figures/workline-near";
import { RANKED, READOUT, STATIONS, TASKS, TOTAL_NOW, TOTAL_SAVED, rankOf, saved, trayAtStation } from "../workline.model";

// The work line and its drawing load as How it works nears view; until then its card holds the space.
const WorkLine = lazy(() => import("../figures/WorkLine").then((m) => ({ default: m.WorkLine })));

/** The ranked table's two extra columns (DIRECTION.md, How it works, step 02). */
const RANK_LABELS = { rank: "Rank", setup: "Setup" } as const;

const TOUR_MS = 6000;

/**
 * The step tabs drive the work line; a tour moves on every 6 s until someone picks a step, and waits
 * while the pointer or focus is inside the panel (someone is reading it).
 */
function useSteps(count: number) {
  const [step, setStep] = useState(0);
  const [touched, setTouched] = useState(false);
  const [picked, setPicked] = useState(0);
  const [visible, setVisible] = useState(false);
  const [reading, setReading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (touched || !visible || still || reading) return;
    const id = window.setInterval(() => setStep((s) => (s + 1) % count), TOUR_MS);
    return () => window.clearInterval(id);
  }, [touched, visible, count, reading]);

  const pick = (i: number) => {
    setTouched(true);
    setPicked((n) => n + 1);
    setStep(((i % count) + count) % count);
  };
  /** Handlers for the panel: while someone is in it, the tour waits. */
  const hold = {
    onPointerEnter: () => setReading(true),
    onPointerLeave: () => setReading(false),
    onFocus: () => setReading(true),
    onBlur: () => setReading(false),
  };
  return { step, picked, pick, hold, ref };
}

function StepTable({ kind }: { kind: "map" | "ranked" }) {
  const t = HOW.tables;
  if (kind === "map") {
    return (
      <table className="step-table">
        <thead>
          <tr>
            <th className="label">{t.task}</th>
            <th className="label num">{t.hours}</th>
          </tr>
        </thead>
        <tbody>
          {TASKS.map((task) => (
            <tr key={task.name}>
              <td>{task.name}</td>
              <td className="number num">{task.now}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td className="label">{t.total}</td>
            <td className="number num">{TOTAL_NOW}</td>
          </tr>
        </tfoot>
      </table>
    );
  }
  return (
    <table className="step-table">
      <thead>
        <tr>
          <th className="label num">{RANK_LABELS.rank}</th>
          <th className="label">{t.task}</th>
          <th className="label num">{t.saved}</th>
          <th className="label">{t.tool}</th>
          <th className="label">{RANK_LABELS.setup}</th>
        </tr>
      </thead>
      <tbody>
        {RANKED.map((task) => (
          <tr key={task.name}>
            <td className="number num">{rankOf(task)}</td>
            <td>{task.name}</td>
            <td className="number num">{saved(task)}</td>
            <td className="step-tool">{task.tool}</td>
            <td className="step-tool">{task.setup}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <td />
          <td className="label">{t.total}</td>
          <td className="number num">{TOTAL_SAVED}</td>
          <td />
          <td />
        </tr>
      </tfoot>
    </table>
  );
}

export function How() {
  const { step, picked, pick, hold, ref } = useSteps(HOW.steps.length);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = HOW.steps[step];
  const figureRef = useRef<HTMLDivElement>(null);
  const near = useNear(figureRef);
  const station = STATIONS[step % STATIONS.length];
  const waiting = (
    <WorkLineFrame fig={HOW.fig.n} title={HOW.fig.name} hint={HOW.fig.hint} readout={READOUT[station](trayAtStation(station, 0).task)}>
      <div className="wl wl-wait" />
    </WorkLineFrame>
  );

  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const keys: Record<string, number> = { ArrowRight: step + 1, ArrowLeft: step - 1, Home: 0, End: HOW.steps.length - 1 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    const next = ((keys[e.key] % HOW.steps.length) + HOW.steps.length) % HOW.steps.length;
    pick(next);
    tabs.current[next]?.focus();
  };

  return (
    <Section id="how" name={HOW.name} labelledBy="how-title">
      <div className="how-head">
        <h2 id="how-title" className="h2">
          {HOW.title}
        </h2>
        <p className="lead">{HOW.lead}</p>
      </div>

      <div ref={ref} className="how-body">
        <div className="step-tabs" role="tablist" aria-label="Steps">
          {HOW.steps.map((s, i) => (
            <button
              key={s.n}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`step-tab-${i}`}
              aria-selected={i === step}
              aria-controls="step-panel"
              tabIndex={i === step ? 0 : -1}
              className="step-tab"
              onClick={() => pick(i)}
              onKeyDown={onKey}
            >
              <span className="number">{s.n}</span>
              <span>{s.name}</span>
            </button>
          ))}
        </div>

        <div ref={figureRef}>
          {near ? (
            <Suspense fallback={waiting}>
              <WorkLine step={step} picked={picked} fig={HOW.fig.n} title={HOW.fig.name} hint={HOW.fig.hint} />
            </Suspense>
          ) : (
            waiting
          )}
        </div>

        <div className="step-panel" role="tabpanel" id="step-panel" aria-labelledby={`step-tab-${step}`} {...hold}>
          <div className="step-cols">
            <div className="step-col">
              <h3 className="label">{HOW.doLabel}</h3>
              <p>{current.doText}</p>
            </div>
            <div className="step-col">
              <h3 className="label">{HOW.getLabel}</h3>
              <p className="step-get">{current.getText}</p>
            </div>
          </div>
          {current.table && <StepTable kind={current.table} />}
        </div>
        <p className="how-note">{HOW.note}</p>
      </div>

      <div className="how-action">
        <ButtonLink href={PLAN_HREF}>{PLAN_LABEL}</ButtonLink>
      </div>
    </Section>
  );
}
