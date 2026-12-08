import { Keyboard, Loupe, Relay, Settle } from "@lucasmarkes/hairline/react";
import type { ReactNode } from "react";
import type { Figure as FigureName } from "../content";

const FIGURES = { Keyboard, Loupe, Relay, Settle };

/** The one caption form: mono, FIG. n then the name, in --ink-3. */
export function FigCaption({ n, name }: { n: number; name: string }) {
  return (
    <figcaption className="label fig-caption">
      <span>Fig. {n}</span>
      <span>{name}</span>
    </figcaption>
  );
}

/** A hairline figure on its plate (5:4), themed by the --hairline-* tokens. */
export function LineFigure({ figure, label }: { figure: FigureName; label: string }) {
  const Component = FIGURES[figure];
  return <Component className="line-figure" intensity={0.5} play theme="light" label={label} />;
}

/** framing: "open" sits on the page; "plate" fills a plate edge to edge, its caption on a rule. */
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
    <figure className={framing === "plate" ? "fig fig-plate" : "fig"}>
      {children}
      <FigCaption n={n} name={name} />
    </figure>
  );
}
