import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "../../components/shared/Button";
import { ConfirmationSheet } from "../../components/shared/ConfirmationSheet";
import { WorkoutPlanOverview, type WorkoutOverviewItem } from "../../components/shared/WorkoutPlanOverview";
import { planAddClass, planPrimaryClass } from "../../components/shared/workout-plan-styles";
import { exerciseApi } from "../../apis/exercise";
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
  const navigate = useNavigate();
  const [plan, setPlan] = useState<WorkoutPlanEntity | null>(null);
  const [workouts, setWorkouts] = useState<WorkoutOverviewItem[]>([]);

  const [loadedId, setLoadedId] = useState<string>();
  const isLoading = loadedId !== id;
  const [isActivating, setIsActivating] = useState(false);
  const [deletingWorkoutId, setDeletingWorkoutId] = useState<
    string | null
  >(null);
  const [pendingDelete, setPendingDelete] = useState<Pick<Workout, "id" | "name"> | null>(null);
  const [confirmPlanDelete, setConfirmPlanDelete] = useState(false);
  const [deletingPlan, setDeletingPlan] = useState(false);
  const [copyingPlan, setCopyingPlan] = useState(false);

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

    const configurationsByWorkout = await Promise.all(
      workoutData.map((workout) => exerciseConfigurationApi.getRecordsForWorkout(workout.id)),
    );
    const exerciseIds = [...new Set(configurationsByWorkout.flatMap((items) => items.map((item) => item.exerciseId)))];
    const catalog = await exerciseApi.getByIds(exerciseIds);
    const exercises = new Map(catalog.flatMap((exercise) => exercise ? [[exercise.id, exercise] as const] : []));
    return {
      planData,
      workoutData: workoutData.map((workout, index) => ({
        id: workout.id,
        name: workout.name,
        weekdays: workout.weekdays,
        exercises: configurationsByWorkout[index].map(({ id, exerciseId }) => ({
          id, name: exercises.get(exerciseId)?.name ?? "Esercizio non disponibile",
          isArchived: exercises.get(exerciseId)?.isArchived,
        })),
      })),
    };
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

  async function copyPlan() {
    if (!plan || copyingPlan) return;
    setCopyingPlan(true);
    setError(null);
    try {
      const copy = await workoutPlanApi.duplicate(plan.id);
      await navigate(`/workout-plans/${copy.id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Impossibile duplicare la scheda.");
    } finally {
      setCopyingPlan(false);
    }
  }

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

  const handleDeleteWorkout = async (workout: Pick<Workout, "id" | "name">) => {
    if (deletingWorkoutId) return;

    setDeletingWorkoutId(workout.id);
    setError(null);

    try {
      await workoutApi.remove(workout.id);

      setWorkouts((existing) => existing.filter((item) => item.id !== workout.id));
      setPendingDelete(null);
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

  async function handleDeletePlan() {
    if (!id || deletingPlan) return;
    setDeletingPlan(true);
    setError(null);
    try {
      await workoutPlanApi.remove(id);
      setConfirmPlanDelete(false);
      navigate("/workout-plans", { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Impossibile eliminare la scheda.");
    } finally {
      setDeletingPlan(false);
    }
  }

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
    <div className="mx-auto w-full min-w-0 space-y-4 px-4 pt-2 pb-4 text-text-primary">
      <WorkoutPlanOverview
        name={plan.name} goal={plan.goal} duration={plan.durationWeeks} active={plan.isActive}
        timing={plan.startDate ? `Dal ${formatDate(plan.startDate)}` : "Da iniziare"}
        workouts={workouts}
        editAction={
          <Button variant="header-action" to={`/workout-plans/${plan.id}/edit`} state={{ returnTo: `/workout-plans/${plan.id}` }}
            aria-label="Modifica scheda">
            <Pencil aria-hidden="true" />Modifica
          </Button>
        }
        onWorkoutClick={({ id }) => navigate(`/workout-plans/${plan.id}/workouts/${id}/configure`)}
        removeWorkout={(workout) => setPendingDelete(workout)}
        removingWorkoutId={deletingWorkoutId ?? undefined}
        addAction={
          <Link to={`/workout-plans/${plan.id}/workouts/new`} className={planAddClass}>
            <Plus size={18} aria-hidden="true" />Aggiungi allenamento
          </Link>
        }
      />

      {!plan.isActive && (
        <section className="space-y-3 border-t border-border-subtle pt-4">
          <button type="button" onClick={() => void handleActivate()} disabled={isActivating || workouts.length === 0} className={planPrimaryClass}>
            {isActivating ? "Attivazione…" : "Imposta come scheda corrente"}
          </button>
          {workouts.length === 0 && <p className="text-center text-xs text-text-secondary">Aggiungi almeno un allenamento con esercizi e giorni programmati per attivare la scheda.</p>}
        </section>
      )}
      <Button variant="outline" className="min-h-11 w-full gap-2" disabled={copyingPlan || deletingPlan} onClick={() => void copyPlan()}>
        <Copy size={16} aria-hidden="true" />{copyingPlan ? "Duplicazione…" : "Duplica scheda"}
      </Button>
      <Button variant="outline" className="w-full gap-2 text-danger!" disabled={copyingPlan} onClick={() => { setError(null); setConfirmPlanDelete(true); }}>
        <Trash2 size={16} aria-hidden="true" /> Elimina scheda
      </Button>
      {error && <p role="alert" className="rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>}

      <ConfirmationSheet open={pendingDelete !== null} variant="destructive" icon={Trash2}
        title={`Eliminare l’allenamento${pendingDelete ? ` «${pendingDelete.name}»` : ""}?`}
        description="Verranno eliminate anche le configurazioni degli esercizi associate a questo allenamento."
        information="Le sessioni completate resteranno nello storico."
        confirmLabel="Elimina allenamento" confirmBusyLabel="Eliminazione…" cancelLabel="Annulla"
        busy={deletingWorkoutId !== null} error={error}
        onCancel={() => { if (!deletingWorkoutId) { setPendingDelete(null); setError(null); } }}
        onConfirm={() => pendingDelete ? handleDeleteWorkout(pendingDelete) : undefined} />

      <ConfirmationSheet open={confirmPlanDelete} variant="destructive" icon={Trash2}
        title={`Eliminare la scheda «${plan.name}»?`}
        description="La scheda, i suoi allenamenti e le relative configurazioni verranno eliminati definitivamente."
        information="Le sessioni storiche completate saranno conservate. Non è possibile eliminare la scheda mentre è in corso una sua sessione."
        confirmLabel="Elimina scheda" confirmBusyLabel="Eliminazione…" cancelLabel="Annulla"
        busy={deletingPlan} error={confirmPlanDelete ? error : null}
        onCancel={() => { if (!deletingPlan) { setConfirmPlanDelete(false); setError(null); } }}
        onConfirm={handleDeletePlan} />

    </div>
  );
}
