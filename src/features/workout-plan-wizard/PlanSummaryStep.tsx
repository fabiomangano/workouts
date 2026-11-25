import { ChevronDown, Pencil, Plus, Trash2 } from "lucide-react";
import { workoutName, type DraftWorkout } from "./draft";
import type { WorkoutPlanGoal } from "../../constants/workout-plan";
import { WeeklySchedule, WorkoutListHeading, WorkoutPlanInformation, WorkoutRowText } from "../../components/shared/WorkoutPlanOverview";
import { planSecondaryClass, workoutRowClass } from "../../components/shared/workout-plan-styles";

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
    <div className="space-y-4">
      <section className="space-y-2 rounded-card border border-border-subtle bg-surface p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 className="min-w-0 break-words text-lg leading-tight font-semibold">{name}</h2>
            {active && <span role="status" className="rounded-full bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">Attiva</span>}
          </div>
          {!readOnly && <button type="button" onClick={onPlan} className={`${planSecondaryClass} shrink-0 px-0`} aria-label="Modifica scheda"><Pencil size={16} aria-hidden="true" />Modifica</button>}
        </div>
        <WorkoutPlanInformation goal={goal} duration={duration} compact />
        <div className="border-t border-border-subtle pt-2">
          <WeeklySchedule days={workouts.flatMap((workout) => workout.weekdays)} compact />
        </div>
      </section>
      <section aria-label="Allenamenti configurati" className="space-y-3">
        <WorkoutListHeading count={workouts.length} />
        {workouts.map((workout) => (
          <details key={workout.id} className="group rounded-card border border-border-subtle bg-surface">
            <summary className={`${workoutRowClass} cursor-pointer list-none py-3 [&::-webkit-details-marker]:hidden`}>
              <WorkoutRowText name={workoutName(workout)} days={workout.weekdays} exerciseCount={workout.exercises.length} iconTile />
              <ChevronDown size={18} className="shrink-0 group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="border-t border-border-subtle px-3 py-2">
              <ol role="list" className="space-y-2 text-sm text-text-secondary">
                {workout.exercises.map(({ exercise, sets }) => {
                  const uniform = sets.every((set) => set.reps === sets[0]?.reps);
                  const reps = uniform ? sets[0]?.reps : sets.map((set) => set.reps).join("/");
                  return (
                    <li key={exercise.id} className="min-w-0">
                      <div className="overflow-x-auto">
                        <div className="flex w-max min-w-full items-center justify-between gap-2 leading-5 whitespace-nowrap">
                          <span>{exercise.name}</span>
                          <span className="text-xs leading-5 tabular-nums">
                            {sets.length === 1 ? "1 serie" : `${sets.length} serie`} · {reps} rip.
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
              {!readOnly && <div className="mt-2 flex flex-wrap justify-between gap-2">
                <button type="button" className={planSecondaryClass} onClick={() => onEdit(workout.id)} aria-label={`Modifica ${workoutName(workout)}`}><Pencil size={16} aria-hidden="true" />Modifica</button>
                <button type="button" className={`${planSecondaryClass} text-danger`} onClick={() => onRemove(workout.id)} aria-label={`Elimina ${workoutName(workout)}`}><Trash2 size={16} aria-hidden="true" />Elimina</button>
              </div>}
            </div>
          </details>
        ))}
        {!readOnly && <button type="button" className={`${planSecondaryClass} min-h-13 w-full border border-border-subtle`} onClick={onAdd}><Plus size={18} aria-hidden="true" />Aggiungi allenamento</button>}
      </section>
    </div>
  );
}
