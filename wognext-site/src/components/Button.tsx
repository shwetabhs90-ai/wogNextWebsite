import type { ButtonHTMLAttributes, ComponentPropsWithRef, ReactNode } from "react";
import { Icon } from "./Icon";

type Variant = "main" | "second";

const VARIANT: Record<Variant, string> = { main: "btn-main", second: "btn-second" };

function Arrow() {
  return <Icon name="arrow-right" className="btn-arrow" />;
}

/** variant: main is the one red action, second is the outline. */
type Common = { variant?: Variant; arrow?: boolean; children: ReactNode };

function classes(variant: Variant, className: string) {
  return ["btn", VARIANT[variant], className].filter(Boolean).join(" ");
}

export function ButtonLink({
  variant = "main",
  arrow = variant === "main",
  children,
  className = "",
  ...rest
}: Common & ComponentPropsWithRef<"a">) {
  return (
    <a className={classes(variant, className)} {...rest}>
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
    <button type={type} className={classes(variant, className)} {...rest}>
      {children}
      {arrow && <Arrow />}
    </button>
  );
}
