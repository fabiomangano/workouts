
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  CalendarDays,
  ChevronRight,
  Dumbbell,
  Pencil,
  Plus,
} from "lucide-react";

import { workoutApi } from "../../apis/workout";
import {
  db,
  type Exercise,
  type ExerciseConfiguration,
  type Workout as WorkoutEntity,
} from "../../db";

const WEEKDAYS = [
  "",
  "Lunedì",
  "Martedì",
  "Mercoledì",
  "Giovedì",
  "Venerdì",
  "Sabato",
  "Domenica",
];

interface ConfiguredExercise {
  configuration: ExerciseConfiguration;
  exercise: Exercise;
}

export function Workout() {
  const { planId, workoutId } = useParams<{
    planId: string;
    workoutId: string;
  }>();

  const [workout, setWorkout] = useState<WorkoutEntity | null>(null);
  const [exercises, setExercises] = useState<ConfiguredExercise[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadWorkout() {
      if (!workoutId || !planId) {
        throw new Error("Allenamento non valido.");
      }

      const workoutData = await workoutApi.getById(workoutId);

      if (!workoutData || workoutData.planId !== planId) {
        throw new Error("Allenamento non trovato.");
      }

      const configurations = await db.exerciseConfigurations
        .where("workoutId")
        .equals(workoutId)
        .sortBy("order");

      const exerciseData = await Promise.all(
        configurations.map((configuration) =>
          db.exercises.get(configuration.exerciseId),
        ),
      );

      const configuredExercises: ConfiguredExercise[] =
        configurations.flatMap((configuration, index) => {
          const exercise = exerciseData[index];

          return exercise
            ? [{ configuration, exercise }]
            : [];
        });

      return {
        workoutData,
        configuredExercises,
      };
    }

    setIsLoading(true);
    setError(null);

    loadWorkout()
      .then(({ workoutData, configuredExercises }) => {
        if (cancelled) return;

        setWorkout(workoutData);
        setExercises(configuredExercises);
      })
      .catch((error) => {
        if (!cancelled) {
          setError(
            error instanceof Error
              ? error.message
              : "Impossibile caricare l'allenamento.",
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
  }, [planId, workoutId]);

  if (isLoading) {
    return (
      <p role="status" className="px-4 py-6 text-text-secondary">
        Caricamento allenamento...
      </p>
    );
  }

  if (!workout) {
    return (
      <p role="alert" className="px-4 py-6 text-danger">
        {error ?? "Allenamento non trovato."}
      </p>
    );
  }

  const formattedWeekdays =
    workout.weekdays.length > 0
      ? [...workout.weekdays]
        .sort((a, b) => a - b)
        .map((day) => WEEKDAYS[day])
        .join(" · ")
      : "Nessun giorno programmato";

  const workoutBaseUrl =
    `/workout-plans/${workout.planId}/workouts/${workout.id}`;

  return (
    <div className="mx-auto w-full min-w-0 space-y-6 px-4 pb-36 text-text-primary">
      {/* General information */}
      <section className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="break-words text-xl font-bold">
              {workout.name}
            </h1>

            <p className="mt-2 text-sm text-text-secondary">
              Allenamento programmato
            </p>
          </div>

          <Link
            to={`${workoutBaseUrl}/edit`}
            aria-label="Modifica allenamento"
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

            <div className="min-w-0 space-y-1">
              <p className="text-sm font-medium">
                Giorni programmati
              </p>

              <p className="text-sm leading-relaxed text-text-secondary">
                {formattedWeekdays}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Exercises */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">
            Esercizi
          </h2>

          <Link
            to={`${workoutBaseUrl}/exercises/new`}
            className="inline-flex items-center gap-1.5 rounded-control bg-primary px-3 py-2.5 text-sm font-semibold text-app-bg"
          >
            <Plus size={18} aria-hidden="true" />
            Aggiungi
          </Link>
        </div>

        {exercises.length === 0 ? (
          <div className="rounded-card border border-border-subtle bg-surface px-5 py-8 text-center">
            <Dumbbell
              size={28}
              aria-hidden="true"
              className="mx-auto text-text-secondary"
            />

            <p className="mt-4 font-semibold">
              Nessun esercizio
            </p>

            <p className="mt-2 text-sm leading-relaxed text-text-secondary">
              Aggiungi gli esercizi dal catalogo per configurare
              serie, ripetizioni, carichi e recuperi.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {exercises.map(({ configuration, exercise }) => (
              <Link
                key={configuration.id}
                to={`${workoutBaseUrl}/exercises/${configuration.id}/edit`}
                className="flex min-w-0 items-center justify-between gap-3 rounded-card border border-border-subtle bg-surface p-4"
              >
                <div className="min-w-0">
                  <p className="break-words font-semibold">
                    {exercise.name}
                  </p>

                  <p className="mt-2 text-sm text-text-secondary">
                    {configuration.sets.length} serie
                    {" · "}
                    {configuration.restSeconds}s recupero
                  </p>

                  <p className="mt-1 break-words text-xs text-text-secondary">
                    {configuration.sets
                      .map(
                        (set) =>
                          `${set.reps} rip. × ${set.weightKg === null
                            ? "—"
                            : `${set.weightKg} kg`
                          }`,
                      )
                      .join(" · ")}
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
      </section>

      {error && (
        <p
          role="alert"
          className="rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {error}
        </p>
      )}
    </div>
  );
}
