import type { ComponentProps } from "react";
import { Link } from "react-router-dom";

type ButtonProps = { variant: "primary" | "soft" | "ghost" | "outline" | "danger" | "header-action" } & (
  | (ComponentProps<"button"> & { to?: never })
  | ComponentProps<typeof Link>
);

const base = "inline-flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-control px-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const variants = {
  primary: "bg-primary text-app-bg hover:bg-primary/90 active:bg-primary/80",
  soft: "border-0 bg-primary/10 px-3 text-primary hover:bg-primary/15 active:bg-primary/20",
  ghost: "border-0 bg-transparent text-primary hover:bg-primary/10 active:bg-primary/15",
  outline: "border border-text-secondary/60 bg-transparent text-text-primary not-disabled:hover:bg-surface-elevated not-disabled:active:bg-surface-elevated/70 disabled:opacity-40",
  danger: "bg-danger text-app-bg hover:bg-danger/90 active:bg-danger/80 disabled:opacity-50",
};
const headerActionTarget = "group/header-action inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full disabled:opacity-50 focus-visible:outline-none";
const headerActionPill = "inline-flex items-center gap-1 rounded-full border border-primary/45 px-2.5 py-1 text-xs leading-4 font-medium whitespace-nowrap text-primary transition-colors group-active/header-action:bg-primary/10 group-disabled/header-action:bg-transparent group-focus-visible/header-action:outline-2 group-focus-visible/header-action:outline-offset-2 group-focus-visible/header-action:outline-primary [&>svg]:size-3.5 [&>svg]:shrink-0";

export function Button({ variant, className = "", children, ...props }: ButtonProps) {
  const styles = variant === "header-action" ? headerActionTarget : `${base} ${variants[variant]}`;
  const content = variant === "header-action" ? <span className={headerActionPill}>{children}</span> : children;
  if (props.to !== undefined) return <Link {...props} className={`${styles} ${className}`}>{content}</Link>;
  return <button type="button" {...props} className={`${styles} ${className}`}>{content}</button>;
}
