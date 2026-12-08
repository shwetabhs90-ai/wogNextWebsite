import { ButtonLink } from "../components/Button";
import { Film } from "../components/Film";
import { HERO, PLAN_HREF, PLAN_LABEL } from "../content";

export function Hero() {
  return (
    <section className="container grid hero" aria-labelledby="hero-title">
      <div className="hero-title">
        <p className="label">{HERO.label}</p>
        <h1 id="hero-title" className="display">
          {HERO.title.map((line) => (
            <span key={line} className="display-line">
              {line}
            </span>
          ))}
        </h1>
      </div>
      <div className="hero-copy">
        <p className="lead">{HERO.lead}</p>
        <div className="hero-actions">
          <ButtonLink id="hero-cta" href={PLAN_HREF}>
            {PLAN_LABEL}
          </ButtonLink>
          <ButtonLink href={HERO.second.href} variant="second">
            {HERO.second.label}
          </ButtonLink>
        </div>
      </div>
      <figure className="fig hero-film">
        <Film label="An X-ray film of two hands reaching for each other: an ancient Greek marble hand and a robot hand" />
        <figcaption className="hero-caption">
          <span className="label fig-caption">
            <span>Fig. {HERO.caption.n}</span>
            <span>{HERO.caption.name}</span>
          </span>
          <span className="hero-note">{HERO.note}</span>
        </figcaption>
      </figure>
    </section>
  );
}
