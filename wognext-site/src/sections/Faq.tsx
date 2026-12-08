import { Section } from "../components/Section";
import { FAQ } from "../content";

export function Faq() {
  return (
    <Section id="faq" name={FAQ.name} labelledBy="faq-title">
      <div className="grid">
        <h2 id="faq-title" className="h2 faq-title">
          {FAQ.title}
        </h2>
        <div className="faq-list">
          {FAQ.items.map((item) => (
            <details key={item.q} className="faq-item">
              <summary className="faq-q">
                <span className="h3">{item.q}</span>
                <span className="plus" aria-hidden="true" />
              </summary>
              <p className="faq-a">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}
