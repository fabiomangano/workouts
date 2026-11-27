import { useEffect, useState } from "react";
import { ListChecks, Plus } from "lucide-react";
import { workoutPlanApi } from "../../apis/workout-plan";
import type { WorkoutPlan } from "../../db";
import { EmptyState } from "../../components/shared/EmptyState";
import { CatalogCard } from "../../components/shared/CatalogCard";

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

  if (isLoading) return null;

  if (error) return <p role="alert" className="px-4 py-6 text-sm text-danger">{error}</p>;

  if (plans.length === 0) {
    return (
      <EmptyState
        icon={<ListChecks aria-hidden="true" />}
        title="Nessuna scheda"
        description="Organizza i tuoi allenamenti creando la tua prima scheda."
        action={{ label: "Crea scheda", icon: <Plus size={16} aria-hidden="true" />, to: "/workout-plans/new", state: { returnTo: "/workout-plans" } }}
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
