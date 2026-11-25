import type { ComponentProps } from "react";
import { Link } from "react-router-dom";

type ButtonProps = { variant: "primary" | "ghost" } & (
  | (ComponentProps<"button"> & { to?: never })
  | ComponentProps<typeof Link>
);

const base = "inline-flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-control px-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const variants = {
  primary: "bg-primary text-app-bg hover:bg-primary/90 active:bg-primary/80",
  ghost: "border-0 bg-transparent text-primary hover:bg-primary/10 active:bg-primary/15",
};

export function Button({ variant, className = "", ...props }: ButtonProps) {
  const styles = `${base} ${variants[variant]} ${className}`;
  if (props.to !== undefined) return <Link {...props} className={styles} />;
  return <button type="button" {...props} className={styles} />;
}
