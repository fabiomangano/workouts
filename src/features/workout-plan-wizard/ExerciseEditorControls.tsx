import { ArrowDownUp } from "lucide-react";
import type { ReactNode } from "react";
import { daysLabel } from "../../constants/workout-plan";
import { Button } from "../../components/shared/Button";
import { planSecondaryClass } from "../../components/shared/workout-plan-styles";

export function ExerciseEditorHeading({ name, weekdays, reordering = false, editAction, onReorder }: {
  name: string;
  weekdays: number[];
  reordering?: boolean;
  editAction?: ReactNode;
  onReorder?: () => void;
}) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-2">
      <div className="min-w-0">
        <h2 className="wrap-anywhere text-base font-semibold">{name}</h2>
        {!!weekdays.length && <p className="text-xs text-text-secondary">{daysLabel(weekdays)}</p>}
      </div>
      {(editAction || onReorder) && (
        <div className="flex shrink-0 items-center gap-1">
          {editAction}
          {onReorder && (
            <Button variant="header-action" onClick={onReorder}>
              {!reordering && <ArrowDownUp aria-hidden="true" />}{reordering ? "Fine" : "Riordina"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export function ExerciseRemovalNotice({ onUndo, message = "Esercizio rimosso" }: { onUndo: () => void; message?: string }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2 rounded-control border border-border-subtle bg-surface px-3 text-sm">
      <span role="status">{message}</span>
      <button type="button" onClick={onUndo} className={planSecondaryClass}>Annulla</button>
    </div>
  );
}
