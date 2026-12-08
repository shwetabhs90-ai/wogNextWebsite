import { Section, SectionHead } from "../components/Section";
import { FAQ } from "../content";

export function Faq() {
  return (
    <Section id="faq" labelledBy="faq-title">
      <div className="grid">
        <SectionHead eyebrow={FAQ.name} title={FAQ.title} titleId="faq-title" className="faq-head" />
        <div className="faq-list cap-aligned">
          {FAQ.items.map((item) => (
            <details key={item.q} className="faq-item">
              <summary className="faq-q">
                <span className="faq-question">{item.q}</span>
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
