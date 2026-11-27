import { WeekdayChips } from "./WeekdayChips";
import { CalendarDays, ChevronDown, ClipboardList, Dumbbell, Target, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { planIconClass, workoutRowClass } from "./workout-plan-styles";
import { daysLabel, workoutPlanGoalLabels, type WorkoutPlanGoal } from "../../constants/workout-plan";
import { EmptyState } from "./EmptyState";

function WorkoutPlanInformation({ goal, duration, timing }: {
  goal?: WorkoutPlanGoal | null;
  duration: number | null;
  timing?: string;
}) {
  const durationLabel = duration == null ? "Illimitata" : duration === 1 ? "1 settimana" : `${duration} settimane`;
  const rowClass = "flex min-w-0 items-center gap-2";
  return (
    <dl className="grid grid-cols-2 gap-3">
      {goal && <div className={rowClass}>
        <Target size={20} aria-hidden="true" className="shrink-0 text-text-secondary" />
        <div><dt className="text-xs text-text-secondary">Obiettivo</dt><dd className="text-sm font-medium">{workoutPlanGoalLabels[goal]}</dd></div>
      </div>}
      <div className={rowClass}>
        <CalendarDays size={20} aria-hidden="true" className="shrink-0 text-text-secondary" />
        <div><dt className="text-xs text-text-secondary">Durata</dt><dd className="text-sm font-medium">{durationLabel}{timing && ` · ${timing}`}</dd></div>
      </div>
    </dl>
  );
}

function WeeklySchedule({ days }: { days: number[] }) {
  const planned = new Set(days);
  const countLabel = planned.size === 1 ? "1 giorno" : `${planned.size} giorni`;
  return (
    <section aria-label="Programmazione settimanale" className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-sm">
        <h3 className="font-medium">Settimana tipo</h3>
        <span className="text-text-secondary">{countLabel} / sett.</span>
      </div>
      <WeekdayChips days={days} />
    </section>
  );
}

function WorkoutListHeading({ count }: { count: number }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-lg font-semibold">Allenamenti</h2>
      <span className="text-sm text-text-secondary">{count === 1 ? "1 allenamento" : `${count} allenamenti`}</span>
    </div>
  );
}

function WorkoutRowText({ name, days, exerciseCount }: { name: string; days: number[]; exerciseCount: number }) {
  return (
    <>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-surface-elevated">
        <Dumbbell size={18} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="break-words text-base font-semibold">{name}</div>
        <div className="text-xs text-text-secondary">{daysLabel(days) || "Senza giorni"} · {exerciseCount === 1 ? "1 esercizio" : `${exerciseCount} esercizi`}</div>
      </div>
    </>
  );
}

export interface WorkoutOverviewItem {
  id: string;
  name: string;
  weekdays: number[];
  exercises: { id: string; name: string; isArchived?: boolean; reps: number[] }[];
}

const workoutCardClass = "group rounded-card border border-border-subtle bg-surface";
const workoutHeadingClass = `${workoutRowClass} py-3`;

function WorkoutOverviewCard({ workout, actions, onRemove, removing, removeDisabled }: {
  workout: WorkoutOverviewItem;
  actions?: ReactNode;
  onRemove?: () => void;
  removing: boolean;
  removeDisabled: boolean;
}) {
  return (
    <div className="relative">
      <details className={workoutCardClass}>
        <summary className={`${workoutHeadingClass} cursor-pointer list-none [&::-webkit-details-marker]:hidden ${onRemove ? "pr-14" : ""}`}>
          <WorkoutRowText name={workout.name} days={workout.weekdays} exerciseCount={workout.exercises.length} />
          <ChevronDown size={18} className="shrink-0 text-text-secondary group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="border-t border-border-subtle px-3 py-2">
          {workout.exercises.length === 0 && <EmptyState layout="inline" icon={<Dumbbell aria-hidden="true" />}
            title="Nessun esercizio" description="Aggiungi esercizi per completare questo allenamento." />}
          <ol role="list" className="space-y-2 text-sm text-text-secondary">
            {workout.exercises.map(({ id, name, reps, isArchived }) => {
              const repetitions = reps.every((rep) => rep === reps[0]) ? reps[0] : reps.join("/");
              return (
                <li key={id} className="min-w-0 overflow-x-auto">
                  <div className="flex w-max min-w-full items-center justify-between gap-2 leading-5 whitespace-nowrap">
                    <span>{name}</span>
                    <span className="text-xs leading-5 tabular-nums">{reps.length} serie · {repetitions} rip.</span>
                  </div>
                  {isArchived && <p className="text-xs text-text-secondary">Non più nel catalogo</p>}
                </li>
              );
            })}
          </ol>
          {actions && <div className="mt-2 flex flex-wrap justify-between gap-2">{actions}</div>}
        </div>
      </details>
      {onRemove && (
        <button type="button" aria-label={`Elimina ${workout.name}`} disabled={removeDisabled} onClick={onRemove}
          className={`${planIconClass} absolute top-3 right-2 text-text-secondary hover:text-danger`}>
          <Trash2 size={18} aria-hidden="true" className={removing ? "animate-pulse" : undefined} />
        </button>
      )}
    </div>
  );
}

export function WorkoutPlanOverview({ name, goal, duration, timing, active, workouts, editAction, addAction, workoutActions, removeWorkout, removingWorkoutId }: {
  name: string;
  goal?: WorkoutPlanGoal | null;
  duration: number | null;
  timing?: string;
  active?: boolean;
  workouts: WorkoutOverviewItem[];
  editAction?: ReactNode;
  addAction?: ReactNode;
  workoutActions?: (workout: WorkoutOverviewItem) => ReactNode;
  removeWorkout?: (workout: WorkoutOverviewItem) => void;
  removingWorkoutId?: string;
}) {
  return (
    <div className="space-y-4">
      <section className="space-y-2 rounded-card border border-border-subtle bg-surface p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 className="min-w-0 break-words text-lg leading-tight font-semibold">{name}</h2>
            {active && <span role="status" className="rounded-full bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">Attiva</span>}
          </div>
          {editAction}
        </div>
        <WorkoutPlanInformation goal={goal} duration={duration} timing={timing} />
        <div className="border-t border-border-subtle pt-2">
          <WeeklySchedule days={workouts.flatMap((workout) => workout.weekdays)} />
        </div>
      </section>
      <section aria-label="Allenamenti configurati" className="space-y-3">
        <WorkoutListHeading count={workouts.length} />
        {workouts.length === 0 && <EmptyState layout="inline" icon={<ClipboardList aria-hidden="true" />}
          title="Nessun allenamento" description="Aggiungi il primo allenamento alla scheda." />}
        {workouts.map((workout) => (
          <WorkoutOverviewCard key={workout.id} workout={workout} actions={workoutActions?.(workout)}
            onRemove={removeWorkout ? () => removeWorkout(workout) : undefined}
            removing={removingWorkoutId === workout.id} removeDisabled={Boolean(removingWorkoutId)} />
        ))}
        {addAction}
      </section>
    </div>
  );
}
