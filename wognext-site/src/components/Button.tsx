import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "main" | "second";
type Size = "normal" | "tight";

const VARIANT: Record<Variant, string> = { main: "btn-main", second: "btn-second" };
const SIZE: Record<Size, string> = { normal: "", tight: "btn-tight" };

function Arrow() {
  return (
    <svg className="btn-arrow" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M1 6h9.5M6.5 2 10.5 6l-4 4" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

/** variant: main is the one red action, second is the outline. size: tight sheds side padding on narrow screens. */
type Common = { variant?: Variant; size?: Size; arrow?: boolean; children: ReactNode };

function classes(variant: Variant, size: Size, className: string) {
  return ["btn", VARIANT[variant], SIZE[size], className].filter(Boolean).join(" ");
}

export function ButtonLink({
  variant = "main",
  size = "normal",
  arrow = variant === "main",
  children,
  className = "",
  ...rest
}: Common & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a className={classes(variant, size, className)} {...rest}>
      {children}
      {arrow && <Arrow />}
    </a>
  );
}

export function Button({
  variant = "main",
  size = "normal",
  arrow = variant === "main",
  children,
  className = "",
  type = "button",
  ...rest
}: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={classes(variant, size, className)} {...rest}>
      {children}
      {arrow && <Arrow />}
    </button>
  );
}
