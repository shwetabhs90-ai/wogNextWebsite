import { ButtonLink } from "../components/Button";
import { Film } from "../components/Film";
import { HERO, PLAN_HREF, PLAN_LABEL } from "../content";

const adamWebp = "/media/adam-hand.webp";
const adamPng = "/media/adam-hand.png";

/**
 * One screen, built like the fresco around the gap: the headline in the top third, the two hands
 * meeting at the page's centre, then the call. The caption sits small at the bottom left.
 */
export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="container hero-head">
        <p className="label">{HERO.label}</p>
        <h1 id="hero-title" className="display">
          {HERO.title.map((line) => (
            <span key={line} className="display-line">
              <span>{line}</span>
            </span>
          ))}
        </h1>
      </div>

      {/* Full bleed. Each hand is placed from its measured fingertip: Adam's at the left half's right
          edge, the robot's at the right half's left edge, a small gap between them at the centre. */}
      <div className="creation" role="img" aria-label={HERO.alt}>
        <div className="creation-in">
          <picture className="creation-adam">
            <source srcSet={adamWebp} type="image/webp" />
            <img src={adamPng} alt="" width={666} height={344} decoding="async" />
          </picture>
          <div className="creation-film">
            <Film />
          </div>
        </div>
      </div>

      <div className="container hero-foot">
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

      <p className="label fig-caption hero-caption">
        <span>Fig. {HERO.caption.n}</span>
        <span>{HERO.caption.name}</span>
      </p>
    </section>
  );
}
