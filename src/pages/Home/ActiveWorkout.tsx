import { Check, ChevronRight, Dumbbell, List, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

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
  },
  in_progress: {
    eyebrow: "Sessione in corso",
    actionLabel: "Riprendi sessione",
  },
  completed: {
    eyebrow: "Allenamento completato",
    actionLabel: "Visualizza riepilogo",
  },
  anticipated: {
    eyebrow: "Allenamento già anticipato",
    actionLabel: "Visualizza riepilogo",
  },
} as const;

const EXECUTION_DATE_FORMATTER = new Intl.DateTimeFormat("it-IT", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

function formatElapsedMinutes(minutes: number) {
  if (minutes < 1) return "Meno di 1 min";
  if (minutes < 60) return `${minutes} min di allenamento`;

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours} h${remainingMinutes ? ` ${remainingMinutes} min` : ""} di allenamento`;
}

function SessionProgressRing({ progress }: { progress: number }) {
  const circumference = 2 * Math.PI * 41.5;

  return (
    <svg viewBox="0 0 86 86" fill="none" strokeWidth={3} aria-hidden="true" focusable="false"
      className="pointer-events-none col-start-1 row-start-1 size-21.5">
      <circle cx={43} cy={43} r={41.5} className="stroke-text-secondary/60" />
      <circle cx={43} cy={43} r={41.5} transform="rotate(-90 43 43)" strokeLinecap="round"
        strokeDasharray={circumference} strokeDashoffset={circumference * (1 - progress)} opacity={progress > 0 ? 1 : 0}
        className="stroke-primary motion-safe:transition-[stroke-dashoffset,opacity] motion-safe:duration-300" />
    </svg>
  );
}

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
  const { eyebrow, actionLabel } = statusConfig[status];
  const inProgress = status === "in_progress";
  const showPlay = inProgress || status === "scheduled";
  const Icon = showPlay ? Play : Check;
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!startedAt) return;

    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, [startedAt]);
  const elapsedMinutes = startedAt ? Math.floor((now - Date.parse(startedAt)) / 60_000) : NaN;
  const completed = Math.max(0, Math.min(completedExerciseCount, exerciseCount));
  const progress = exerciseCount > 0 ? completed / exerciseCount : 0;
  const exerciseLabel = `${exerciseCount} ${exerciseCount === 1 ? "esercizio" : "esercizi"}`;

  return (
    <div className="flex min-w-0 flex-col items-center gap-(--home-action-gap)">
      <div className="flex w-full min-w-0 flex-col items-center gap-(--home-info-gap)">
        <p className="text-xs leading-tight font-medium tracking-[0.14em] text-text-secondary uppercase">
          {eyebrow}
        </p>
        <div className="flex w-full min-w-0 flex-col items-center gap-2">
          <h2 className="max-w-full wrap-anywhere text-2xl leading-[1.1] font-bold tracking-tight text-text-primary">
            {workoutName}
          </h2>
          <p className="flex flex-wrap items-center justify-center gap-x-1.5 text-sm leading-5 text-text-secondary">
            {inProgress ? Number.isFinite(elapsedMinutes) && formatElapsedMinutes(elapsedMinutes) : (
              <>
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
              </>
            )}
          </p>
        </div>
      </div>

      <div className={`flex w-full flex-col items-center ${inProgress ? "gap-2.5" : "gap-(--home-secondary-gap)"}`}>
        <button type="button" onClick={onAction}
          className={`group flex flex-col items-center rounded-card text-sm leading-5 font-medium text-text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary ${inProgress ? "gap-2.5" : "gap-2"}`}>
          <span className="grid place-items-center">
            {inProgress && <SessionProgressRing progress={progress} />}
            <span className="col-start-1 row-start-1 flex size-16 items-center justify-center rounded-full bg-primary text-app-bg group-active:brightness-90 motion-safe:transition-transform motion-safe:group-active:scale-95">
              <Icon size={27} fill={showPlay ? "currentColor" : "none"} strokeWidth={2.5} aria-hidden="true"
                className={showPlay ? "translate-x-0.5" : undefined} />
            </span>
          </span>
          <span>{actionLabel}</span>
        </button>
        {inProgress && (
          <p role="progressbar" aria-label="Esercizi completati" aria-valuemin={0} aria-valuemax={exerciseCount || 1}
            aria-valuenow={completed} aria-valuetext={`${completed} di ${exerciseCount}`}
            className="text-xs leading-tight text-text-secondary">
            <span className="font-medium text-primary tabular-nums">{completed} di {exerciseCount}</span> esercizi completati
          </p>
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
