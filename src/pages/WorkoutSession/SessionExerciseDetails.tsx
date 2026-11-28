import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { BookOpen, ChevronDown, SquarePen } from "lucide-react";
import type { SessionExerciseRecord } from "../../db";
import { exerciseApi } from "../../apis/exercise";
import { EQUIPMENT_LABELS, EXERCISE_TYPE_LABELS, MUSCLE_GROUP_LABELS } from "../../constants/exercise";
import { Button } from "../../components/shared/Button";
import { ExerciseTechnique } from "../../components/shared/ExerciseTechnique";
import { hasExerciseTechnique } from "../../utils/exercise-technique";
import { ExerciseMedia } from "../../components/shared/ExerciseMedia";

export function SessionExerciseDetails({ exercise }: { exercise: SessionExerciseRecord }) {
  const catalog = useLiveQuery(() => exerciseApi.getById(exercise.exerciseId), [exercise.exerciseId]);
  const equipment = exercise.equipment ?? catalog?.equipment;
  const type = exercise.exerciseType ?? catalog?.type;
  const metadata = [
    catalog && (MUSCLE_GROUP_LABELS[catalog.muscleGroup] ?? catalog.muscleGroup),
    type && EXERCISE_TYPE_LABELS[type],
    equipment && (EQUIPMENT_LABELS[equipment] ?? equipment),
  ].filter(Boolean).join(" · ");


  return (
    <>
      <div>
        <h2 className="break-words text-xl font-bold tracking-tight">{exercise.exerciseName}</h2>
        {metadata && <p className="mt-1 text-sm text-text-secondary">{metadata}</p>}
      </div>
      {catalog && <ExerciseMedia exercise={catalog} compact />}
      {catalog && hasExerciseTechnique(catalog) && (
        <details className="group rounded-control border border-border-subtle bg-surface">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
            <BookOpen size={16} aria-hidden="true" /> Descrizione e tecnica
            <ChevronDown size={16} aria-hidden="true" className="ml-auto group-open:rotate-180" />
          </summary>
          <div className="px-3 pb-3"><ExerciseTechnique exercise={catalog} /></div>
        </details>
      )}
      {exercise.notes?.trim() && (
        <div className="rounded-control border border-border-subtle bg-surface px-3 py-2 text-sm">
          <p className="font-medium">Nota della scheda</p>
          <p className="whitespace-pre-wrap break-words text-text-secondary">{exercise.notes}</p>
        </div>
      )}
    </>
  );
}

export function SessionNotes({ notes, disabled, onSave }: {
  notes?: string;
  disabled: boolean;
  onSave: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <Button variant="ghost" className="gap-2 font-normal! text-text-secondary!" aria-expanded={open} disabled={disabled} onClick={() => setOpen(!open)}>
        <SquarePen size={16} aria-hidden="true" /> {notes ? "Modifica nota" : "Aggiungi nota"}
      </Button>
      {open && (
        <textarea aria-label="Nota della sessione" rows={2} defaultValue={notes} disabled={disabled}
          placeholder="Nota della sessione" onBlur={(event) => {
            const value = event.currentTarget.value.trim();
            if (value !== (notes ?? "")) onSave(value);
          }} className="block w-full rounded-control border border-border-subtle bg-surface p-3 text-base focus-visible:outline-2 focus-visible:outline-primary" />
      )}
      {!open && notes && <p className="whitespace-pre-wrap break-words text-sm text-text-secondary">{notes}</p>}
    </div>
  );
}
