import { CheckCircle2, Play, RotateCcw } from "lucide-react";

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
    Icon: RotateCcw,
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
}: ActiveWorkoutProps) {
  const { eyebrow, actionLabel, Icon } = statusConfig[status];

  return (
    <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-16 text-center">
      <p className="mb-2 text-xs uppercase tracking-[0.2em] text-text-secondary">
        {eyebrow}
      </p>

      <h1 className="text-3xl font-bold leading-[1.1] tracking-tight text-text-primary">
        {workoutName}
      </h1>

      <p className="mt-3 text-sm text-text-secondary">{planName}</p>

      <p className="mt-2 text-sm text-text-secondary">
        {exerciseCount} {exerciseCount === 1 ? "esercizio" : "esercizi"}
      </p>

      {status === "anticipated" && executionDate && (
        <p className="mt-3 text-sm font-medium text-primary">
          Eseguito in anticipo {EXECUTION_DATE_FORMATTER.format(new Date(executionDate))}
        </p>
      )}

      <button
        type="button"
        onClick={onAction}
        aria-label={actionLabel}
        className="mt-7 flex size-16 items-center justify-center rounded-full bg-primary text-app-bg shadow-[0_0_28px_rgba(198,255,0,0.18)] transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
      >
        <Icon
          size={29}
          strokeWidth={2.5}
          fill={status === "scheduled" ? "currentColor" : "none"}
          aria-hidden="true"
        />
      </button>

      <p className="mt-3 text-sm font-medium text-text-primary">
        {actionLabel}
      </p>
    </div>
  );
}
