
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Plus } from "lucide-react";

import { workoutPlanApi } from "../../apis/workout-plan";
import type { WorkoutPlan } from "../../db";

export function WorkoutPlans() {
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    workoutPlanApi
      .getAll()
      .then((data) => {
        if (!cancelled) setPlans(data);
      })
      .catch(() => {
        if (!cancelled) {
          setError("Impossibile caricare le schede.");
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (isLoading) {
    return (
      <p
        role="status"
        className="px-4 py-6 text-text-secondary"
      >
        Caricamento schede...
      </p>
    );
  }

  return (
    <div className="flex w-full flex-col gap-6 px-4 pb-36 text-text-primary">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">Le tue schede</h1>

        <Link
          to="/workout-plans/new"
          className="inline-flex items-center gap-2 rounded-control bg-primary px-4 py-3 text-sm font-semibold text-app-bg"
        >
          <Plus size={18} aria-hidden="true" />
          Nuova
        </Link>
      </div>

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      {!error && plans.length === 0 && (
        <div className="rounded-card border border-border-subtle bg-surface px-5 py-10 text-center">
          <p className="text-base font-semibold">
            Nessuna scheda
          </p>

          <p className="mt-2 text-sm leading-relaxed text-text-secondary">
            Crea la tua prima scheda per organizzare
            gli allenamenti e programmare le giornate.
          </p>

          <Link
            to="/workout-plans/new"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-control bg-primary px-5 py-3 text-sm font-semibold text-app-bg"
          >
            <Plus size={18} aria-hidden="true" />
            Crea scheda
          </Link>
        </div>
      )}

      {!error && plans.length > 0 && (
        <div className="space-y-3">
          {plans.map((plan) => (
            <Link
              key={plan.id}
              to={`/workout-plans/${plan.id}`}
              className="flex items-center justify-between gap-3 rounded-card border border-border-subtle bg-surface px-4 py-4 transition-colors hover:border-primary/50"
            >
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">
                    {plan.name}
                  </span>

                  {plan.isActive && (
                    <span className="rounded-full bg-primary/15 px-2 py-1 text-xs font-medium text-primary">
                      Attiva
                    </span>
                  )}
                </div>

                <p className="text-xs text-text-secondary">
                  Dal {plan.startDate}
                  {plan.endDate
                    ? ` al ${plan.endDate}`
                    : " · Senza scadenza"}
                </p>
              </div>

              <ChevronRight
                size={20}
                aria-hidden="true"
                className="shrink-0 text-text-secondary"
              />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
