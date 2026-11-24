
import * as Dialog from "@radix-ui/react-dialog";
import { useRef, useState } from "react";
import { BottomSheetContent } from "./BottomSheetContent";
import type { PointerEvent as ReactPointerEvent } from "react";
import { X } from "lucide-react";

import type { ExerciseFilters } from "../../apis/exercise";
import {
  EQUIPMENT_LABELS,
  EXERCISE_TYPE_OPTIONS,
  MUSCLE_GROUP_LABELS,
} from "../../constants";

const DISMISS_THRESHOLD = 100;

type CatalogFilters = Omit<ExerciseFilters, "search">;

const muscleGroups = Object.entries(MUSCLE_GROUP_LABELS).map(([value, label]) => ({ value, label }));
const equipmentOptions = Object.entries(EQUIPMENT_LABELS).map(([value, label]) => ({ value, label }));

function FilterGroup<Value extends string>({ label, allLabel, options, value, onChange }: {
  label: string;
  allLabel: string;
  options: readonly { value: Value; label: string }[];
  value?: Value;
  onChange: (value: Value | undefined) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-semibold text-text-primary">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {[{ label: allLabel, value: undefined }, ...options].map((option) => (
          <button key={option.label} type="button" onClick={() => onChange(option.value)} aria-pressed={value === option.value}
            className={`min-h-9 rounded-full px-2.5 text-sm focus-visible:outline-2 focus-visible:outline-primary ${value === option.value ? "bg-primary text-app-bg" : "bg-surface-elevated text-text-secondary"}`}>
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function ExerciseFiltersSheet({ filters, onClose, onApply, onFocusReturn }: {
  filters: CatalogFilters;
  onClose: () => void;
  onFocusReturn: () => void;
  onApply: (value: CatalogFilters) => void;
}) {
  const [draft, setDraft] = useState(filters);
  const dialogRef = useRef<HTMLDivElement>(null);

  const dragRef = useRef<{
    pointerId: number;
    startY: number;
    offsetY: number;
  } | null>(null);

  const hasFilters = Boolean(draft.type || draft.muscleGroup || draft.equipment);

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

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <BottomSheetContent ref={dialogRef} layout="sections" aria-describedby={undefined}
        onCloseAutoFocus={(event) => { event.preventDefault(); onFocusReturn(); }}>
        {/* Drag handle */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          className="flex h-6 shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
          aria-hidden="true"
        >
          <div className="h-1 w-10 rounded-full bg-text-secondary/40" />
        </div>

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between px-4 pb-2">
          <Dialog.Title className="text-lg font-semibold">Filtri</Dialog.Title>

          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi filtri"
            className="flex size-11 items-center justify-center rounded-full border-0 bg-surface-elevated text-primary outline-none transition-colors hover:bg-surface-elevated/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain px-4 py-2">
          <FilterGroup label="Tipologia" allLabel="Tutti" options={EXERCISE_TYPE_OPTIONS} value={draft.type}
            onChange={(type) => setDraft((current) => ({ ...current, type }))} />
          <FilterGroup label="Gruppo muscolare" allLabel="Tutti" options={muscleGroups} value={draft.muscleGroup}
            onChange={(muscleGroup) => setDraft((current) => ({ ...current, muscleGroup }))} />
          <FilterGroup label="Attrezzatura" allLabel="Tutte" options={equipmentOptions} value={draft.equipment}
            onChange={(equipment) => setDraft((current) => ({ ...current, equipment }))} />
        </div>
        <footer className="flex shrink-0 items-center gap-3 border-t border-border-subtle px-4 pt-3">
          <button type="button" onClick={() => setDraft({})} disabled={!hasFilters}
            className="min-h-11 rounded-control px-3 text-sm font-medium text-text-secondary disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-primary">
            Reimposta
          </button>
          <button type="button" onClick={() => onApply(draft)}
            className="min-h-13 flex-1 rounded-control bg-primary px-4 text-sm font-semibold text-app-bg focus-visible:outline-2 focus-visible:outline-primary">
            Mostra esercizi
          </button>
        </footer>
      </BottomSheetContent>
    </Dialog.Root>
  );
}
