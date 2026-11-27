import { Check, ChevronRight, Clock, Dumbbell, List, Play, SkipForward } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ProgressBar } from "../../components/shared/ProgressBar";

export type WorkoutStatus =
  | "scheduled"
  | "in_progress"
  | "completed"
  | "anticipated";

interface ActiveWorkoutProps {
  workoutName: string;
  exerciseCount: number;
  status: WorkoutStatus;
  onAction: () => void;
  executionDate?: string;
  startedAt?: string;
  completedExerciseCount?: number;
  detailsTo?: string;
}

const statusConfig = {
  scheduled: {
    eyebrow: "Allenamento di oggi",
    actionLabel: "Inizia allenamento",
    Icon: Play,
  },
  in_progress: {
    eyebrow: "In corso",
    actionLabel: "Riprendi sessione",
    Icon: SkipForward,
  },
  completed: {
    eyebrow: "Allenamento completato",
    actionLabel: "Visualizza riepilogo",
    Icon: Check,
  },
  anticipated: {
    eyebrow: "Allenamento già anticipato",
    actionLabel: "Visualizza riepilogo",
    Icon: Check,
  },
} as const;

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
  executionDate,
  startedAt,
  completedExerciseCount = 0,
  detailsTo,
}: ActiveWorkoutProps) {
  const { eyebrow, actionLabel, Icon } = statusConfig[status];
  const inProgress = status === "in_progress";
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!startedAt) return;

    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, [startedAt]);
  const elapsedMinutes = startedAt ? Math.floor((now - Date.parse(startedAt)) / 60_000) : 0;
  const exerciseLabel = `${exerciseCount} ${exerciseCount === 1 ? "esercizio" : "esercizi"}`;

  return (
    <div className="flex min-w-0 flex-col items-center gap-(--home-action-gap)">
      <div className="flex w-full min-w-0 flex-col items-center gap-(--home-info-gap)">
        <p className={`text-xs leading-tight font-medium tracking-[0.14em] uppercase ${inProgress
          ? "inline-flex items-center gap-2 rounded-full bg-app-bg/85 px-4 py-1.5 text-primary"
          : "text-text-secondary"}`}>
          {inProgress && <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-primary" />}
          {eyebrow}
        </p>
        <div className="flex w-full min-w-0 flex-col items-center gap-2">
          <h2 className="max-w-full wrap-anywhere text-2xl leading-[1.1] font-bold tracking-tight text-text-primary">
            {workoutName}
          </h2>
          <p className="flex flex-wrap items-center justify-center gap-x-1.5 text-sm leading-5 text-text-secondary">
            {startedAt && Number.isFinite(elapsedMinutes) && elapsedMinutes >= 0 && (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="size-3.25 shrink-0 text-primary" aria-hidden="true" />
                  {elapsedMinutes < 1 ? "<1 min" : `${elapsedMinutes} min`}
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Dumbbell className="size-3.25 shrink-0 text-primary" aria-hidden="true" />
              {exerciseLabel}
            </span>
            {status === "anticipated" && executionDate && (
              <>
                <span aria-hidden="true">·</span>
                <span>Eseguito {EXECUTION_DATE_FORMATTER.format(new Date(executionDate))}</span>
              </>
            )}
          </p>
        </div>
      </div>

      <div className="flex w-full flex-col items-center gap-(--home-secondary-gap)">
        <button type="button" onClick={onAction}
          className="group flex flex-col items-center gap-2 rounded-card text-sm leading-5 font-medium text-text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
          <span className="flex size-16 items-center justify-center rounded-full bg-primary text-app-bg group-active:brightness-90 motion-safe:transition-transform motion-safe:group-active:scale-95">
            <Icon size={27} fill={inProgress || status === "scheduled" ? "currentColor" : "none"} strokeWidth={2.5} aria-hidden="true"
              className={status === "scheduled" ? "translate-x-0.5" : undefined} />
          </span>
          <span>{actionLabel}</span>
        </button>
        {inProgress && (
          <div className="flex w-full max-w-50 flex-col gap-2">
            <p aria-hidden="true" className="flex flex-wrap items-baseline justify-between gap-x-2 text-left text-xs leading-tight text-text-secondary">
              <span>Esercizi completati</span>
              <span className="ml-auto font-medium text-primary tabular-nums">{completedExerciseCount}/{exerciseCount}</span>
            </p>
            <ProgressBar label="Esercizi completati" value={completedExerciseCount} total={exerciseCount}
              valueText={`${completedExerciseCount} di ${exerciseCount} esercizi completati`} compact />
          </div>
        )}
        {status === "scheduled" && detailsTo && (
          <Link to={detailsTo}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-control px-3 text-xs font-medium text-text-secondary transition-colors hover:text-text-primary active:bg-white/10 active:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none">
            <List size={16} aria-hidden="true" />
            Vedi allenamento
            <ChevronRight size={14} className="opacity-75" aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}
