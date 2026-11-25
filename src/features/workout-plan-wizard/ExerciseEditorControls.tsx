import { ArrowDownUp } from "lucide-react";
import { daysLabel } from "../../constants/workout-plan";
import { planSecondaryClass } from "../../components/shared/workout-plan-styles";

export function ExerciseEditorHeading({ name, weekdays, reordering = false, onReorder }: {
  name: string;
  weekdays: number[];
  reordering?: boolean;
  onReorder?: () => void;
}) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-2">
      <div className="min-w-0">
        <h2 className="text-base font-semibold">{name}</h2>
        {!!weekdays.length && <p className="text-xs text-text-secondary">{daysLabel(weekdays)}</p>}
      </div>
      {onReorder && (
        <button type="button" className={planSecondaryClass} onClick={onReorder}>
          {!reordering && <ArrowDownUp size={18} aria-hidden="true" />}{reordering ? "Fine" : "Riordina"}
        </button>
      )}
    </div>
  );
}

export function ExerciseRemovalNotice({ onUndo }: { onUndo: () => void }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2 rounded-control border border-border-subtle bg-surface px-3 text-sm">
      <span role="status">Esercizio rimosso</span>
      <button type="button" onClick={onUndo} className={planSecondaryClass}>Annulla</button>
    </div>
  );
}
