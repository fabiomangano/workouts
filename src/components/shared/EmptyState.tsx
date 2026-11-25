import type { ReactNode } from "react";

export function EmptyState({ icon, title, description, action }: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-4 text-center">
      <span className="flex size-14 items-center justify-center rounded-card bg-primary/10 text-primary">{icon}</span>
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="max-w-xs text-sm text-text-secondary">{description}</p>
      {action}
    </section>
  );
}
