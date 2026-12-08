import { Fig } from "../components/Figure";
import { Section } from "../components/Section";
import { SERVICES } from "../content";
import { StationFigure } from "../figures/stations";
import { useArrival } from "../useArrival";

export function Services() {
  const { topics } = SERVICES;
  // The three MOST ASKED tags light one after another when the list arrives.
  const [list, arrival] = useArrival<HTMLUListElement>(1);
  return (
    <Section id="services" name={SERVICES.name} labelledBy="services-title">
      <div className="grid services-head">
        <h2 id="services-title" className="h2">
          {SERVICES.title}
        </h2>
        <p className="lead">{SERVICES.lead}</p>
      </div>

      <div className="plates">
        {SERVICES.plates.map((p) => (
          <article key={p.name} className="plate service">
            <Fig n={p.fig.n} name={p.fig.name} framing="plate">
              <div className="fig-art">
                <StationFigure station={p.fig.station} />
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
