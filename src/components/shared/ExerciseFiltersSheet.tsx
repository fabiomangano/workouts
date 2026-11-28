
import * as Dialog from "@radix-ui/react-dialog";
import { useState } from "react";
import { BottomSheetContent } from "./BottomSheetContent";
import { Button } from "./Button";

import type { ExerciseFilters } from "../../apis/exercise";
import {
  EQUIPMENT_LABELS,
  EXERCISE_TYPE_OPTIONS,
  MUSCLE_GROUP_LABELS,
} from "../../constants";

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
            className={`min-h-11 rounded-full px-2.5 text-sm focus-visible:outline-2 focus-visible:outline-primary ${value === option.value ? "bg-primary text-app-bg" : "bg-surface-elevated text-text-secondary"}`}>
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
  const hasFilters = Boolean(draft.type || draft.muscleGroup || draft.equipment);

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <BottomSheetContent dragToClose layout="sections" aria-describedby={undefined}
        onCloseAutoFocus={(event) => { event.preventDefault(); onFocusReturn(); }}>
        <Dialog.Title className="shrink-0 px-4 pb-2 text-lg font-semibold">Filtri</Dialog.Title>

        <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain px-4 py-2">
          <FilterGroup label="Tipologia" allLabel="Tutti" options={EXERCISE_TYPE_OPTIONS} value={draft.type}
            onChange={(type) => setDraft((current) => ({ ...current, type }))} />
          <FilterGroup label="Gruppo muscolare" allLabel="Tutti" options={muscleGroups} value={draft.muscleGroup}
            onChange={(muscleGroup) => setDraft((current) => ({ ...current, muscleGroup }))} />
          <FilterGroup label="Attrezzatura" allLabel="Tutte" options={equipmentOptions} value={draft.equipment}
            onChange={(equipment) => setDraft((current) => ({ ...current, equipment }))} />
        </div>
        <footer className="grid shrink-0 grid-cols-2 gap-3 border-t border-border-subtle px-4 pt-3">
          <Button variant="outline" onClick={() => setDraft({})} disabled={!hasFilters} className="min-h-13">
            Reimposta
          </Button>
          <Button variant="primary" onClick={() => onApply(draft)} className="min-h-13">
            Mostra esercizi
          </Button>
        </footer>
      </BottomSheetContent>
    </Dialog.Root>
  );
}
