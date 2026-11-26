import { Check, Clock, Dumbbell, List, Play, SkipForward } from "lucide-react";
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

const detailsClass = "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-text-secondary/25 bg-surface/70 px-4 text-sm text-text-primary/85 transition-colors hover:bg-surface active:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-primary";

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
  const canStartOrResume = inProgress || status === "scheduled";
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!startedAt) return;

    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, [startedAt]);
  const elapsedMinutes = startedAt ? Math.floor((now - Date.parse(startedAt)) / 60_000) : 0;
  const exerciseLabel = `${exerciseCount} ${exerciseCount === 1 ? "esercizio" : "esercizi"}`;

  return (
    <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
      <p className={`text-xs uppercase ${canStartOrResume ? "mb-4" : "mb-2"} ${inProgress
        ? "inline-flex items-center gap-2 rounded-full bg-[color-mix(in_srgb,var(--color-app-bg)_85%,var(--color-primary))] px-4 py-1.5 leading-none font-medium tracking-wide text-primary"
        : "tracking-[0.2em] text-text-secondary"}`}>
        {inProgress && <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-primary" />}
        {eyebrow}
      </p>

      <h2 className={`font-bold tracking-tight text-text-primary ${canStartOrResume ? "max-w-full wrap-anywhere text-2xl leading-none" : "text-3xl leading-tight"}`}>
        {workoutName}
      </h2>

      <p className={`flex flex-wrap items-center justify-center text-sm ${canStartOrResume ? "mt-2.5 gap-x-1.5 leading-4 text-text-primary/80" : "mt-3 gap-2 text-text-secondary"}`}>
        {startedAt && Number.isFinite(elapsedMinutes) && elapsedMinutes >= 0 && (
          <>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.25 shrink-0 text-primary" aria-hidden="true" />
              {elapsedMinutes < 1 ? "<1 min" : `${elapsedMinutes} min`}
            </span>
            <span aria-hidden="true">·</span>
          </>
        )}
        <span className={`inline-flex items-center ${canStartOrResume ? "gap-1.5" : "gap-2"}`}>
          {status !== "scheduled" && <Dumbbell size={16} className={inProgress ? "size-3.25 shrink-0 text-primary" : "text-primary"} aria-hidden="true" />}
          {exerciseLabel}
        </span>
        {status === "anticipated" && executionDate && (
          <>
            <span aria-hidden="true">·</span>
            <span>Eseguito {EXECUTION_DATE_FORMATTER.format(new Date(executionDate))}</span>
          </>
        )}
      </p>

      {canStartOrResume ? (
        <div className={`mt-8 flex w-full flex-col items-center ${inProgress ? "gap-6" : "gap-8"}`}>
          <button type="button" onClick={onAction}
            className="group flex flex-col items-center gap-2.5 rounded-card text-sm leading-none font-medium text-text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
            <span className="flex size-18 items-center justify-center rounded-full bg-primary text-app-bg motion-safe:transition-transform group-active:scale-95">
              <Icon size={29} fill="currentColor" strokeWidth={2.5} aria-hidden="true" className={inProgress ? undefined : "translate-x-0.5"} />
            </span>
            <span>{actionLabel}</span>
          </button>
          {inProgress && (
            <div className="flex w-full max-w-50 flex-col gap-2">
              <p aria-hidden="true" className="flex flex-wrap items-baseline justify-between gap-x-2 text-left text-xs leading-tight text-text-primary/85">
                <span>Esercizi completati</span>
                <span className="ml-auto font-medium text-primary tabular-nums">{completedExerciseCount}/{exerciseCount}</span>
              </p>
              <ProgressBar label="Esercizi completati" value={completedExerciseCount} total={exerciseCount}
                valueText={`${completedExerciseCount} di ${exerciseCount} esercizi completati`} compact />
            </div>
          )}
          {!inProgress && detailsTo && (
            <Link to={detailsTo} className={detailsClass}><List size={16} aria-hidden="true" /> Vedi allenamento</Link>
          )}
        </div>
      ) : (
        <button type="button" onClick={onAction} aria-label={actionLabel} title={actionLabel}
          className="mt-5 flex size-16 items-center justify-center rounded-full bg-primary text-app-bg shadow-[0_0_28px_rgba(198,255,0,0.18)] transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
          <Icon size={29} strokeWidth={2.5} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
