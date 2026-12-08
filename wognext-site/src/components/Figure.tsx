import type { ReactNode } from "react";

/** The one caption form: mono, FIG. n then the name, in --ink-3. */
export function FigCaption({ n, name }: { n: number; name: string }) {
  return (
    <figcaption className="label fig-caption">
      <span>Fig. {n}</span>
      <span>{name}</span>
    </figcaption>
  );
}

export function Fig({
  n,
  name,
  framing = "open",
  children,
}: {
  n: number;
  name: string;
  framing?: "open" | "plate";
  children: ReactNode;
}) {
  return (
    <figure className={framing === "plate" ? "fig fig-plate plate" : "fig"}>
      {children}
      <FigCaption n={n} name={name} />
    </figure>
  );
}
