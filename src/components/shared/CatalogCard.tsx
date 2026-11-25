import type { ReactNode } from "react";
import { Check, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { workoutRowClass } from "./workout-plan-styles";

type CatalogCardProps = {
  icon: ReactNode;
  title: ReactNode;
  subtitle: ReactNode;
} & (
  | { to: string; state?: unknown; onNavigate?: () => void; selected?: never; onSelect?: never }
  | { to?: never; state?: never; onNavigate?: never; selected: boolean; onSelect: () => void }
  | { to?: never; state?: never; onNavigate?: never; selected?: never; onSelect?: never; onActivate: () => void; current?: boolean }
);

const cardClass = `${workoutRowClass} w-full border border-border-subtle bg-surface`;

export function CatalogCard({ icon, title, subtitle, to, state, onNavigate, selected, onSelect, ...action }: CatalogCardProps) {
  const content = (
    <>
      <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-control bg-surface-elevated">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold">{title}</span>
        <span className="block text-sm text-text-secondary">{subtitle}</span>
      </span>
    </>
  );

  if (to !== undefined) {
    return (
      <Link to={to} state={state} onClick={onNavigate} className={`${cardClass} group hover:bg-surface-elevated`}>
        {content}
        <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-text-secondary group-hover:text-primary" />
      </Link>
    );
  }

  if ("onActivate" in action) {
    return (
      <button type="button" aria-current={action.current || undefined} onClick={action.onActivate}
        className={`${cardClass} group hover:bg-surface-elevated ${action.current ? "border-primary! bg-primary/10!" : ""}`}>
        {content}
        <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-text-secondary group-hover:text-primary" />
      </button>
    );
  }

  return (
    <button type="button" aria-pressed={selected} onClick={onSelect} className={cardClass}>
      {content}
      <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full ${selected ? "size-6 bg-primary text-app-bg" : "size-5 bg-text-secondary"}`}>
        {selected && <Check size={16} />}
      </span>
    </button>
  );
}
