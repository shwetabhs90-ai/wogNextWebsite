import { Fig } from "../components/Figure";
import { Section, SectionHead } from "../components/Section";
import { SERVICES } from "../content";
import { ServiceFigure, type ServiceKind } from "../figures/ServiceFigure";
import { useArrival } from "../useArrival";

/** Each way of working has its own figure: training types, consulting weighs, transformation turns. */
const FIGURE: Record<"fit" | "scan" | "output", ServiceKind> = { fit: "typewriter", scan: "balance", output: "gears" };

export function Services() {
  const { topics } = SERVICES;
  // The three MOST ASKED tags are there at rest and light up one after another when the list arrives.
  const [list, arrival] = useArrival<HTMLUListElement>();
  return (
    <Section id="services" labelledBy="services-title">
      <SectionHead eyebrow={SERVICES.name} title={SERVICES.title} titleId="services-title" lead={SERVICES.lead} />

      <div className="plates">
        {SERVICES.plates.map((p) => (
          <article key={p.name} className="plate service">
            <Fig n={p.fig.n} name={p.fig.name} framing="plate">
              <div className="fig-art">
                <ServiceFigure kind={FIGURE[p.fig.station]} />
              </div>
            </Fig>
            <div className="service-body">
              <h3 className="h3">{p.name}</h3>
              <p className="service-line">{p.line}</p>
              <ul className="ruled-list">
                {p.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>

      <div className="topics">
        <h3 className="label topics-label">{topics.label}</h3>
        <ul ref={list} className="topics-list" data-arrival={arrival}>
          {topics.asked.map((t, i) => (
            <li key={t} style={{ ["--i" as string]: i }}>
              <span>{t}</span>
              <span className="label topic-tag">{topics.tag}</span>
            </li>
          ))}
          {topics.rest.map((t, i) => (
            <li key={t} style={{ ["--i" as string]: topics.asked.length + i }}>
              <span>{t}</span>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
