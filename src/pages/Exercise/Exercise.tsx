
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Copy, Dumbbell, Layers, Pencil, Target } from "lucide-react";

import { exerciseApi } from "../../apis/exercise";
import type { Exercise as ExerciseModel } from "../../db";

import { ExerciseTypeIcon } from "../../components/shared/ExerciseTypeIcon";
import { planPrimaryClass } from "../../components/shared/workout-plan-styles";
import { ExerciseTechnique } from "../../components/shared/ExerciseTechnique";
import { hasExerciseTechnique } from "../../utils/exercise-technique";
import { ExerciseMedia } from "../../components/shared/ExerciseMedia";

import {
  EQUIPMENT_LABELS,
  MUSCLE_GROUP_LABELS,
} from "../../constants";

export function Exercise() {
  const { id } = useParams<{ id: string }>();

  const navigate = useNavigate();
  const [duplicating, setDuplicating] = useState(false);
  const [duplicateError, setDuplicateError] = useState(false);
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

  const typeLabel = { strength: "Esercizio di forza", mobility: "Esercizio di mobilità", stretching: "Esercizio di stretching" };
  const muscleName = (muscle: string) => MUSCLE_GROUP_LABELS[muscle] ?? muscle;
  const metadata = [
    { label: "Gruppo muscolare", value: muscleName(exercise.muscleGroup), icon: Target },
    { label: "Gruppi secondari", value: exercise.secondaryMuscles?.map(muscleName).join(", "), icon: Layers },
    { label: "Attrezzatura", value: EQUIPMENT_LABELS[exercise.equipment] ?? exercise.equipment, icon: Dumbbell },
  ].filter(({ value }) => Boolean(value));

  return (
    <div className="mx-auto flex min-h-full w-full min-w-0 shrink-0 flex-col gap-4 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] text-text-primary">
      <section className="flex items-center gap-3">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-card bg-primary/10 text-primary">
          <ExerciseTypeIcon type={exercise.type} size={26} />
        </span>
        <div className="min-w-0">
          <h2 className="break-words text-xl leading-tight font-semibold">{exercise.name}</h2>
          <p className="mt-1 text-sm text-text-secondary">{typeLabel[exercise.type]}</p>
          {exercise.isArchived && <p className="mt-1 text-xs text-text-secondary">Non più nel catalogo</p>}
        </div>
      </section>

      {metadata.length > 0 && (
        <dl className="divide-y divide-border-subtle rounded-card border border-border-subtle bg-surface px-3">
          {metadata.map(({ label, value, icon: Icon }) => (
            <div key={label} className="grid grid-cols-2 items-center gap-2 py-3 text-sm">
              <dt className="flex items-center gap-2 text-text-secondary"><Icon size={16} className="shrink-0" aria-hidden="true" />{label}</dt>
              <dd className="min-w-0 break-words text-right font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {hasExerciseTechnique(exercise) && <ExerciseTechnique exercise={exercise} />}

      {exercise.aliases?.some((alias) => alias.trim()) && (
        <section className="space-y-1">
          <h3 className="text-sm font-semibold">Nomi alternativi</h3>
          <p className="break-words text-sm text-text-secondary">{exercise.aliases.filter((alias) => alias.trim()).join(", ")}</p>
        </section>
      )}

      {(exercise.videoUrl?.trim() || exercise.imageId) && <ExerciseMedia exercise={exercise} />}

      {duplicateError && <p role="alert" className="text-sm text-danger">Impossibile duplicare l’esercizio.</p>}
      {exercise.source === "builtin" ? (
        <button type="button" disabled={duplicating} className={`${planPrimaryClass} mt-auto shrink-0 gap-2`} onClick={async () => {
          setDuplicating(true);
          setDuplicateError(false);
          try {
            const copy = await exerciseApi.duplicateBuiltin(exercise.id);
            navigate(`/exercises/${copy.id}/edit`, { state: { returnTo: `/exercise/${copy.id}` } });
          } catch {
            setDuplicateError(true);
          } finally {
            setDuplicating(false);
          }
        }}>
          <Copy size={17} aria-hidden="true" /> Duplica come esercizio personalizzato
        </button>
      ) : (
        <Link to={`/exercises/${exercise.id}/edit`} className={`${planPrimaryClass} mt-auto shrink-0 gap-2`}>
          <Pencil size={17} aria-hidden="true" /> Modifica esercizio
        </Link>
      )}
    </div>
  );
}
