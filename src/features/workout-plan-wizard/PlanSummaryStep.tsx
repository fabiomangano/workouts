import { Pencil, Plus } from "lucide-react";
import { workoutName, type DraftWorkout } from "./draft";
import type { WorkoutPlanGoal } from "../../constants/workout-plan";
import { Button } from "../../components/shared/Button";
import { WorkoutPlanOverview } from "../../components/shared/WorkoutPlanOverview";
import { planAddClass } from "../../components/shared/workout-plan-styles";

export function PlanSummaryStep({ name, duration, goal, workouts, readOnly, active, onPlan, onAdd, onOpenWorkout, onRemove }: {
  name: string;
  duration: number | null;
  goal: WorkoutPlanGoal | null;
  workouts: DraftWorkout[];
  readOnly?: boolean;
  active?: boolean;
  onPlan: () => void;
  onAdd: () => void;
  onOpenWorkout: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <WorkoutPlanOverview
      name={name} goal={goal} duration={duration} active={active}
      workouts={workouts.map((workout) => ({
        id: workout.id,
        name: workoutName(workout),
        weekdays: workout.weekdays,
        exercises: workout.exercises.map(({ exercise }) => ({ id: exercise.id, name: exercise.name })),
      }))}
      editAction={readOnly ? undefined : (
        <Button variant="header-action" onClick={onPlan} aria-label="Modifica scheda">
          <Pencil aria-hidden="true" />Modifica
        </Button>
      )}
      onWorkoutClick={({ id }) => onOpenWorkout(id)}
      removeWorkout={readOnly ? undefined : ({ id }) => onRemove(id)}
      addAction={readOnly ? undefined : (
        <button type="button" className={planAddClass} onClick={onAdd}><Plus size={18} aria-hidden="true" />Aggiungi allenamento</button>
      )}
    />
  );
}
