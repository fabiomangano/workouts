import type { ComponentProps } from "react";

export function ExerciseFilterChip({ className = "", ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm focus-visible:outline-2 focus-visible:outline-primary ${props["aria-pressed"] ? "border-primary bg-primary text-app-bg" : "border-border-subtle bg-surface text-text-secondary"} ${className}`}
    />
  );
}
