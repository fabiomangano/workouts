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
    <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-16 text-center">
      {eyebrow && (
        <p className="mb-2 text-xs uppercase tracking-[0.2em] text-text-secondary">
          {eyebrow}
        </p>
      )}
      <h1 className="text-3xl font-bold leading-[1.1] tracking-tight">
        {title}
      </h1>
      {description && (
        <p className="mt-4 text-sm text-text-secondary">
          {description}
        </p>
      )}
      {action && (
        <Link
          to={action.to}
          state={action.state}
          aria-label={action.label}
          className="mt-7 flex size-16 items-center justify-center rounded-full bg-primary text-app-bg shadow-[0_0_28px_rgba(198,255,0,0.18)] transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <Plus size={29} strokeWidth={2.5} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
