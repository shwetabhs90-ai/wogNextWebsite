import { useLayoutEffect, useRef, useState } from "react";

/**
 * A number whose digits roll like the hour counter's drums: each digit is a strip of 0 to 9 that
 * slides to its value whenever it changes (DIRECTION.md Motion: count). Commas and the ₹ stay put.
 * `rest` holds the number at 0 (no padding zeros) until its section arrives; `jump` lands it without rolling (a fast
 * scroll or a jump). Screen readers always get the real number.
 */
export function RollingNumber({
  text,
  rest = false,
  jump = false,
  className = "",
}: {
  text: string;
  rest?: boolean;
  jump?: boolean;
  className?: string;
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
            <span className="rolling-strip" style={{ ["--d" as string]: rest ? 0 : Number(ch) }}>
              0<br />1<br />2<br />3<br />4<br />5<br />6<br />7<br />8<br />9
            </span>
          </span>
        );
      })}
    </span>
  );
}
