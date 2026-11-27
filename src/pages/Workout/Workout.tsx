
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Pencil, Plus } from "lucide-react";

import { exerciseApi } from "../../apis/exercise";
import { exerciseConfigurationApi } from "../../apis/exercise-configuration";
import { workoutApi } from "../../apis/workout";
import { Button } from "../../components/shared/Button";
import { WorkoutDetailContent } from "../../components/shared/WorkoutDetailContent";
import type {
  Exercise,
  ExerciseConfiguration,
  Workout as WorkoutEntity,
} from "../../db";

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
          exerciseApi.getById(configuration.exerciseId),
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

  const workoutBaseUrl =
    `/workout-plans/${workout.planId}/workouts/${workout.id}`;

  return (
    <>
      <WorkoutDetailContent name={workout.name} weekdays={workout.weekdays}
        exercises={exercises.map(({ configuration, exercise }) => ({
          id: configuration.id,
          name: exercise.name,
          isArchived: exercise.isArchived,
          sets: configuration.sets,
          restSeconds: configuration.restSeconds,
          notes: configuration.notes ?? "",
        }))}
        workoutAction={<Button variant="header-action" to={`${workoutBaseUrl}/edit`} aria-label="Modifica allenamento">
          <Pencil aria-hidden="true" />Modifica
        </Button>}
        exerciseAction={<Button variant="header-action" to={`${workoutBaseUrl}/exercises/new`}>
          <Plus aria-hidden="true" />Aggiungi
        </Button>}
        emptyDescription="Aggiungi gli esercizi dal catalogo per configurare serie, ripetizioni, carichi e recuperi."
        exerciseHref={(exercise) => `${workoutBaseUrl}/exercises/${exercise.id}/edit`}
        onMoveExercise={(configurationId, direction) => void moveExercise(configurationId, direction)}
        reordering={isReordering} />
      {error && (
        <p
          role="alert"
          className="rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {error}
        </p>
      )}
    </>
  );
}
