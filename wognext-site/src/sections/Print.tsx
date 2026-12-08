import { useEffect } from "react";
import { useFilm } from "../components/Film";
import { HERO, HOW, SAVINGS } from "../content";
import { SLIDERS, formatNumber, formatRupees, hoursPerYear, valuePerYear, type Inputs } from "../model";
import { RANKED, TASKS, TOTAL_NOW, TOTAL_SAVED, rankOf, saved } from "../workline.model";

/*
 * The A4 print (src/styles/print.css). On screen none of this shows; on paper it stands in for what only
 * works live: the hero's moving hands, the step tabs (all four steps print, with both tables) and the
 * calculator's sliders (the visitor's own figures print as a ruled table).
 */

/** While printing the page is still: arrivals show their final state, nothing waits to animate in. */
export function usePrintStill() {
  useEffect(() => {
    const root = document.documentElement;
    let had = false;
    const before = () => {
      had = root.classList.contains("motion");
      root.classList.remove("motion");
    };
    const after = () => had && root.classList.add("motion");
    addEventListener("beforeprint", before);
    addEventListener("afterprint", after);
    return () => {
      removeEventListener("beforeprint", before);
      removeEventListener("afterprint", after);
    };
  }, []);
}

/** The hero as a poster: the headline, the two hands met in their still pictures, the hours, the lead */
export function PrintHero() {
  const { poster } = useFilm();
  const [line1, line2] = HERO.title;
  const at = line2.indexOf(HERO.promise);
  return (
    <section className="print-only print-hero" aria-hidden="true">
      <p className="label">{HERO.label}</p>
      <p className="display print-title">
        <span className="display-line">{line1}</span>
        <span className="display-line">
          {line2.slice(0, at)}
          <span className="promise">{HERO.promise}</span>
          {line2.slice(at + HERO.promise.length)}
        </span>
      </p>
      {/* The hero's own figure, placed by hero.css from the measured fingertips. The pictures are lazy: on
          screen this block is hidden, so a visit never fetches them; Chrome fetches lazy pictures to print. */}
      <div className="creation print-creation">
        <div className="creation-in">
          <div className="creation-adam">
            <img className="engraved-still" src="/media/adam-arm-engrave.webp" alt="" loading="lazy" decoding="async" />
          </div>
          <div className="creation-film">
            <div className="film">{poster && <img className="film-media" src={poster} alt="" loading="lazy" decoding="async" />}</div>
          </div>
          <span className="spark-point" />
        </div>
      </div>
      <p className="print-hours">
        <span className="print-hours-big">{HERO.hours.replace("{n}", String(TOTAL_SAVED))}</span>
        <span className="hours-caption">{HERO.hoursCaption}</span>
      </p>
      <p className="lead">{HERO.lead}</p>
    </section>
  );
}

function MapTable() {
  const t = HOW.tables;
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
            <td className="step-task">{task.name}</td>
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

function RankedTable() {
  const t = HOW.tables;
  return (
    <table className="step-table">
      <thead>
        <tr>
          <th className="label num">{t.rank}</th>
          <th className="label">{t.task}</th>
          <th className="label num">{t.saved}</th>
          <th className="label">{t.tool}</th>
          <th className="label">{t.setup}</th>
        </tr>
      </thead>
      <tbody>
        {RANKED.map((task) => (
          <tr key={task.name}>
            <td className="number num">{rankOf(task)}</td>
            <td className="step-task">{task.name}</td>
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

/** How it works: every step, each with what we do, what you get, and its table */
export function PrintSteps() {
  return (
    <div className="container print-only print-steps" aria-hidden="true">
      {HOW.steps.map((s) => (
        <div key={s.n} className="print-step">
          <h3 className="print-step-name">
            <span className="number">{s.n}</span> {s.name}
          </h3>
          <div className="print-step-text">
            <div>
              <p className="label">{HOW.doLabel}</p>
              <p>{s.doText}</p>
            </div>
            <div>
              <p className="label">{HOW.getLabel}</p>
              <p>{s.getText}</p>
            </div>
          </div>
          {s.table === "map" && <MapTable />}
          {s.table === "ranked" && <RankedTable />}
        </div>
      ))}
      <p className="how-note">{HOW.note}</p>
    </div>
  );
}

/** The calculator as the visitor left it: their three figures and what they come to, ruled */
export function PrintSavings({ inputs }: { inputs: Inputs }) {
  const rows: [string, string][] = [
    [SLIDERS.people.label, formatNumber(inputs.people)],
    [SLIDERS.hours.label, formatNumber(inputs.hours)],
    [SLIDERS.rate.label, formatRupees(inputs.rate)],
  ];
  return (
    <div className="container print-only print-savings" aria-hidden="true">
      <table className="step-table">
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k}>
              <td className="label">{k}</td>
              <td className="number num">{v}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td className="label">{SAVINGS.hoursLabel}</td>
            <td className="number num">{formatNumber(hoursPerYear(inputs))}</td>
          </tr>
          <tr>
            <td className="label">{SAVINGS.valueLabel}</td>
            <td className="number num">{formatRupees(valuePerYear(inputs))}</td>
          </tr>
        </tfoot>
      </table>
      <p className="readout-basis">{SAVINGS.basis}</p>
    </div>
  );
}
