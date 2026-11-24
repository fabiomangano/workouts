import { ChevronDown, Pencil, Plus, Trash2 } from "lucide-react";
import { workoutName, type DraftWorkout } from "./draft";
import type { WorkoutPlanGoal } from "../../constants/workout-plan";
import { WeeklySchedule, WorkoutListHeading, WorkoutPlanInformation, WorkoutRowText } from "../../components/shared/WorkoutPlanOverview";
import { planAddClass, planIconClass, planSecondaryClass, workoutRowClass } from "../../components/shared/workout-plan-styles";

export function PlanSummaryStep({ name, duration, goal, workouts, onPlan, onAdd, onEdit, onRemove }: {
  name: string;
  duration: number | null;
  goal: WorkoutPlanGoal | null;
  workouts: DraftWorkout[];
  onPlan: () => void;
  onAdd: () => void;
  onEdit: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="min-w-0 break-words text-xl font-semibold">{name}</h2>
          <button type="button" onClick={onPlan} className={`${planIconClass} text-primary`} aria-label="Modifica scheda"><Pencil size={18} aria-hidden="true" /></button>
        </div>
        <WorkoutPlanInformation goal={goal} duration={duration} />
      </section>
      <WeeklySchedule days={workouts.flatMap((workout) => workout.weekdays)} />
      <section aria-label="Allenamenti configurati" className="space-y-3 border-t border-border-subtle pt-4">
        <WorkoutListHeading count={workouts.length} />
        {workouts.map((workout) => (
          <details key={workout.id} className="group rounded-control border border-border-subtle bg-surface">
            <summary className={`${workoutRowClass} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
              <WorkoutRowText name={workoutName(workout)} days={workout.weekdays} exerciseCount={workout.exercises.length} />
              <ChevronDown size={18} className="shrink-0 group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="border-t border-border-subtle px-3 py-2">
              <ol className="list-inside list-decimal space-y-1 text-sm text-text-secondary">
                {workout.exercises.map(({ exercise }) => <li key={exercise.id}>{exercise.name}</li>)}
              </ol>
              <div className="mt-2 flex flex-wrap justify-between gap-2">
                <button type="button" className={planSecondaryClass} onClick={() => onEdit(workout.id)} aria-label={`Modifica ${workoutName(workout)}`}><Pencil size={16} aria-hidden="true" />Modifica</button>
                <button type="button" className={`${planSecondaryClass} text-danger`} onClick={() => onRemove(workout.id)} aria-label={`Elimina ${workoutName(workout)}`}><Trash2 size={16} aria-hidden="true" />Elimina</button>
              </div>
            </div>
          </details>
        ))}
        <button type="button" className={planAddClass} onClick={onAdd}><Plus size={18} aria-hidden="true" />Aggiungi allenamento</button>
      </section>
    </div>
  );
}
