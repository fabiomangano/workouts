import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2, ChevronRight, Plus, Trash2 } from "lucide-react";
import { WeeklySchedule, WorkoutListHeading, WorkoutPlanInformation, WorkoutRowText } from "../../components/shared/WorkoutPlanOverview";
import { planAddClass, planIconClass, planPrimaryClass, workoutRowClass } from "../../components/shared/workout-plan-styles";
import { exerciseConfigurationApi } from "../../apis/exercise-configuration";
import { workoutPlanApi } from "../../apis/workout-plan";
import { workoutApi } from "../../apis/workout";
import type {
  Workout,
  WorkoutPlan as WorkoutPlanEntity,
} from "../../db";

function formatDate(value: string): string {
  const [year, month, day] = value.split("-").map(Number);

  return new Intl.DateTimeFormat("it-IT", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

export function WorkoutPlan() {
  const { id } = useParams<{ id: string }>();
  const [plan, setPlan] = useState<WorkoutPlanEntity | null>(null);
  const [workouts, setWorkouts] = useState<(Workout & { exerciseCount: number })[]>([]);

  const [loadedId, setLoadedId] = useState<string>();
  const isLoading = loadedId !== id;
  const [isActivating, setIsActivating] = useState(false);
  const [deletingWorkoutId, setDeletingWorkoutId] = useState<
    string | null
  >(null);

  const [error, setError] = useState<string | null>(null);

  const loadPlan = useCallback(async () => {
    if (!id) {
      throw new Error("Identificativo scheda mancante.");
    }

    const [planData, workoutData] = await Promise.all([
      workoutPlanApi.getById(id),
      workoutApi.getByPlanId(id),
    ]);

    if (!planData) {
      throw new Error("Scheda non trovata.");
    }

    const withCounts = await Promise.all(workoutData.map(async (workout) => ({
      ...workout,
      exerciseCount: await exerciseConfigurationApi.countByWorkoutId(workout.id),
    })));
    return { planData, workoutData: withCounts };
  }, [id]);

  useEffect(() => {
    let cancelled = false;

    loadPlan()
      .then(({ planData, workoutData }) => {
        if (cancelled) return;

        setError(null);
        setPlan(planData);
        setWorkouts(workoutData);
      })
      .catch((error) => {
        if (!cancelled) {
          setError(
            error instanceof Error
              ? error.message
              : "Impossibile caricare la scheda.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadedId(id);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id, loadPlan]);

  const handleActivate = async () => {
    if (!id || isActivating) return;

    setIsActivating(true);
    setError(null);

    try {
      await workoutPlanApi.activate(id);
      const updated = await workoutPlanApi.getById(id);
      if (updated) setPlan(updated);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Impossibile attivare la scheda.";
      setError(message);
    } finally {
      setIsActivating(false);
    }
  };

  const handleDeleteWorkout = async (workout: Workout) => {
    if (deletingWorkoutId) return;

    const confirmed = window.confirm(
      `Vuoi eliminare "${workout.name}"?\n\n` +
      "Verranno eliminate anche le configurazioni degli esercizi " +
      "associate a questo allenamento. " +
      "Le sessioni completate resteranno nello storico.",
    );

    if (!confirmed) return;

    setDeletingWorkoutId(workout.id);
    setError(null);

    try {
      await workoutApi.remove(workout.id);

      setWorkouts((existing) => existing.filter((item) => item.id !== workout.id));
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Impossibile eliminare l'allenamento.",
      );
    } finally {
      setDeletingWorkoutId(null);
    }
  };

  if (isLoading) {
    return (
      <p role="status" className="px-4 py-6 text-text-secondary">
        Caricamento scheda...
      </p>
    );
  }

  if (!plan) {
    return (
      <p role="alert" className="px-4 py-6 text-danger">
        {error ?? "Scheda non trovata."}
      </p>
    );
  }

  return (
    <div className="mx-auto w-full min-w-0 space-y-6 px-4 pt-2 pb-36 text-text-primary">
      <section className="space-y-3">
        {plan.isActive && <p className="flex items-center gap-2 text-sm font-medium text-primary"><CheckCircle2 size={18} aria-hidden="true" />Scheda corrente</p>}
        <WorkoutPlanInformation goal={plan.goal} duration={plan.durationWeeks} timing={plan.startDate ? `Dal ${formatDate(plan.startDate)}` : "Da iniziare"} />
      </section>

      <WeeklySchedule days={workouts.flatMap((workout) => workout.weekdays)} />

      <section aria-label="Allenamenti configurati" className="space-y-3 border-t border-border-subtle pt-4">
        <WorkoutListHeading count={workouts.length} />
        {workouts.length === 0 && <p className="text-sm text-text-secondary">Nessun allenamento.</p>}
        {workouts.map((workout) => (
          <div key={workout.id} className="flex min-w-0 items-center gap-2 rounded-control border border-border-subtle bg-surface pr-2">
            <Link to={`/workout-plans/${plan.id}/workouts/${workout.id}`} className={`${workoutRowClass} flex-1`}>
              <WorkoutRowText name={workout.name} days={workout.weekdays} exerciseCount={workout.exerciseCount} />
              <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-text-secondary" />
            </Link>
            <button type="button" aria-label={`Elimina ${workout.name}`} disabled={deletingWorkoutId !== null}
              onClick={() => void handleDeleteWorkout(workout)} className={`${planIconClass} text-text-secondary hover:text-danger`}>
              <Trash2 size={18} aria-hidden="true" className={deletingWorkoutId === workout.id ? "animate-pulse" : ""} />
            </button>
          </div>
        ))}
        <Link to={`/workout-plans/${plan.id}/workouts/new`} className={planAddClass}>
          <Plus size={18} aria-hidden="true" />Aggiungi allenamento
        </Link>
      </section>

      {!plan.isActive && (
        <section className="space-y-3 border-t border-border-subtle pt-4">
          <button type="button" onClick={() => void handleActivate()} disabled={isActivating || workouts.length === 0} className={planPrimaryClass}>
            {isActivating ? "Attivazione…" : "Imposta come scheda corrente"}
          </button>
          {workouts.length === 0 && <p className="text-center text-xs text-text-secondary">Aggiungi almeno un allenamento con esercizi e giorni programmati per attivare la scheda.</p>}
        </section>
      )}
      {error && <p role="alert" className="rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>}

    </div>
  );
}
