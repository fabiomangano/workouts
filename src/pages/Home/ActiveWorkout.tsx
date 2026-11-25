import { CheckCircle2, Clock, Dumbbell, Play } from "lucide-react";
import { useEffect, useState } from "react";

export type WorkoutStatus =
  | "scheduled"
  | "in_progress"
  | "completed"
  | "anticipated";

interface ActiveWorkoutProps {
  workoutName: string;
  planName: string;
  exerciseCount: number;
  status: WorkoutStatus;
  onAction: () => void;
  executionDate?: string;
  startedAt?: string;
}

const statusConfig = {
  scheduled: {
    eyebrow: "Allenamento di oggi",
    actionLabel: "Inizia allenamento",
    Icon: Play,
  },
  in_progress: {
    eyebrow: "Sessione in corso",
    actionLabel: "Riprendi allenamento",
    Icon: Play,
  },
  completed: {
    eyebrow: "Allenamento completato",
    actionLabel: "Visualizza riepilogo",
    Icon: CheckCircle2,
  },
  anticipated: {
    eyebrow: "Allenamento già anticipato",
    actionLabel: "Visualizza riepilogo",
    Icon: CheckCircle2,
  },
} as const;

const EXECUTION_DATE_FORMATTER = new Intl.DateTimeFormat("it-IT", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

export function ActiveWorkout({
  workoutName,
  planName,
  exerciseCount,
  status,
  onAction,
  executionDate,
  startedAt,
}: ActiveWorkoutProps) {
  const { eyebrow, actionLabel, Icon } = statusConfig[status];
  const actionable = status === "scheduled" || status === "in_progress";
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
      <p className="mb-2 text-xs uppercase tracking-[0.2em] text-text-secondary">
        {eyebrow}
      </p>

      <h2 className="text-3xl font-bold leading-tight tracking-tight text-text-primary">
        {workoutName}
      </h2>

      {actionable ? (
        <p className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm text-text-secondary">
          {startedAt && Number.isFinite(elapsedMinutes) && elapsedMinutes >= 0 && (
            <>
              <span className="inline-flex items-center gap-2"><Clock size={15} className="text-primary" aria-hidden="true" />{elapsedMinutes < 1 ? "<1 min" : `${elapsedMinutes} min`}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span className="inline-flex items-center gap-2"><Dumbbell size={16} className="text-primary" aria-hidden="true" />{exerciseLabel}</span>
        </p>
      ) : (
        <>
          <p className="mt-3 text-sm text-text-secondary">{planName}</p>
          <p className="mt-2 text-sm text-text-secondary">{exerciseLabel}</p>
        </>
      )}

      {status === "anticipated" && executionDate && (
        <p className="mt-3 text-sm font-medium text-primary">
          Eseguito in anticipo {EXECUTION_DATE_FORMATTER.format(new Date(executionDate))}
        </p>
      )}

      <button
        type="button"
        onClick={onAction}
        aria-label={actionLabel}
        className="mt-5 flex size-16 items-center justify-center rounded-full bg-primary text-app-bg shadow-[0_0_28px_rgba(198,255,0,0.18)] transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
      >
        <Icon
          size={29}
          strokeWidth={2.5}
          aria-hidden="true"
        />
      </button>

      {!actionable && <p className="mt-3 text-sm font-medium text-text-primary">
        {actionLabel}
      </p>}
    </div>
  );
}
