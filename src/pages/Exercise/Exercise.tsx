
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Pencil } from "lucide-react";

import { exerciseApi } from "../../apis/exercise";
import type { Exercise as ExerciseModel } from "../../db";

import { ExerciseMedia } from "../../components/shared/ExerciseMedia";

import {
  EQUIPMENT_LABELS,
  EXERCISE_TYPE_LABELS,
  MUSCLE_GROUP_LABELS,
} from "../../constants";

export function Exercise() {
  const { id } = useParams<{ id: string }>();

  const [exercise, setExercise] = useState<ExerciseModel | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadExercise() {
      if (!id) {
        setExercise(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(false);
      setExercise(null);

      try {
        const result = await exerciseApi.getById(id);

        if (active) {
          setExercise(result ?? null);
        }
      } catch {
        if (active) {
          setError(true);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadExercise();

    return () => {
      active = false;
    };
  }, [id]);

  if (isLoading) {
    return (
      <div
        className="px-4 py-12 text-center text-sm text-text-secondary"
        role="status"
      >
        Caricamento esercizio...
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-4 py-12 text-center">
        <p role="alert" className="text-sm text-danger">
          Impossibile caricare l'esercizio.
        </p>
      </div>
    );
  }

  if (!exercise) {
    return (
      <div className="px-4 py-12 text-center">
        <p className="mb-4 text-sm text-text-secondary">
          Esercizio non trovato.
        </p>

        <Link
          to="/exercises"
          className="text-sm font-semibold text-primary"
        >
          Torna al catalogo
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full min-w-0 flex-col gap-6 px-4 pb-36 pt-4 text-text-primary">
      {/* Exercise title and metadata */}
      <section className="space-y-3">
        <h1 className="text-2xl font-bold leading-tight">
          {exercise.name}
        </h1>

        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-primary/15 px-3 py-1.5 text-xs font-medium text-primary">
            {EXERCISE_TYPE_LABELS[exercise.type]}
          </span>

          <span className="rounded-full bg-surface px-3 py-1.5 text-xs font-medium text-text-primary">
            {MUSCLE_GROUP_LABELS[exercise.muscleGroup] ??
              exercise.muscleGroup}
          </span>

          {exercise.equipment && (
            <span className="rounded-full bg-surface px-3 py-1.5 text-xs font-medium text-text-primary">
              {EQUIPMENT_LABELS[exercise.equipment] ??
                exercise.equipment}
            </span>
          )}
        </div>
      </section>

      {/* Exercise media */}
      <ExerciseMedia exercise={exercise} />

      {/* Optional description */}
      {exercise.description?.trim() && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold">
            Descrizione tecnica
          </h2>

          <p className="whitespace-pre-line text-sm leading-relaxed text-text-secondary">
            {exercise.description}
          </p>
        </section>
      )}

      {/* Edit action */}
      <Link
        to={`/exercises/${exercise.id}/edit`}
        className="flex w-full items-center justify-center gap-2 rounded-control bg-primary px-4 py-3.5 text-sm font-semibold text-app-bg transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <Pencil size={17} aria-hidden="true" />
        Modifica esercizio
      </Link>
    </div>
  );
}
