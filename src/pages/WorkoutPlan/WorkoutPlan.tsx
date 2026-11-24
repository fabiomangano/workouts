import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Dumbbell,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";

import { workoutPlanApi } from "../../apis/workout-plan";
import { workoutApi } from "../../apis/workout";
import type {
  Workout,
  WorkoutPlan as WorkoutPlanEntity,
} from "../../db";

const WEEKDAYS = [
  "",
  "Lun",
  "Mar",
  "Mer",
  "Gio",
  "Ven",
  "Sab",
  "Dom",
];

function formatDate(value: string): string {
  const [year, month, day] = value.split("-").map(Number);

  return new Intl.DateTimeFormat("it-IT", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

function formatWeekdays(weekdays: number[]): string {
  if (weekdays.length === 0) {
    return "Nessun giorno assegnato";
  }

  return [...weekdays]
    .sort((a, b) => a - b)
    .map((day) => WEEKDAYS[day])
    .join(" · ");
}

export function WorkoutPlan() {
  const { id } = useParams<{ id: string }>();

  const [plan, setPlan] = useState<WorkoutPlanEntity | null>(null);
  const [workouts, setWorkouts] = useState<Workout[]>([]);

  const [isLoading, setIsLoading] = useState(true);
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

    return { planData, workoutData };
  }, [id]);

  useEffect(() => {
    let cancelled = false;

    setIsLoading(true);
    setError(null);

    loadPlan()
      .then(({ planData, workoutData }) => {
        if (cancelled) return;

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
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [loadPlan]);

  const handleActivate = async () => {
    if (!id || isActivating) return;

    setIsActivating(true);
    setError(null);

    try {
      await workoutPlanApi.activate(id);

      const updated = await workoutPlanApi.getById(id);

      if (updated) {
        setPlan(updated);
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Impossibile attivare la scheda.",
      );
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

      if (id) {
        const updatedWorkouts = await workoutApi.getByPlanId(id);
        setWorkouts(updatedWorkouts);
      }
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
    <div className="mx-auto w-full min-w-0 space-y-6 px-4 pb-36 text-text-primary">
      {/* General information */}
      <section className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="break-words text-xl font-bold">
              {plan.name}
            </h1>

            <p className="mt-2 text-sm text-text-secondary">
              {plan.isActive
                ? "Scheda corrente"
                : "Scheda non attiva"}
            </p>
          </div>

          <Link
            to={`/workout-plans/${plan.id}/edit`}
            state={{ returnTo: `/workout-plans/${plan.id}` }}
            aria-label="Modifica scheda"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control border border-border-subtle bg-surface text-text-primary"
          >
            <Pencil size={18} aria-hidden="true" />
          </Link>
        </div>

        <div className="rounded-card border border-border-subtle bg-surface p-4">
          <div className="flex items-start gap-3">
            <CalendarDays
              size={20}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-primary"
            />

            <div className="space-y-1">
              <p className="text-sm font-medium">
                Durata
              </p>

              <p className="text-sm text-text-secondary">
                {plan.durationWeeks === null ? "Senza scadenza" : `${plan.durationWeeks} settimane`}
                {plan.startDate ? ` · Dal ${formatDate(plan.startDate)}` : " · Non ancora iniziata"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Workouts */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">
            Allenamenti
          </h2>

          <Link
            to={`/workout-plans/${plan.id}/workouts/new`}
            className="inline-flex items-center gap-1.5 rounded-control bg-primary px-3 py-2.5 text-sm font-semibold text-app-bg"
          >
            <Plus size={18} aria-hidden="true" />
            Aggiungi
          </Link>
        </div>

        {workouts.length === 0 ? (
          <div className="rounded-card border border-border-subtle bg-surface px-5 py-8 text-center">
            <Dumbbell
              size={28}
              aria-hidden="true"
              className="mx-auto text-text-secondary"
            />

            <p className="mt-4 font-semibold">
              Nessun allenamento
            </p>

            <p className="mt-2 text-sm leading-relaxed text-text-secondary">
              Aggiungi il primo allenamento, configura gli
              esercizi e assegna i giorni della settimana.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {workouts.map((workout) => {
              const detailUrl =
                `/workout-plans/${plan.id}` +
                `/workouts/${workout.id}`;

              const isDeleting =
                deletingWorkoutId === workout.id;

              return (
                <div
                  key={workout.id}
                  className="flex min-w-0 items-center gap-2 rounded-card border border-border-subtle bg-surface p-3"
                >
                  <Link
                    to={detailUrl}
                    className="flex min-w-0 flex-1 items-center justify-between gap-3 px-1 py-1"
                  >
                    <div className="min-w-0">
                      <p className="break-words font-semibold">
                        {workout.name}
                      </p>

                      <p className="mt-1 text-xs text-text-secondary">
                        {formatWeekdays(workout.weekdays)}
                      </p>
                    </div>

                    <ChevronRight
                      size={20}
                      aria-hidden="true"
                      className="shrink-0 text-text-secondary"
                    />
                  </Link>

                  <button
                    type="button"
                    aria-label={`Elimina ${workout.name}`}
                    title="Elimina allenamento"
                    disabled={deletingWorkoutId !== null}
                    onClick={() => handleDeleteWorkout(workout)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control border border-border-subtle text-text-secondary transition-colors hover:border-danger hover:text-danger disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Trash2
                      size={18}
                      aria-hidden="true"
                      className={isDeleting ? "animate-pulse" : ""}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Activation */}
      <section className="space-y-3 border-t border-border-subtle pt-6">
        {plan.isActive ? (
          <div className="flex items-center gap-3 rounded-card border border-primary/30 bg-primary/10 p-4 text-primary">
            <CheckCircle2 size={22} aria-hidden="true" />

            <p className="text-sm font-semibold">
              Questa è la tua scheda corrente
            </p>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={handleActivate}
              disabled={isActivating || workouts.length === 0}
              className="flex w-full items-center justify-center rounded-control bg-primary px-4 py-4 text-sm font-semibold text-app-bg transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isActivating
                ? "Attivazione..."
                : "Imposta come scheda corrente"}
            </button>

            {workouts.length === 0 && (
              <p className="text-center text-xs text-text-secondary">
                Aggiungi almeno un allenamento con esercizi
                e giorni programmati per attivare la scheda.
              </p>
            )}
          </>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
          >
            {error}
          </p>
        )}
      </section>
    </div>
  );
}
