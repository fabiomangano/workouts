import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardList, ListChecks, Plus } from "lucide-react";
import { workoutPlanApi } from "../../apis/workout-plan";
import type { WorkoutPlan } from "../../db";
import { EmptyState } from "../../components/shared/EmptyState";
import { CatalogCard } from "../../components/shared/CatalogCard";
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
      <EmptyState
        icon={<ClipboardList size={26} aria-hidden="true" />}
        title="Nessuna scheda"
        description="Organizza i tuoi allenamenti creando la tua prima scheda."
        action={<div className="inline-flex">
          <Link to="/workout-plans/new" state={{ returnTo: "/workout-plans" }} className={`${planPrimaryClass} gap-2`}>
            <Plus size={18} aria-hidden="true" /> Crea scheda
          </Link>
        </div>}
      />
    );
  }

  return (
    <div className="space-y-3 px-4 pb-4">
      {plans.map((plan) => (
        <CatalogCard
          key={plan.id}
          to={`/workout-plans/${plan.id}`}
          icon={<ListChecks size={18} aria-hidden="true" />}
          title={
            <span className="flex flex-wrap items-center gap-2">
              {plan.name}
              {plan.isActive && <span className="rounded-full bg-primary/15 px-2 py-1 text-xs font-medium text-primary">Attiva</span>}
            </span>
          }
          subtitle={`${plan.durationWeeks === null ? "Senza scadenza" : `${plan.durationWeeks} settimane`}${
            plan.startDate ? ` · Dal ${plan.startDate.split("-").reverse().join("/")}` : " · Non ancora iniziata"
          }`}
        />
      ))}
    </div>
  );
}
