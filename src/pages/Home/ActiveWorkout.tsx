import { Check, Clock, Dumbbell, List, Play, SkipForward } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ProgressBar } from "../../components/shared/ProgressBar";
import type { SessionExercise } from "../../db";
import { SessionOverview } from "../WorkoutSession/SessionOverview";
import type { SessionProgress } from "../WorkoutSession/session-progress";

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
  details?: { to: string } | { exercises: SessionExercise[]; progress: SessionProgress };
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

const detailsClass = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-text-secondary/60 bg-surface-elevated/90 px-4 text-sm text-text-primary transition-colors hover:bg-surface-elevated active:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-primary";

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
  details,
}: ActiveWorkoutProps) {
  const { eyebrow, actionLabel, Icon } = statusConfig[status];
  const inProgress = status === "in_progress";
  const sessionProgress = inProgress && details && "progress" in details ? details.progress : undefined;
  const progressText = sessionProgress && `${sessionProgress.completedExercises} di ${exerciseCount} esercizi completati`;
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!startedAt) return;

    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, [startedAt]);
  const elapsedMinutes = startedAt ? Math.floor((now - Date.parse(startedAt)) / 60_000) : 0;
  const exerciseLabel = `${exerciseCount} ${exerciseCount === 1 ? "esercizio" : "esercizi"}`;
  const detailsLabel = <><List size={15} aria-hidden="true" /> Vedi allenamento</>;

  return (
    <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
      <p className={`mb-2 text-xs uppercase ${inProgress
        ? "inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--color-app-bg)_85%,var(--color-primary))] px-3 py-1 font-medium tracking-wide text-primary"
        : "tracking-[0.2em] text-text-secondary"}`}>
        {inProgress && <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-primary" />}
        {eyebrow}
      </p>

      <h2 className={`font-bold leading-tight tracking-tight text-text-primary ${details ? "max-w-full wrap-anywhere text-2xl" : "text-3xl"}`}>
        {workoutName}
      </h2>

      <p className={`flex flex-wrap items-center justify-center text-sm ${details ? "mt-2 gap-x-2 text-text-primary/85" : "mt-3 gap-2 text-text-secondary"}`}>
        {startedAt && Number.isFinite(elapsedMinutes) && elapsedMinutes >= 0 && (
          <>
            <span className="inline-flex items-center gap-2">
              <Clock size={15} className="text-primary" aria-hidden="true" />
              {elapsedMinutes < 1 ? "<1 min" : `${elapsedMinutes} min`}
            </span>
            <span aria-hidden="true">·</span>
          </>
        )}
        <span className="inline-flex items-center gap-2">
          {(inProgress || !details) && <Dumbbell size={16} className="text-primary" aria-hidden="true" />}
          {exerciseLabel}
        </span>
        {status === "anticipated" && executionDate && (
          <>
            <span aria-hidden="true">·</span>
            <span>Eseguito {EXECUTION_DATE_FORMATTER.format(new Date(executionDate))}</span>
          </>
        )}
      </p>

      {details ? (
        <div className={`mt-4 flex w-full flex-col items-center ${sessionProgress ? "gap-3" : "gap-4"}`}>
          <button type="button" onClick={onAction}
            className="group flex flex-col items-center gap-2 rounded-card text-sm font-medium text-text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
            <span className="flex size-21 items-center justify-center rounded-full bg-primary text-app-bg motion-safe:transition-transform group-active:scale-95">
              <Icon size={32} fill="currentColor" strokeWidth={2.5} aria-hidden="true" className={inProgress ? undefined : "translate-x-0.5"} />
            </span>
            <span>{actionLabel}</span>
          </button>
          {sessionProgress && (
            <div className="flex w-full max-w-50 flex-col gap-1.5 text-left text-sm text-text-primary/85">
              <p>{progressText}</p>
              <ProgressBar label="Esercizi completati" value={sessionProgress.completedExercises} total={exerciseCount} valueText={progressText} />
            </div>
          )}
          {"to" in details ? (
            <Link to={details.to} className={detailsClass}>{detailsLabel}</Link>
          ) : (
            <SessionOverview name={workoutName} exercises={details.exercises} progress={details.progress}
              trigger={<button type="button" className={detailsClass}>{detailsLabel}</button>} />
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
