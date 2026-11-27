import { useState } from "react";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import type { SessionSet } from "../../db";
import { Button } from "../../components/shared/Button";
import { ConfirmationSheet } from "../../components/shared/ConfirmationSheet";
import { NumericStepper } from "../../components/shared/NumericStepper";

interface Props {
  sets: SessionSet[];
  disabled: boolean;
  repsIncrement: number;
  weightIncrement: number;
  onChange: (id: string, change: (set: SessionSet) => Partial<SessionSet>) => void;
  onAdd: () => void;
  onRemove: (id: string) => void | Promise<void>;
}

const grid = "grid grid-cols-[--spacing(5)_minmax(0,1fr)_minmax(0,1fr)_--spacing(11)] items-center gap-1.5";

export function SessionExerciseSets({ sets, disabled, repsIncrement, weightIncrement, onChange, onAdd, onRemove }: Props) {
  const [editing, setEditing] = useState(false);
  const [pendingRemoval, setPendingRemoval] = useState<{ id: string; label: string }>();
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string>();

  async function confirmRemoval() {
    if (!pendingRemoval || removing) return;
    setRemoving(true);
    setRemoveError(undefined);
    try {
      await onRemove(pendingRemoval.id);
      setPendingRemoval(undefined);
    } catch (reason) {
      setRemoveError(reason instanceof Error ? reason.message : "Impossibile rimuovere la serie. Riprova.");
    } finally {
      setRemoving(false);
    }
  }

  return (
    <section aria-labelledby="session-sets-title" className="border-y border-border-subtle/60">
      <div className="flex items-center justify-between">
        <h3 id="session-sets-title" className="text-base font-semibold">Serie</h3>
        {!disabled && (
          <Button variant="ghost" aria-pressed={editing} onClick={() => setEditing(!editing)}
            className={editing ? "" : "font-normal! text-text-secondary!"}>
            {editing ? "Fine" : <><Pencil size={14} aria-hidden="true" /> Modifica</>}
          </Button>
        )}
      </div>
      <div aria-hidden="true" className={`${grid} pb-2 text-center text-xs text-text-secondary`}>
        <span>#</span><span>Ripetizioni</span><span>Carico (kg)</span><span />
      </div>
      <ol className="divide-y divide-border-subtle/60 border-y border-border-subtle/60">
        {sets.map(({ id, reps, weightKg, completed }, index) => (
          <li key={id} className={`${grid} py-1`}>
            <span className="text-center text-sm tabular-nums">{index + 1}</span>
            <NumericStepper variant="table" label={`Ripetizioni serie ${index + 1}`} value={reps} disabled={disabled}
              onCommit={(value) => { if (value !== null) onChange(id, () => ({ reps: value })); }}
              onMinus={() => onChange(id, (set) => ({ reps: Math.max(0, set.reps - repsIncrement) }))}
              onPlus={() => onChange(id, (set) => ({ reps: set.reps + repsIncrement }))} />
            <NumericStepper variant="table" label={`Carico in kg serie ${index + 1}`} value={weightKg} decimal disabled={disabled}
              onCommit={(weight) => onChange(id, () => ({ weightKg: weight }))}
              onMinus={() => onChange(id, (set) => ({ weightKg: Math.max(0, Math.round(((set.weightKg ?? 0) - weightIncrement) * 100) / 100) }))}
              onPlus={() => onChange(id, (set) => ({ weightKg: Math.round(((set.weightKg ?? 0) + weightIncrement) * 100) / 100 }))} />
            {editing ? (
              <button type="button" disabled={disabled || sets.length === 1} aria-label={`Rimuovi serie ${index + 1}`}
                onClick={() => completed
                  ? setPendingRemoval({ id, label: `serie ${index + 1}` })
                  : void onRemove(id)}
                className="grid size-11 place-items-center rounded-control text-danger focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40">
                <Trash2 size={18} aria-hidden="true" />
              </button>
            ) : (
              <button type="button" disabled={disabled} aria-pressed={completed} aria-label={`Serie ${index + 1} completata`}
                onClick={() => onChange(id, (set) => ({ completed: !set.completed }))}
                className="grid size-11 place-items-center rounded-control focus-visible:outline-2 focus-visible:outline-primary">
                <span className={`grid size-6 place-items-center rounded-md border ${completed ? "border-primary bg-primary text-app-bg" : "border-text-secondary/60 bg-surface"}`}>
                  {completed && <Check size={16} aria-hidden="true" />}
                </span>
              </button>
            )}
          </li>
        ))}
      </ol>
      <Button variant="ghost" className="w-full py-2" disabled={disabled} onClick={onAdd}>
        <Plus size={16} aria-hidden="true" /> Aggiungi serie
      </Button>
      <ConfirmationSheet open={Boolean(pendingRemoval)} variant="destructive" icon={Trash2}
        title={`Eliminare la ${pendingRemoval?.label ?? "serie"} completata?`}
        description="La serie verrà rimossa dai risultati registrati in questa sessione."
        confirmLabel="Elimina serie" confirmBusyLabel="Eliminazione…" cancelLabel="Annulla"
        busy={removing} error={removeError} onCancel={() => { if (!removing) { setPendingRemoval(undefined); setRemoveError(undefined); } }}
        onConfirm={confirmRemoval} />
    </section>
  );
}
