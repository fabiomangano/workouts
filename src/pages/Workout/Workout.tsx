
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  ChevronRight,
  Dumbbell,
  Pencil,
  Plus,
} from "lucide-react";

import { exerciseConfigurationApi } from "../../apis/exercise-configuration";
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
  const [isReordering, setIsReordering] = useState(false);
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

      const configurations =
        await exerciseConfigurationApi.getByWorkoutId(workoutId);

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

  async function moveExercise(
    configurationId: string,
    direction: -1 | 1,
  ) {
    if (!workoutId || isReordering) return;

    const currentIndex = exercises.findIndex(
      ({ configuration }) =>
        configuration.id === configurationId,
    );

    const targetIndex = currentIndex + direction;

    if (
      currentIndex === -1 ||
      targetIndex < 0 ||
      targetIndex >= exercises.length
    ) {
      return;
    }

    const reordered = [...exercises];

    [reordered[currentIndex], reordered[targetIndex]] = [
      reordered[targetIndex],
      reordered[currentIndex],
    ];

    setIsReordering(true);
    setError(null);

    try {
      await exerciseConfigurationApi.reorder(
        workoutId,
        reordered.map(
          ({ configuration }) => configuration.id,
        ),
      );

      setExercises(reordered);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Impossibile riordinare gli esercizi.",
      );
    } finally {
      setIsReordering(false);
    }
  }

  if (isLoading) {
    return (
      <p
        role="status"
        className="px-4 py-6 text-text-secondary"
      >
        Caricamento allenamento...
      </p>
    );
  }

  if (!workout) {
    return (
      <p
        role="alert"
        className="px-4 py-6 text-danger"
      >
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
    <div className="mx-auto w-full min-w-0 space-y-6 px-4 pb-4 text-text-primary">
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
            {exercises.map(
              ({ configuration, exercise }, index) => (
                <div
                  key={configuration.id}
                  className="flex min-w-0 items-center gap-2 rounded-card border border-border-subtle bg-surface p-3"
                >
                  <div className="flex shrink-0 flex-col gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        moveExercise(configuration.id, -1)
                      }
                      disabled={index === 0 || isReordering}
                      aria-label={`Sposta ${exercise.name} in alto`}
                      className="flex h-10 w-10 items-center justify-center rounded-control border border-border-subtle disabled:opacity-30"
                    >
                      <ArrowUp size={18} aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        moveExercise(configuration.id, 1)
                      }
                      disabled={
                        index === exercises.length - 1 ||
                        isReordering
                      }
                      aria-label={`Sposta ${exercise.name} in basso`}
                      className="flex h-10 w-10 items-center justify-center rounded-control border border-border-subtle disabled:opacity-30"
                    >
                      <ArrowDown size={18} aria-hidden="true" />
                    </button>
                  </div>

                  <Link
                    to={`${workoutBaseUrl}/exercises/${configuration.id}/edit`}
                    className="flex min-w-0 flex-1 items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="break-words font-semibold">
                        {exercise.name}
                        {exercise.isArchived && <span className="block text-xs text-text-secondary">Non più nel catalogo</span>}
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
                </div>
              ),
            )}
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
