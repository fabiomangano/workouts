import { ArrowDown, ArrowUp, CalendarDays, Dumbbell } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "./EmptyState";
import { WeekdayChips } from "./WeekdayChips";
import { formatExerciseDuration, formatPlannedSets, formatSetTarget } from "../../utils/format-exercise-sets";
import { areSetsUniform } from "../../domain/exercise-series";
import type { ExerciseConfigurationProfile } from "../../domain/exercises";

export interface WorkoutDetailExercise {
  id: string;
  name: string;
  isArchived?: boolean;
  profile: ExerciseConfigurationProfile;
  notes: string;
}

export function WorkoutDetailContent({ name, weekdays, exercises, workoutAction, exerciseAction,
  emptyDescription, exerciseHref, onMoveExercise, reordering = false }: {
  name: string;
  weekdays: number[];
  exercises: WorkoutDetailExercise[];
  workoutAction?: ReactNode;
  exerciseAction?: ReactNode;
  emptyDescription: string;
  exerciseHref?: (exercise: WorkoutDetailExercise) => string;
  onMoveExercise?: (exerciseId: string, direction: -1 | 1) => void;
  reordering?: boolean;
}) {
  return (
    <div className="mx-auto w-full min-w-0 space-y-4 px-4 pb-4 text-text-primary">
      <section className="space-y-3 rounded-card border border-border-subtle bg-surface p-3">
        <div className="flex items-center justify-between gap-3">
          <h1 className="min-w-0 break-words text-lg font-semibold">{name}</h1>
          {workoutAction}
        </div>
        <div className="flex items-center gap-2">
          <CalendarDays size={16} aria-hidden="true" className="shrink-0 text-text-secondary" />
          <h2 className="text-sm font-medium">Giorni programmati</h2>
        </div>
        {weekdays.length > 0
          ? <WeekdayChips days={weekdays} />
          : <p className="text-sm text-text-secondary">Nessun giorno programmato</p>}
      </section>

      <section className="space-y-2" aria-label="Esercizi dell'allenamento">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <h2 className="text-lg font-semibold">Esercizi</h2>
            <span className="text-sm text-text-secondary">{exercises.length}</span>
          </div>
          {exerciseAction}
        </div>

        {exercises.length === 0 ? (
          <EmptyState layout="inline" icon={<Dumbbell aria-hidden="true" />} title="Nessun esercizio"
            description={emptyDescription} />
        ) : (
          <ol className="space-y-2">
            {exercises.map((exercise, index) => {
              const href = exerciseHref?.(exercise);
              const { sets, scope, restSeconds } = exercise.profile;
              const summary = (
                <>
                  <h3 className="break-words text-sm font-semibold">{exercise.name}</h3>
                  {exercise.isArchived && <p className="text-xs text-text-secondary">Non più nel catalogo</p>}
                  <p className="mt-1 text-xs tabular-nums text-text-secondary">
                    {formatPlannedSets(sets, scope)} · recupero {formatExerciseDuration(restSeconds)}
                  </p>
                  {!areSetsUniform(sets) && <p className="mt-1 text-xs tabular-nums text-text-secondary">
                    {sets.map(({ target }, setIndex) => `${setIndex + 1}: ${formatSetTarget(target)}`).join(" / ")}
                  </p>}
                  {exercise.notes.trim() && <p className="mt-2 whitespace-pre-wrap text-xs text-text-secondary">Note: {exercise.notes}</p>}
                </>
              );

              return (
                <li key={exercise.id} className="flex min-w-0 items-center gap-2 rounded-card border border-border-subtle bg-surface p-3">
                  {onMoveExercise && (
                    <div className="flex shrink-0 flex-col gap-1">
                      <button type="button" onClick={() => onMoveExercise(exercise.id, -1)} disabled={index === 0 || reordering}
                        aria-label={`Sposta ${exercise.name} in alto`}
                        className="flex h-10 w-10 items-center justify-center rounded-control border border-border-subtle disabled:opacity-30">
                        <ArrowUp size={18} aria-hidden="true" />
                      </button>
                      <button type="button" onClick={() => onMoveExercise(exercise.id, 1)} disabled={index === exercises.length - 1 || reordering}
                        aria-label={`Sposta ${exercise.name} in basso`}
                        className="flex h-10 w-10 items-center justify-center rounded-control border border-border-subtle disabled:opacity-30">
                        <ArrowDown size={18} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                  {href ? (
                    <Link to={href} className="min-w-0 flex-1 rounded-control focus-visible:outline-2 focus-visible:outline-primary">
                      {summary}
                    </Link>
                  ) : <div className="min-w-0 flex-1">{summary}</div>}
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
