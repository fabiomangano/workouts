import { useState } from "react";
import { Check, Pencil, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import type { AppSettings, SessionExerciseRecord } from "../../db";
import type { ExecutionSide } from "../../domain/exercises";
import { Button } from "../../components/shared/Button";
import { NumericStepper } from "../../components/shared/NumericStepper";
import { fieldsByTrackingMode, getTrackingFieldStep } from "../../utils/format-exercise-sets";
import { executionAddress, ignoreReportedError, repetitionValues, sideLabels, type SessionControls } from "./session-controls";
import { SessionSetRemoval } from "./SessionSetRemoval";
import { useSessionSetRemoval } from "./useSessionSetRemoval";

export function SessionExerciseSets({ exercise, selection, disabled, settings, controls, onConfirmed, restSetId }: {
  exercise: SessionExerciseRecord;
  selection?: { setId: string; side: ExecutionSide };
  disabled: boolean;
  settings: AppSettings;
  controls: SessionControls;
  restSetId?: string;
  onConfirmed: (updated: SessionExerciseRecord, setId: string, side: ExecutionSide) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [adjustingId, setAdjustingId] = useState<string>();
  const removal = useSessionSetRemoval((id) => controls.remove(exercise.id, id));
  const weighted = fieldsByTrackingMode[exercise.trackingMode].some((field) => field === "weightKg");
  const grid = weighted
    ? "grid grid-cols-[--spacing(5)_minmax(0,1fr)_minmax(0,1fr)_--spacing(11)] items-center gap-1.5"
    : "grid grid-cols-[--spacing(5)_minmax(0,1fr)_--spacing(11)] items-center gap-1.5";

  return (
    <section aria-labelledby="session-sets-title" className="@container border-y border-border-subtle/60">
      <div className="flex items-center justify-between">
        <h3 id="session-sets-title" className="text-base font-semibold">Serie</h3>
        {!disabled && (
          <Button variant="ghost" aria-pressed={editing} onClick={() => { setEditing(!editing); setAdjustingId(undefined); }}
            className={editing ? "" : "font-normal! text-text-secondary!"}>
            {editing ? "Fine" : <><Pencil size={14} aria-hidden="true" /> Modifica</>}
          </Button>
        )}
      </div>
      <div aria-hidden="true" className={`${grid} pb-2 text-center text-xs text-text-secondary`}>
        <span>#</span><span>Ripetizioni</span>{weighted && <span>Carico (kg)</span>}<span />
      </div>
      <ol className="divide-y divide-border-subtle/60 border-y border-border-subtle/60">
        {exercise.sets.map(({ id, executions }, index) => {
          if (selection && id !== selection.setId) return null;
          const execution = executions.find(({ side }) => side === (selection?.side ?? "single"));
          if (!execution) return null;
          const { side, result } = execution;
          const values = repetitionValues(execution);
          const completed = result.status === "completed";
          const address = executionAddress(exercise.id, id, side);
          const fields = values.mode === "reps_weight" ? ["reps", "weightKg"] as const : ["reps"] as const;
          const steppers = (expanded: boolean) => fields.map((field) => {
            const weight = field === "weightKg";
            const label = weight ? `Carico in kg serie ${index + 1}` : `Ripetizioni serie ${index + 1}`;
            const value = weight && "weightKg" in values ? values.weightKg : values.reps;
            function update(getValue: (value: number | null) => number | null) {
              ignoreReportedError(controls.change(address, (current) => {
                const currentValues = repetitionValues(current);
                const actual = field === "weightKg" && "weightKg" in currentValues
                  ? { ...currentValues, weightKg: getValue(currentValues.weightKg) }
                  : { ...currentValues, reps: getValue(currentValues.reps) ?? currentValues.reps };
                return current.result.status === "completed" ? { kind: "correct", actual } : { kind: "draft", draft: actual };
              }));
            }
            const step = (direction: number) => update((current) =>
              Math.max(0, Math.round(((current ?? 0) + direction * getTrackingFieldStep(field, settings)) * 100) / 100));
            return <NumericStepper key={field} variant={expanded ? undefined : "table"} label={expanded ? `Regola ${label.toLowerCase()}` : label}
              value={value} decimal={weight} disabled={disabled}
              onCommit={(next) => { if (weight || next !== null) update(() => next); }} onMinus={() => step(-1)} onPlus={() => step(1)} />;
          });
          return (
            <li key={id} aria-label={`Serie ${index + 1}`}>
              <div className={`${grid} py-1`}>
                <span className="text-center text-sm tabular-nums">{index + 1}</span>
                {steppers(false)}
                {editing ? (
                  <button type="button" disabled={disabled || exercise.sets.length === 1} aria-label={`Rimuovi serie ${index + 1}`}
                    onClick={() => removal.request({ id, index, hasTimer: id === restSetId, completed: executions.some(({ result }) => result.status === "completed") })}
                    className="grid size-11 place-items-center rounded-control text-danger focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40">
                    <Trash2 size={18} aria-hidden="true" />
                  </button>
                ) : (
                  <button type="button" disabled={disabled} aria-pressed={completed}
                    aria-label={side === "single" ? `Serie ${index + 1} completata` : `${sideLabels[side]}, serie ${index + 1} completata`}
                    onClick={() => {
                      if (completed) ignoreReportedError(controls.change(address, { kind: "reopen" }));
                      else controls.confirm(address, (updated) => onConfirmed(updated, id, side));
                    }}
                    className="grid size-11 place-items-center rounded-control focus-visible:outline-2 focus-visible:outline-primary">
                    <span className={`grid size-6 place-items-center rounded-md border ${completed ? "border-primary bg-primary text-app-bg" : "border-text-secondary/60 bg-surface"}`}>
                      {completed && <Check size={16} aria-hidden="true" />}
                    </span>
                  </button>
                )}
              </div>
              {editing && weighted && <div className="@min-[21.5rem]:hidden">
                <Button variant="ghost" className="font-normal! text-text-secondary!" aria-expanded={adjustingId === id}
                  onClick={() => setAdjustingId(adjustingId === id ? undefined : id)}>
                  <SlidersHorizontal size={16} aria-hidden="true" /> Regola serie {index + 1}
                </Button>
                {adjustingId === id && <div className="grid grid-cols-2 gap-2 pb-2">{steppers(true)}</div>}
              </div>}
            </li>
          );
        })}
      </ol>
      <Button variant="ghost" className="w-full py-2" disabled={disabled} onClick={() => controls.add(exercise.id)}>
        <Plus size={16} aria-hidden="true" /> Aggiungi serie
      </Button>
      <SessionSetRemoval removal={removal} />
    </section>
  );
}
