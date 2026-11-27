import { Plus } from "lucide-react";
import { Link } from "react-router-dom";

interface NoWorkoutPlanProps {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: {
    label: string;
    to: string;
    state?: { returnTo: string };
  };
}

export function NoWorkoutPlan({
  eyebrow,
  title,
  description,
  action,
}: NoWorkoutPlanProps) {
  return (
    <div className="flex flex-col items-center gap-(--home-action-gap)">
      <div className="flex flex-col items-center gap-(--home-info-gap)">
        {eyebrow && (
          <p className="text-xs leading-tight font-medium tracking-[0.14em] text-text-secondary uppercase">
            {eyebrow}
          </p>
        )}
        <div className="flex flex-col items-center gap-2">
          <h2 className="text-3xl leading-[1.1] font-bold tracking-tight">{title}</h2>
          {description && <p className="text-sm text-text-secondary">{description}</p>}
        </div>
      </div>
      {action && (
        <Link
          to={action.to}
          state={action.state}
          aria-label={action.label}
          className="flex size-16 items-center justify-center rounded-full bg-primary text-app-bg active:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary motion-safe:transition-transform motion-safe:active:scale-95"
        >
          <Plus size={29} strokeWidth={2.5} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
