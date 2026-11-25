import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, ClipboardList, Plus } from "lucide-react";
import { workoutPlanApi } from "../../apis/workout-plan";
import type { WorkoutPlan } from "../../db";
import { planPrimaryClass } from "../../components/shared/workout-plan-styles";

export function WorkoutPlans() {
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    workoutPlanApi.getAll()
      .then((data) => { if (!cancelled) setPlans(data); })
      .catch(() => { if (!cancelled) setError("Impossibile caricare le schede."); })
      .finally(() => { if (!cancelled) setIsLoading(false); });
    return () => { cancelled = true; };
  }, []);

  if (isLoading) return <p role="status" className="px-4 py-6 text-text-secondary">Caricamento schede...</p>;

  if (error) return <p role="alert" className="px-4 py-6 text-sm text-danger">{error}</p>;

  if (plans.length === 0) {
    return (
      <section className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-4 text-center">
        <span className="flex size-14 items-center justify-center rounded-card bg-primary/10 text-primary">
          <ClipboardList size={26} aria-hidden="true" />
        </span>
        <h2 className="text-base font-semibold">Nessuna scheda</h2>
        <p className="text-sm text-text-secondary">Organizza i tuoi allenamenti creando la tua prima scheda.</p>
        <div className="inline-flex">
          <Link to="/workout-plans/new" state={{ returnTo: "/workout-plans" }} className={`${planPrimaryClass} gap-2`}>
            <Plus size={18} aria-hidden="true" /> Crea scheda
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-3 px-4 pb-4">
      {plans.map((plan) => (
        <Link key={plan.id} to={`/workout-plans/${plan.id}`} className="flex items-center justify-between gap-3 rounded-card border border-border-subtle bg-surface px-4 py-4 transition-colors hover:border-primary/50">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{plan.name}</span>
              {plan.isActive && <span className="rounded-full bg-primary/15 px-2 py-1 text-xs font-medium text-primary">Attiva</span>}
            </div>
            <p className="text-xs text-text-secondary">
              {plan.durationWeeks === null ? "Senza scadenza" : `${plan.durationWeeks} settimane`}
              {plan.startDate ? ` · Dal ${plan.startDate.split("-").reverse().join("/")}` : " · Non ancora iniziata"}
            </p>
          </div>
          <ChevronRight size={20} aria-hidden="true" className="shrink-0 text-text-secondary" />
        </Link>
      ))}
    </div>
  );
}
