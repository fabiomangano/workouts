
import { Check, Minus, Plus, Trash2 } from "lucide-react";

import type { SessionExercise } from "../../db";

type SetField = "reps" | "weightKg";

interface SessionExerciseSetsProps {
  exercise: SessionExercise;
  disabled: boolean;
  onToggleCompleted: (
    setId: string,
    completed: boolean,
  ) => void;
  onChangeValue: (
    setId: string,
    field: SetField,
    direction: -1 | 1,
  ) => void;
  onAddSet: () => void;
  onRemoveSet: (setId: string) => void;
}

export function SessionExerciseSets({
  exercise,
  disabled,
  onToggleCompleted,
  onChangeValue,
  onAddSet,
  onRemoveSet,
}: SessionExerciseSetsProps) {
  return (
    <div className="mt-8 space-y-3">
      {exercise.sets.map((set, index) => (
        <div
          key={set.id}
          className={`rounded-card border p-4 transition-colors ${set.completed
            ? "border-primary/40 bg-primary/10"
            : "border-border-subtle bg-surface"
            }`}
        >
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm font-medium text-text-secondary">
              Serie {index + 1}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={`Rimuovi serie ${index + 1}`}
                disabled={disabled || exercise.sets.length <= 1}
                onClick={() => onRemoveSet(set.id)}
                className="flex size-10 items-center justify-center rounded-control text-text-secondary disabled:opacity-40"
              >
                <Trash2 size={18} aria-hidden="true" />
              </button>

              <button
                type="button"
                role="checkbox"
                aria-checked={set.completed}
                aria-label={`Serie ${index + 1} completata`}
                disabled={disabled}
                onClick={() =>
                  onToggleCompleted(set.id, !set.completed)
                }
                className={`flex size-10 items-center justify-center rounded-control border disabled:opacity-50 ${set.completed
                  ? "border-primary bg-primary text-app-bg"
                  : "border-border-subtle bg-app-bg text-text-secondary"
                  }`}
              >
                {set.completed && (
                  <Check size={20} strokeWidth={2.5} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="mb-2 text-center text-xs text-text-secondary">
                Ripetizioni
              </p>

              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  aria-label={`Diminuisci ripetizioni serie ${index + 1}`}
                  disabled={disabled || set.reps === 0}
                  onClick={() =>
                    onChangeValue(set.id, "reps", -1)
                  }
                  className="flex size-9 shrink-0 items-center justify-center rounded-control bg-app-bg text-text-primary disabled:opacity-40"
                >
                  <Minus size={16} aria-hidden="true" />
                </button>

                <span className="min-w-0 text-center text-lg font-semibold tabular-nums">
                  {set.reps}
                </span>

                <button
                  type="button"
                  aria-label={`Aumenta ripetizioni serie ${index + 1}`}
                  disabled={disabled}
                  onClick={() =>
                    onChangeValue(set.id, "reps", 1)
                  }
                  className="flex size-9 shrink-0 items-center justify-center rounded-control bg-app-bg text-text-primary disabled:opacity-40"
                >
                  <Plus size={16} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div>
              <p className="mb-2 text-center text-xs text-text-secondary">
                Carico (kg)
              </p>

              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  aria-label={`Diminuisci carico serie ${index + 1}`}
                  disabled={
                    disabled ||
                    set.weightKg === null ||
                    set.weightKg === 0
                  }
                  onClick={() =>
                    onChangeValue(set.id, "weightKg", -1)
                  }
                  className="flex size-9 shrink-0 items-center justify-center rounded-control bg-app-bg text-text-primary disabled:opacity-40"
                >
                  <Minus size={16} aria-hidden="true" />
                </button>

                <span className="min-w-0 text-center text-lg font-semibold tabular-nums">
                  {set.weightKg === null ? "—" : set.weightKg}
                </span>

                <button
                  type="button"
                  aria-label={`Aumenta carico serie ${index + 1}`}
                  disabled={disabled}
                  onClick={() =>
                    onChangeValue(set.id, "weightKg", 1)
                  }
                  className="flex size-9 shrink-0 items-center justify-center rounded-control bg-app-bg text-text-primary disabled:opacity-40"
                >
                  <Plus size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      ))}

      <button
        type="button"
        disabled={disabled}
        onClick={onAddSet}
        className="flex w-full items-center justify-center gap-2 rounded-control border border-dashed border-border-subtle px-4 py-4 text-sm font-medium text-text-primary disabled:opacity-40"
      >
        <Plus size={18} aria-hidden="true" />
        Aggiungi serie
      </button>
    </div>
  );
}
