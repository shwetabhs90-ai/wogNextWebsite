import { ButtonLink } from "../components/Button";
import { FigCaption } from "../components/Figure";
import { Film } from "../components/Film";
import { HERO, PLAN_HREF, PLAN_LABEL } from "../content";

export function Hero() {
  return (
    <section className="container grid hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <p className="label">{HERO.label}</p>
        <h1 id="hero-title" className="display">
          {HERO.title.map((line) => (
            <span key={line} className="display-line">
              {line}
            </span>
          ))}
        </h1>
        <p className="lead">{HERO.lead}</p>
        <div className="hero-actions">
          <ButtonLink id="hero-cta" href={PLAN_HREF}>
            {PLAN_LABEL}
          </ButtonLink>
          <ButtonLink href={HERO.second.href} variant="second">
            {HERO.second.label}
          </ButtonLink>
        </div>
        <p className="hero-note">{HERO.note}</p>
      </div>
      <figure className="fig hero-film">
        <Film label="An X-ray film of a robot hand wearing a ring" />
        <FigCaption n={HERO.caption.n} name={HERO.caption.name} />
      </figure>
    </section>
  );
}
