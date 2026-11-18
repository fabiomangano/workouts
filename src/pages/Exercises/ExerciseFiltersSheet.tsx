
import { useEffect, useRef } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { ChevronDown, X } from "lucide-react";

import type { ExerciseFilters } from "../../apis/exercise";
import {
  EQUIPMENT_LABELS,
  MUSCLE_GROUP_LABELS,
} from "../../constants";

const DISMISS_THRESHOLD = 100;

const EXERCISE_TYPES = [
  { label: "Tutti", value: undefined },
  { label: "Forza", value: "strength" },
  { label: "Mobilità", value: "mobility" },
  { label: "Stretching", value: "stretching" },
] as const;

interface ExerciseFiltersSheetProps {
  open: boolean;
  onClose: () => void;
  type: ExerciseFilters["type"];
  onTypeChange: (value: ExerciseFilters["type"]) => void;
  muscleGroup: ExerciseFilters["muscleGroup"];
  onMuscleGroupChange: (value: string | undefined) => void;
  equipment: ExerciseFilters["equipment"];
  onEquipmentChange: (value: string | undefined) => void;
}

export function ExerciseFiltersSheet({
  open,
  onClose,
  type,
  onTypeChange,
  muscleGroup,
  onMuscleGroupChange,
  equipment,
  onEquipmentChange,
}: ExerciseFiltersSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const dragRef = useRef<{
    pointerId: number;
    startY: number;
    offsetY: number;
  } | null>(null);

  const activeFiltersCount =
    Number(type !== undefined) +
    Number(muscleGroup !== undefined) +
    Number(equipment !== undefined);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      dialog.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const resetDrag = () => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    dialog.style.transition = "transform 200ms ease-out";
    dialog.style.transform = "translateY(0px)";
  };

  const handlePointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (!event.isPrimary) return;

    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      offsetY: 0,
    };

    event.currentTarget.setPointerCapture(event.pointerId);

    const dialog = dialogRef.current;

    if (dialog) {
      dialog.style.transition = "none";
    }
  };

  const handlePointerMove = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) return;

    const offsetY = Math.max(0, event.clientY - drag.startY);

    drag.offsetY = offsetY;

    const dialog = dialogRef.current;

    if (dialog) {
      dialog.style.transform = `translateY(${offsetY}px)`;
    }
  };

  const handlePointerUp = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) return;

    dragRef.current = null;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (drag.offsetY >= DISMISS_THRESHOLD) {
      const dialog = dialogRef.current;

      if (dialog) {
        dialog.style.transition = "";
        dialog.style.transform = "";
      }

      onClose();
    } else {
      resetDrag();
    }
  };

  const handlePointerCancel = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;

    dragRef.current = null;
    resetDrag();
  };

  const resetFilters = () => {
    onTypeChange(undefined);
    onMuscleGroupChange(undefined);
    onEquipmentChange(undefined);
  };

  return (
    <dialog
      ref={dialogRef}
      tabIndex={-1}
      aria-labelledby="exercise-filters-title"
      onClose={onClose}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;

        const rect = event.currentTarget.getBoundingClientRect();

        const outside =
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom;

        if (outside) {
          onClose();
        }
      }}
      className="fixed inset-0 m-0 mt-auto w-full max-w-none max-h-[85dvh] overflow-y-auto rounded-t-[1.75rem] border border-border-subtle bg-surface p-0 text-text-primary shadow-2xl outline-none backdrop:bg-black/70 open:animate-[slide-up_200ms_ease-out]"
      style={{
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      <div className="mx-auto w-full max-w-xl px-5 pb-5 pt-2">
        {/* Drag handle */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          className="flex h-6 cursor-grab touch-none items-start justify-center active:cursor-grabbing"
          aria-hidden="true"
        >
          <div className="h-1 w-10 rounded-full bg-text-secondary/40" />
        </div>

        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <h2
            id="exercise-filters-title"
            className="text-lg font-semibold"
          >
            Filtri
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi filtri"
            className="flex h-9 w-9 items-center justify-center rounded-full border-0 bg-surface-elevated text-primary outline-none transition-colors hover:bg-surface-elevated/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Exercise type */}
          <fieldset>
            <legend className="mb-3 text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Tipologia
            </legend>

            <div className="flex flex-wrap gap-2">
              {EXERCISE_TYPES.map((option) => {
                const selected = type === option.value;

                return (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => onTypeChange(option.value)}
                    aria-pressed={selected}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                      selected
                        ? "bg-primary text-app-bg"
                        : "bg-surface-elevated text-text-secondary hover:text-text-primary"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Muscle group */}
          <div>
            <label
              htmlFor="exercise-muscle-group"
              className="mb-3 block text-xs font-semibold uppercase tracking-wide text-text-secondary"
            >
              Gruppo muscolare
            </label>

            <div className="relative">
              <select
                id="exercise-muscle-group"
                value={muscleGroup ?? ""}
                onChange={(event) =>
                  onMuscleGroupChange(
                    event.target.value || undefined,
                  )
                }
                className="w-full appearance-none rounded-control border border-border-subtle bg-surface-elevated px-4 py-3 pr-10 text-base text-text-primary outline-none focus:border-primary"
              >
                <option value="">
                  Tutti i gruppi muscolari
                </option>

                {Object.entries(MUSCLE_GROUP_LABELS).map(
                  ([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ),
                )}
              </select>

              <ChevronDown
                size={18}
                aria-hidden="true"
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-text-secondary"
              />
            </div>
          </div>

          {/* Equipment */}
          <div>
            <label
              htmlFor="exercise-equipment"
              className="mb-3 block text-xs font-semibold uppercase tracking-wide text-text-secondary"
            >
              Attrezzatura
            </label>

            <div className="relative">
              <select
                id="exercise-equipment"
                value={equipment ?? ""}
                onChange={(event) =>
                  onEquipmentChange(
                    event.target.value || undefined,
                  )
                }
                className="w-full appearance-none rounded-control border border-border-subtle bg-surface-elevated px-4 py-3 pr-10 text-base text-text-primary outline-none focus:border-primary"
              >
                <option value="">
                  Tutte le attrezzature
                </option>

                {Object.entries(EQUIPMENT_LABELS).map(
                  ([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ),
                )}
              </select>

              <ChevronDown
                size={18}
                aria-hidden="true"
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-text-secondary"
              />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-8 flex items-center gap-3">
          <button
            type="button"
            onClick={resetFilters}
            disabled={activeFiltersCount === 0}
            className="rounded-control px-3 py-3 text-sm font-medium text-text-secondary transition-colors hover:text-text-primary disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Reimposta
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-control bg-primary px-4 py-3.5 text-sm font-semibold text-app-bg transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Mostra esercizi
          </button>
        </div>
      </div>
    </dialog>
  );
}
