import { useLayoutEffect, useRef, useState } from "react";
import { springLinear } from "../motion";

/** A spring for the roll: its stiffness, damping and the time it is drawn over (--dur-reveal), in ms. */
type Spring = { k: number; c: number; ms: number };
/**
 * How far a digit may run past its value, in digits: 0.15, well inside the window's faded fifth (motion.css),
 * so a bouncing digit never shows the next one and the number never reads as another (a 50 that passed for 60).
 */
const BOUNCE = 0.15;

/**
 * A digit's own curve for a roll of `delta` places: the spring as it is, unless its overshoot (a share of the
 * travel) would carry the digit more than BOUNCE past its value; then damped just enough to stop there.
 */
function rollEase({ k, c, ms }: Spring, delta: number) {
  const w = Math.sqrt(k);
  const z = c / (2 * w);
  const over = z < 1 ? Math.exp((-z * Math.PI) / Math.sqrt(1 - z * z)) : 0;
  const cap = BOUNCE / Math.abs(delta);
  if (over <= cap) return springLinear(k, c, ms);
  const L = Math.log(cap);
  return springLinear(k, 2 * w * (-L / Math.sqrt(Math.PI * Math.PI + L * L)), ms);
}

/**
 * A number whose digits roll like the hour counter's drums: each digit is a strip of 0 to 9 that
 * slides to its value whenever it changes (DIRECTION.md Motion: count). Commas and the ₹ stay put.
 * `rest` holds the number at 0 (no padding zeros) until its section arrives; `jump` lands it without rolling (a fast
 * scroll or a jump). Screen readers always get the real number. With `spring`, each digit rolls on its own
 * curve of it, its bounce held within 0.15 of a digit (rollEase); without, on the section's --roll-ease.
 */
export function RollingNumber({
  text,
  rest = false,
  jump = false,
  className = "",
  spring,
}: {
  text: string;
  rest?: boolean;
  jump?: boolean;
  className?: string;
  spring?: Spring;
}) {
  const [landing, setLanding] = useState(false);
  const wasRest = useRef(rest);
  useLayoutEffect(() => {
    if (wasRest.current && !rest && jump) {
      setLanding(true); // before this frame paints, so the strips go straight to their digits
      requestAnimationFrame(() => requestAnimationFrame(() => setLanding(false)));
    }
    wasRest.current = rest;
  }, [rest, jump]);

  // Key each character by its place from the right, so a digit keeps its strip as the number grows.
  const chars = [...text];
  // Each strip's digit as last drawn, so a spring can be fitted to how far it rolls now.
  const drawn = useRef<Record<number, number>>({});
  const target = (ch: string) => (rest ? 0 : Number(ch));
  useLayoutEffect(() => {
    chars.forEach((ch, i) => {
      if (/\d/.test(ch)) drawn.current[chars.length - i] = target(ch);
    });
  });
  // Never a zero-padded value (₹00,00,000): at rest the number shows as 0, its leading digits and the
  // commas between them folded away, and they open as the digits roll up. A prefix (₹, +) stays.
  const firstDigit = chars.findIndex((c) => /\d/.test(c));
  const lastDigit = chars.length - 1 - [...chars].reverse().findIndex((c) => /\d/.test(c));
  const shown = rest ? lastDigit : chars.findIndex((c) => /[1-9]/.test(c));
  const lead = (i: number) => firstDigit >= 0 && i >= firstDigit && i < (shown < 0 ? lastDigit : shown);
  return (
    <span className={`rolling ${className}`} data-landing={landing || undefined} aria-label={text} role="img">
      {chars.map((ch, i) => {
        const place = chars.length - i;
        if (!/\d/.test(ch)) {
          return (
            <span key={`s${place}`} className="rolling-sep" data-lead={lead(i) || undefined} aria-hidden="true">
              {ch}
            </span>
          );
        }
        return (
          <span key={`d${place}`} className="rolling-digit" data-lead={lead(i) || undefined} aria-hidden="true">
            <span
              className="rolling-strip"
              style={{
                ["--d" as string]: target(ch),
                ...(spring && target(ch) !== (drawn.current[place] ?? 0) ? { ["--roll-ease" as string]: rollEase(spring, target(ch) - (drawn.current[place] ?? 0)) } : {}),
              }}
            >
              0<br />1<br />2<br />3<br />4<br />5<br />6<br />7<br />8<br />9
            </span>
          </span>
        );
      })}
    </span>
  );
}
