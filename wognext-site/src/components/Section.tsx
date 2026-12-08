import type { ReactNode } from "react";

type Props = {
  id: string;
  labelledBy?: string;
  className?: string;
  children?: ReactNode;
};

/**
 * A section: a full-width rule at the top of the space between sections, then the section's own
 * layout, which starts with its SectionHead (DIRECTION.md, Rhythm and hierarchy).
 */
export function Section({ id, labelledBy, className = "", children }: Props) {
  return (
    <section id={id} className={`container section ${className}`} aria-labelledby={labelledBy}>
      {children}
    </section>
  );
}

type HeadProps = {
  eyebrow: string;
  title: ReactNode;
  titleId: string;
  lead?: ReactNode;
  className?: string;
};

/** The section head: the eyebrow, 12 px, the h2, 16 px, the lead. Its content follows 48 px below. */
export function SectionHead({ eyebrow, title, titleId, lead, className = "" }: HeadProps) {
  return (
    <header className={`section-head ${className}`}>
      <p className="label">{eyebrow}</p>
      <h2 id={titleId} className="h2">
        {title}
      </h2>
      {lead && <p className="lead">{lead}</p>}
    </header>
  );
}
