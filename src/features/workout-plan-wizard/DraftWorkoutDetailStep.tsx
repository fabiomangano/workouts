import { Pencil } from "lucide-react";
import { Button } from "../../components/shared/Button";
import { WorkoutDetailContent } from "../../components/shared/WorkoutDetailContent";
import type { DraftWorkout } from "./draft";

export function DraftWorkoutDetailStep({ workout, readOnly = false, onEditWorkout, onEditExercises }: {
  workout: DraftWorkout;
  readOnly?: boolean;
  onEditWorkout?: () => void;
  onEditExercises?: () => void;
}) {
  return <WorkoutDetailContent name={workout.name.trim() || workout.suggestedName} weekdays={workout.weekdays}
    exercises={workout.exercises.map(({ exercise, sets, restSeconds, notes }) => ({
      id: exercise.id, name: exercise.name, isArchived: exercise.isArchived, sets, restSeconds, notes,
    }))}
    workoutAction={!readOnly && onEditWorkout && <Button variant="header-action" onClick={onEditWorkout} aria-label="Modifica nome e giorni dell'allenamento">
      <Pencil aria-hidden="true" />Modifica
    </Button>}
    exerciseAction={!readOnly && onEditExercises && <Button variant="header-action" onClick={onEditExercises} aria-label="Modifica gli esercizi e le loro configurazioni">
      <Pencil aria-hidden="true" />Modifica
    </Button>}
    emptyDescription="Aggiungi esercizi all'allenamento per configurarne le serie." />;
}
