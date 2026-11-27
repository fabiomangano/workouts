import type { ReactNode } from "react";
import { Button } from "./Button";

type EmptyStateAction = {
  label: string;
  icon?: ReactNode;
} & (
  | { to: string; state?: unknown; onClick?: never }
  | { to?: never; state?: never; onClick: () => void }
);

export function EmptyState({ icon, title, description, action, layout = "centered", className = "" }: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: EmptyStateAction;
  layout?: "centered" | "inline";
  className?: string;
}) {
  const container = layout === "centered"
    ? "flex min-h-0 flex-1 flex-col items-center justify-center px-4 py-8 text-center"
    : "flex flex-col items-center px-4 py-8 text-center";

  return (
    <section className={`${container} ${className}`}>
      <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-xl border border-border-subtle bg-surface/40 text-primary [&>svg]:size-7 [&>svg]:stroke-[1.75]">
        {icon}
      </span>
      <h2 className="mt-5 max-w-[17.5rem] text-lg font-semibold text-text-primary">{title}</h2>
      {description && <p className="mt-2 max-w-[17.5rem] text-sm leading-relaxed text-text-secondary">{description}</p>}
      {action && (
        <div className="mt-6">
          {action.to ? (
            <Button variant="soft" to={action.to} state={action.state}>
              {action.icon}{action.label}
            </Button>
          ) : (
            <Button variant="soft" onClick={action.onClick}>
              {action.icon}{action.label}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
