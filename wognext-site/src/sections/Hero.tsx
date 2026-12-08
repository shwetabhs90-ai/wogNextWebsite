import { ButtonLink } from "../components/Button";
import { Film } from "../components/Film";
import { HERO, PLAN_HREF, PLAN_LABEL } from "../content";

const adamWebp = "/media/adam-hand.webp";
const adamPng = "/media/adam-hand.png";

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
      <figure className="hero-film">
        {/* The plate is the reference box: Adam's hand is placed from its fingertip, a small gap short of
            the plate's left edge and level with the robot's fingertip inside it. */}
        <div className="hero-stage" role="img" aria-label={HERO.alt}>
          <picture className="adam">
            <source srcSet={adamWebp} type="image/webp" />
            <img src={adamPng} alt="" width={666} height={344} decoding="async" />
          </picture>
          <Film />
        </div>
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
