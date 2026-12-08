import { Suspense, lazy, useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { ButtonLink } from "../components/Button";
import { Section, SectionHead } from "../components/Section";
import { HOW, PLAN_HREF, PLAN_LABEL } from "../content";
import { WorkLineFrame } from "../figures/workline-frame";
import { useNear } from "../figures/workline-near";
import { useCount, usePanelMotion, useSeen, useTabUnderline } from "../figures/workline-motion";
import "./how.css";
import { RANKED, READOUT, STATIONS, TASKS, TOTAL_NOW, TOTAL_SAVED, rankOf, saved, trayAtStation } from "../workline.model";

// The work line and its drawing load as How it works nears view; until then its card holds the space.
const WorkLine = lazy(() => import("../figures/WorkLine").then((m) => ({ default: m.WorkLine })));

const TOUR_MS = 6000;

/**
 * The step tabs drive the work line; a tour moves on every 6 s until someone picks a step, and waits
 * while the pointer or focus is inside the panel (someone is reading it). The tour's clock is the
 * progress hairline under the active tab (W3): the next step comes when it has filled.
 */
function useSteps(count: number, ref: RefObject<HTMLDivElement | null>) {
  const [step, setStep] = useState(0);
  const [touched, setTouched] = useState(false);
  const [picked, setPicked] = useState(0);
  const [visible, setVisible] = useState(false);
  const [reading, setReading] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // The tour starts when the figure is half in view, and stops once it is off screen.
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.intersectionRatio >= 0.5) setVisible(true);
        else if (!e.isIntersecting) setVisible(false);
      },
      { threshold: [0, 0.5] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);

  const still = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touring = !touched && visible && !still;
  const advance = () => setStep((s) => (s + 1) % count);

  const pick = (i: number) => {
    setTouched(true);
    setPicked((n) => n + 1);
    setStep(((i % count) + count) % count);
  };
  /**
   * Handlers for the panel: while someone is in it, the tour waits and the work line holds (its belt
   * resumes 2 beats after they leave). In it means the pointer is over it, or keyboard focus is inside
   * it; the focus a mouse click leaves on a row doesn't count, or the line would stay held after the
   * pointer has gone.
   */
  const inside = useRef({ pointer: false, keys: false });
  const sync = () => setReading(inside.current.pointer || inside.current.keys);
  const hold = {
    onPointerEnter: () => ((inside.current.pointer = true), sync()),
    onPointerLeave: () => ((inside.current.pointer = false), sync()),
    onFocus: (e: React.FocusEvent) => ((inside.current.keys = (e.target as Element).matches(":focus-visible")), sync()),
    onBlur: (e: React.FocusEvent) => {
      if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
      inside.current.keys = false;
      sync();
    },
  };
  return { step, picked, pick, hold, touring, touched, reading, advance };
}

/**
 * W3: the tour's progress, a 1 px signal hairline filling under the active tab over the tour's 6 s.
 * It holds while someone reads the panel, and once a tab is picked it freezes and fades out for good.
 */
function useTourProgress(el: RefObject<HTMLSpanElement | null>, step: number, touring: boolean, reading: boolean, advance: () => void) {
  const run = useRef<Animation | null>(null);
  const next = useRef(advance);
  next.current = advance;
  useEffect(() => {
    const bar = el.current;
    if (!bar || !touring) {
      run.current?.pause(); // a picked tab freezes it where it was, and how.css fades it
      return;
    }
    const anim = bar.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: TOUR_MS, easing: "linear", fill: "forwards" });
    anim.onfinish = () => next.current();
    run.current = anim;
    return () => {
      anim.onfinish = null;
      anim.cancel();
    };
  }, [el, step, touring]);
  useEffect(() => {
    const anim = run.current;
    if (!anim || anim.playState === "finished") return;
    if (reading) anim.pause();
    else if (touring) anim.play();
  }, [reading, touring, step]);
}

// Which tables have counted their numbers up already: each does it on its first view only.
const COUNTED = new Set<string>();

/**
 * A table's total: it counts up from zero on its table's first view (mono, tabular). Screen readers
 * get the real value; the counting digits are hidden from them.
 */
function Total({ value, kind, go }: { value: number; kind: string; go: boolean }) {
  const [fresh] = useState(() => !COUNTED.has(kind));
  const shown = useCount(value, go, fresh);
  useEffect(() => {
    if (go) COUNTED.add(kind);
  }, [go, kind]);
  return (
    <>
      <span className="visually-hidden">{value}</span>
      <span aria-hidden="true">{shown}</span>
    </>
  );
}

/** A numbers column's header: the full label, and on phones a short one (the full one stays for screen readers) */
function NumHead({ full, short }: { full: string; short: string }) {
  return (
    <>
      <span className="th-full">{full}</span>
      <span className="th-short" aria-hidden="true">
        {short}
      </span>
    </>
  );
}

type RowProps = { active: string; onWant: (task: string) => void };

/**
 * A task's row: marked while its tray is in the lit station. Clicking it (Enter or Space from the
 * keyboard) runs the belt to bring its tray in. Pointing at it only tints it (how.css): the belt holds
 * while someone reads the panel, so the mark stays where it is under their pointer.
 */
function Row({ task, active, onWant, children }: RowProps & { task: string; children: ReactNode }) {
  const want = () => onWant(task);
  return (
    <tr
      data-active={task === active || undefined}
      tabIndex={0}
      onClick={want}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        want();
      }}
    >
      {children}
    </tr>
  );
}

function StepTable({ kind, go, active, onWant }: { kind: "map" | "ranked"; go: boolean } & RowProps) {
  const t = HOW.tables;
  if (kind === "map") {
    return (
      <table className="step-table">
        <thead>
          <tr>
            <th className="label">{t.task}</th>
            <th className="label num">
              <NumHead full={t.hours} short={t.hoursShort} />
            </th>
          </tr>
        </thead>
        <tbody>
          {TASKS.map((task) => (
            <Row key={task.name} task={task.name} active={active} onWant={onWant}>
              <td className="step-task">{task.name}</td>
              <td className="number num">{task.now}</td>
            </Row>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td className="label">{t.total}</td>
            <td className="number num">
              <Total value={TOTAL_NOW} kind={kind} go={go} />
            </td>
          </tr>
        </tfoot>
      </table>
    );
  }
  return (
    <table className="step-table">
      <thead>
        <tr>
          <th className="label num">{t.rank}</th>
          <th className="label">{t.task}</th>
          <th className="label num">
            <NumHead full={t.saved} short={t.savedShort} />
          </th>
          <th className="label">{t.tool}</th>
          <th className="label">{t.setup}</th>
        </tr>
      </thead>
      <tbody>
        {RANKED.map((task) => (
          <Row key={task.name} task={task.name} active={active} onWant={onWant}>
            <td className="number num">{rankOf(task)}</td>
            <td className="step-task">{task.name}</td>
            <td className="number num">{saved(task)}</td>
            <td className="step-tool">{task.tool}</td>
            <td className="step-tool">{task.setup}</td>
          </Row>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <td />
          <td className="label">{t.total}</td>
          <td className="number num">
            <Total value={TOTAL_SAVED} kind={kind} go={go} />
          </td>
          <td />
          <td />
        </tr>
      </tfoot>
    </table>
  );
}

export function How() {
  const figureRef = useRef<HTMLDivElement>(null);
  const { step, picked, pick, hold, touring, touched, reading, advance } = useSteps(HOW.steps.length, figureRef);
  const progress = useRef<HTMLSpanElement>(null);
  useTourProgress(progress, step, touring, reading, advance);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const tablist = useRef<HTMLDivElement>(null);
  const underline = useRef<HTMLSpanElement>(null);
  const current = HOW.steps[step];
  const near = useNear(figureRef);
  // The panel crossfades on a switch (one beat); its totals count up on first view (six beats).
  const panelRef = useRef<HTMLDivElement>(null);
  const panelSeen = useSeen(panelRef);
  usePanelMotion(panelRef, step);
  // The selected tab's underline slides between tabs on the spring.
  useTabUnderline(tablist, underline, step);
  // W4: on a phone the tabs scroll sideways. The active one is brought into the row's view (the row
  // scrolls, never the page), and the row's right edge fades while more tabs lie past it.
  const [more, setMore] = useState(false);
  useEffect(() => {
    const row = tablist.current;
    const tab = tabs.current[step];
    if (!row || !tab) return;
    const left = tab.offsetLeft;
    const right = left + tab.offsetWidth;
    if (left < row.scrollLeft || right > row.scrollLeft + row.clientWidth) {
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      row.scrollTo({ left: right > row.scrollLeft + row.clientWidth ? right - row.clientWidth : left, behavior: still ? "auto" : "smooth" });
    }
  }, [step]);
  useEffect(() => {
    const row = tablist.current;
    if (!row) return;
    const check = () => setMore(row.scrollLeft + row.clientWidth < row.scrollWidth - 1);
    check();
    row.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      row.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);
  const station = STATIONS[step % STATIONS.length];
  // The task whose tray is in the lit station (the table marks its row), and one a row asked for.
  const [active, setActive] = useState("");
  const [want, setWant] = useState<{ task: string; n: number } | null>(null);
  // A click marks its row at once; the line then runs that tray in, and says nothing while it runs.
  const onWant = (task: string) => {
    setActive(task);
    setWant((w) => ({ task, n: (w?.n ?? 0) + 1 }));
  };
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
    <Section id="how" labelledBy="how-title">
      <SectionHead eyebrow={HOW.name} title={HOW.title} titleId="how-title" lead={HOW.lead} />

      <div className="how-body">
        <div ref={tablist} className="step-tabs" role="tablist" aria-label="Steps" data-more={more || undefined}>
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
          <span ref={underline} className="step-underline" aria-hidden="true">
            <span ref={progress} className="step-progress" data-gone={touched || undefined} data-paused={(touring && reading) || undefined} />
          </span>
        </div>

        <div ref={figureRef}>
          {near ? (
            <Suspense fallback={waiting}>
              <WorkLine step={step} picked={picked} fig={HOW.fig.n} title={HOW.fig.name} hint={HOW.fig.hint} belt={HOW.belt} hold={reading} want={want} onTray={setActive} onPick={pick} />
            </Suspense>
          ) : (
            waiting
          )}
        </div>

        <div ref={panelRef} className="step-panel" role="tabpanel" id="step-panel" aria-labelledby={`step-tab-${step}`} {...hold}>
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
          {current.table && <StepTable key={current.table} kind={current.table} go={panelSeen} active={active} onWant={onWant} />}
        </div>
        <p className="how-note">{HOW.note}</p>
      </div>

      <div className="how-action">
        <ButtonLink href={PLAN_HREF}>{PLAN_LABEL}</ButtonLink>
      </div>
    </Section>
  );
}
