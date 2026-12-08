import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "main" | "second";

function Arrow() {
  return (
    <svg className="btn-arrow" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M1 6h9.5M6.5 2 10.5 6l-4 4" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

type Common = { variant?: Variant; arrow?: boolean; children: ReactNode };

export function ButtonLink({
  variant = "main",
  arrow = variant === "main",
  children,
  className = "",
  ...rest
}: Common & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a className={`btn btn-${variant} ${className}`} {...rest}>
      {children}
      {arrow && <Arrow />}
    </a>
  );
}

export function Button({
  variant = "main",
  arrow = variant === "main",
  children,
  className = "",
  type = "button",
  ...rest
}: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={`btn btn-${variant} ${className}`} {...rest}>
      {children}
      {arrow && <Arrow />}
    </button>
  );
}
