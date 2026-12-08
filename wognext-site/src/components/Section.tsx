import type { ReactNode } from "react";

type Props = {
  id: string;
  name: string;
  labelledBy?: string;
  className?: string;
  children?: ReactNode;
};

/** A section: a full-width rule with its mono label on it, then the section's own layout. */
export function Section({ id, name, labelledBy, className = "", children }: Props) {
  return (
    <section id={id} className={`container section ${className}`} aria-labelledby={labelledBy}>
      <div className="section-mark">
        <p className="label">{name}</p>
      </div>
      {children}
    </section>
  );
}
