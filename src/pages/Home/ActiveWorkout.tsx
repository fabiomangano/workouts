
import { Play, RotateCcw } from "lucide-react";

interface ActiveWorkoutProps {
  workoutName: string;
  planName: string;
  exerciseCount: number;
  isInProgress?: boolean;
  onAction: () => void;
}

export function ActiveWorkout({
  workoutName,
  planName,
  exerciseCount,
  isInProgress = false,
  onAction,
}: ActiveWorkoutProps) {
  return (
    <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-16 text-center">
      <p className="mb-2 text-xs uppercase tracking-[0.2em] text-text-secondary">
        {isInProgress
          ? "Sessione in corso"
          : "Allenamento di oggi"}
      </p>

      <h1 className="text-3xl font-bold leading-[1.1] tracking-tight text-text-primary">
        {workoutName}
      </h1>

      <p className="mt-3 text-sm text-text-secondary">
        {planName}
      </p>

      <p className="mt-2 text-sm text-text-secondary">
        {exerciseCount}{" "}
        {exerciseCount === 1 ? "esercizio" : "esercizi"}
      </p>

      <button
        type="button"
        onClick={onAction}
        aria-label={
          isInProgress
            ? "Riprendi allenamento"
            : "Inizia allenamento"
        }
        className="mt-7 flex size-16 items-center justify-center rounded-full bg-primary text-app-bg shadow-[0_0_28px_rgba(198,255,0,0.18)] transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
      >
        {isInProgress ? (
          <RotateCcw
            size={29}
            strokeWidth={2.5}
            aria-hidden="true"
          />
        ) : (
          <Play
            size={29}
            strokeWidth={2.5}
            fill="currentColor"
            aria-hidden="true"
          />
        )}
      </button>

      <p className="mt-3 text-sm font-medium text-text-primary">
        {isInProgress
          ? "Riprendi allenamento"
          : "Inizia allenamento"}
      </p>
    </div>
  );
}
