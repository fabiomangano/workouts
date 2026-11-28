import { ChartNoAxesColumn, Dumbbell, List } from "lucide-react";
import { useEffect, useState } from "react";
import type { WorkoutSession } from "../../db";
import { WorkoutIndicator } from "../../components/shared/WorkoutIndicator";
import { formatSessionDuration, formatWorkoutDuration } from "../../utils/format-exercise-sets";
import { HomeActionLink } from "./HomeActionLink";

interface ActiveWorkoutProps {
  workoutName: string;
  exerciseCount: number;
  status: "scheduled" | "in_progress";
  onAction: () => void;
  startedAt?: string;
  completedExerciseCount?: number;
  detailsTo?: string;
}

const statusClass = "text-xs leading-tight font-medium tracking-[0.14em] uppercase";
const titleClass = "max-w-full wrap-anywhere text-2xl leading-[1.1] font-bold tracking-tight text-text-primary";

const EXECUTION_DATE_FORMATTER = new Intl.DateTimeFormat("it-IT", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

export function ActiveWorkout({
  workoutName,
  exerciseCount,
  status,
  onAction,
  startedAt,
  completedExerciseCount = 0,
  detailsTo,
}: ActiveWorkoutProps) {
  const inProgress = status === "in_progress";
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!startedAt) return;

    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, [startedAt]);
  const elapsedMs = startedAt ? now - Date.parse(startedAt) : null;
  const completed = Math.max(0, Math.min(completedExerciseCount, exerciseCount));
  const progress = exerciseCount > 0 ? completed / exerciseCount : 0;
  const exerciseLabel = `${exerciseCount} ${exerciseCount === 1 ? "esercizio" : "esercizi"}`;

  return (
    <div className="flex min-w-0 flex-col items-center gap-(--home-action-gap)">
      <div className="flex w-full min-w-0 flex-col items-center gap-(--home-info-gap)">
        <p className={`${statusClass} text-text-secondary`}>
          {inProgress ? "Sessione in corso" : "Allenamento di oggi"}
        </p>
        <div className="flex w-full min-w-0 flex-col items-center gap-2">
          <h2 className={titleClass}>
            {workoutName}
          </h2>
          <p className="flex flex-wrap items-center justify-center gap-x-1.5 text-sm leading-5 text-text-secondary">
            {inProgress ? formatSessionDuration(elapsedMs, " di allenamento") : (
              <span className="inline-flex items-center gap-1.5">
                <Dumbbell className="size-3.25 shrink-0 text-primary" aria-hidden="true" />
                {exerciseLabel}
              </span>
            )}
          </p>
        </div>
      </div>

      <div className={`flex w-full flex-col items-center ${inProgress ? "gap-2.5" : "gap-(--home-secondary-gap)"}`}>
        <button type="button" onClick={onAction}
          className={`group flex flex-col items-center rounded-card text-sm leading-5 font-medium text-text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary ${inProgress ? "gap-2.5" : "gap-2"}`}>
          <WorkoutIndicator progress={inProgress ? progress : undefined} />
          <span>{inProgress ? "Riprendi sessione" : "Inizia allenamento"}</span>
        </button>
        {inProgress && (
          <p role="progressbar" aria-label="Esercizi completati" aria-valuemin={0} aria-valuemax={exerciseCount || 1}
            aria-valuenow={completed} aria-valuetext={`${completed} di ${exerciseCount}`}
            className="text-xs leading-tight text-text-secondary">
            <span className="font-medium text-primary tabular-nums">{completed} di {exerciseCount}</span> esercizi completati
          </p>
        )}
        {!inProgress && detailsTo && (
          <HomeActionLink to={detailsTo} icon={List}>Vedi allenamento</HomeActionLink>
        )}
      </div>
    </div>
  );
}

export function CompletedWorkout({ session, exerciseCount, anticipated }: {
  session: Pick<WorkoutSession, "id" | "workoutName" | "startedAt" | "endedAt"> & {
    completedExerciseCount: number;
    animateCompletion: boolean;
  };
  exerciseCount: number;
  anticipated: boolean;
}) {
  const { id, workoutName, startedAt, endedAt, completedExerciseCount, animateCompletion } = session;
  const progress = exerciseCount > 0 ? completedExerciseCount / exerciseCount : 0;
  const full = progress === 1;
  const status = full ? anticipated ? "Allenamento già anticipato" : "Allenamento completato" : "Sessione conclusa";
  const duration = formatWorkoutDuration(startedAt, endedAt);

  return (
    <div className="flex min-w-0 flex-col items-center gap-(--home-action-gap)">
      <div className="flex w-full min-w-0 flex-col items-center gap-(--home-info-gap)">
        <p className={`${statusClass} ${full ? "text-primary" : "text-text-secondary"}`}>{status}</p>
        <div className="flex w-full min-w-0 flex-col items-center gap-2">
          <h2 className={titleClass}>{full ? "Ottimo lavoro!" : "Risultati salvati"}</h2>
          <p className="max-w-full wrap-anywhere text-sm leading-5 text-text-secondary">{workoutName}</p>
          {anticipated && <p className="text-xs text-text-secondary">Eseguito {EXECUTION_DATE_FORMATTER.format(new Date(startedAt))}</p>}
        </div>
      </div>
      <div className="flex w-full flex-col items-center gap-5">
        <WorkoutIndicator progress={progress} finished animate={animateCompletion} />
        <dl className="grid w-full max-w-64 grid-cols-2 divide-x divide-border-subtle">
          <div className="flex min-w-0 flex-col items-center gap-1 px-2">
            <dt className="order-last text-xs leading-tight text-text-secondary">Esercizi</dt>
            <dd className="text-base leading-tight font-semibold tabular-nums">
              <span aria-hidden="true">{completedExerciseCount}/{exerciseCount}</span>
              <span className="sr-only">{completedExerciseCount} di {exerciseCount} completati</span>
            </dd>
          </div>
          <div className="flex min-w-0 flex-col items-center gap-1 px-2">
            <dt className="order-last text-xs leading-tight text-text-secondary">Durata</dt>
            <dd className="text-base leading-tight font-semibold tabular-nums">{duration}</dd>
          </div>
        </dl>
        <HomeActionLink to={`/sessions/${id}/summary`} icon={ChartNoAxesColumn}>Visualizza riepilogo</HomeActionLink>
      </div>
    </div>
  );
}
