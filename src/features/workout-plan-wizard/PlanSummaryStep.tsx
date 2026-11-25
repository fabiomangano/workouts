import { Pencil, Plus, Trash2 } from "lucide-react";
import { workoutName, type DraftWorkout } from "./draft";
import type { WorkoutPlanGoal } from "../../constants/workout-plan";
import { WorkoutPlanOverview } from "../../components/shared/WorkoutPlanOverview";
import { planAddClass, planSecondaryClass } from "../../components/shared/workout-plan-styles";

export function PlanSummaryStep({ name, duration, goal, workouts, readOnly, active, onPlan, onAdd, onEdit, onRemove }: {
  name: string;
  duration: number | null;
  goal: WorkoutPlanGoal | null;
  workouts: DraftWorkout[];
  readOnly?: boolean;
  active?: boolean;
  onPlan: () => void;
  onAdd: () => void;
  onEdit: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <WorkoutPlanOverview
      name={name} goal={goal} duration={duration} active={active}
      workouts={workouts.map((workout) => ({
        id: workout.id,
        name: workoutName(workout),
        weekdays: workout.weekdays,
        exerciseCount: workout.exercises.length,
        exercises: workout.exercises.map(({ exercise, sets }) => ({
          id: exercise.id, name: exercise.name, reps: sets.map((set) => set.reps),
        })),
      }))}
      editAction={readOnly ? undefined : (
        <button type="button" onClick={onPlan} className={`${planSecondaryClass} shrink-0 px-0`} aria-label="Modifica scheda">
          <Pencil size={16} aria-hidden="true" />Modifica
        </button>
      )}
      workoutActions={readOnly ? undefined : ({ id, name }) => (
        <>
          <button type="button" className={planSecondaryClass} onClick={() => onEdit(id)} aria-label={`Modifica ${name}`}><Pencil size={16} aria-hidden="true" />Modifica</button>
          <button type="button" className={`${planSecondaryClass} text-danger`} onClick={() => onRemove(id)} aria-label={`Elimina ${name}`}><Trash2 size={16} aria-hidden="true" />Elimina</button>
        </>
      )}
      addAction={readOnly ? undefined : (
        <button type="button" className={planAddClass} onClick={onAdd}><Plus size={18} aria-hidden="true" />Aggiungi allenamento</button>
      )}
    />
  );
}
