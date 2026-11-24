import { useId, useState } from "react";
import { ChevronDown, Dumbbell, Minus, Plus, ArrowUp, ArrowDown, Trash2 } from "lucide-react";
import type { AppSettings } from "../../db";
import { newSet, type DraftExercise } from "./draft";
import { planFieldClass, planSecondaryClass, workoutRowClass } from "../../components/shared/workout-plan-styles";
import { useExerciseImage } from "../../hooks/useExerciseImage";

function Counter({ label, value, minimum = 0, maximum, decimal, onCommit, onMinus, onPlus }: {
  label: string;
  value: number | null;
  minimum?: number;
  maximum?: number;
  decimal?: boolean;
  onCommit: (value: number | null) => void;
  onMinus: () => void;
  onPlus: () => void;
}) {
  const id = useId();
  const [editing, setEditing] = useState<string>();
  const [error, setError] = useState(false);

  function commit(text: string) {
    setEditing(undefined);
    const cleaned = text.trim().replace(",", ".");
    if (decimal && cleaned === "") {
      onCommit(null);
      setError(false);
      return;
    }
    const result = Number(cleaned);
    const valid = (decimal ? /^(?:\d+\.?\d*|\.\d+)$/.test(cleaned) : /^\d+$/.test(cleaned)) &&
      (decimal ? Number.isFinite(result) : Number.isSafeInteger(result)) &&
      result >= minimum && (maximum === undefined || result <= maximum);
    setError(!valid);
    if (valid && result !== value) onCommit(result);
  }

  const stepButton = "flex min-h-11 min-w-0 items-center justify-center bg-surface-elevated disabled:opacity-40 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-primary";
  return (
    <div className="min-w-0 space-y-1">
      <label htmlFor={id} className="block text-xs font-medium">{label}</label>
      <div className="grid grid-cols-[minmax(2.75rem,auto)_minmax(0,1fr)_minmax(2.75rem,auto)] divide-x divide-border-subtle rounded-control border border-border-subtle">
        <button type="button" aria-label={`Diminuisci ${label.toLowerCase()}`} disabled={value === null || (!decimal && value <= minimum)}
          onClick={() => { setError(false); onMinus(); }} className={`${stepButton} rounded-l-control`}><Minus size={16} aria-hidden="true" /></button>
        <input id={id} type="text" inputMode={decimal ? "decimal" : "numeric"}
          value={editing ?? (value === null ? "" : String(value).replace(".", ","))}
          placeholder={decimal ? "—" : undefined} aria-invalid={error || undefined} aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => { setEditing(event.currentTarget.value); setError(false); }}
          onBlur={(event) => { if (editing !== undefined) commit(event.currentTarget.value); }}
          onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
          className="min-w-0 bg-app-bg text-center text-base tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-primary" />
        <button type="button" aria-label={`Aumenta ${label.toLowerCase()}`} disabled={maximum !== undefined && value !== null && value >= maximum}
          onClick={() => { setError(false); onPlus(); }} className={`${stepButton} rounded-r-control`}><Plus size={16} aria-hidden="true" /></button>
      </div>
      {error && <p id={`${id}-error`} role="alert" className="text-xs text-danger">Valore non valido{maximum ? ` (${minimum}–${maximum})` : ""}.</p>}
    </div>
  );
}

const control = "flex size-11 shrink-0 items-center justify-center rounded-control bg-surface-elevated text-text-primary disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-primary";

function ExerciseCard({ item, settings, expanded, onExpand, onChange, onRemove, onUp, onDown }: {
  item: DraftExercise;
  settings: AppSettings;
  expanded: boolean;
  onExpand: () => void;
  onChange: (value: DraftExercise) => void;
  onRemove: () => void;
  onUp?: () => void;
  onDown?: () => void;
}) {
  const image = useExerciseImage(item.exercise.imageId);
  const [advanced, setAdvanced] = useState(false);
  const [showNotes, setShowNotes] = useState(Boolean(item.notes));
  const first = item.sets[0];
  const uniform = item.sets.every((set) => set.reps === first.reps && set.weightKg === first.weightKg);
  const reps = uniform ? `${first.reps} rip.` : `${item.sets.map((set) => set.reps).join("/")} rip.`;
  const weights = [...new Set(item.sets.flatMap((set) => set.weightKg === null ? [] : [set.weightKg]))];
  const panelId = `configure-${item.exercise.id}`;

  function applyToSets(values: { reps?: number; weightKg?: number | null }) {
    onChange({ ...item, sets: item.sets.map((set) => ({ ...set, ...values })) });
  }

  function changeSetCount(count: number) {
    onChange({
      ...item,
      sets: count <= item.sets.length ? item.sets.slice(0, count)
        : [...item.sets, ...Array.from({ length: count - item.sets.length }, () => newSet(first.reps, first.weightKg))],
    });
  }

  return (
    <article className="rounded-card border border-border-subtle bg-surface">
      <button type="button" aria-expanded={expanded} aria-controls={panelId} onClick={onExpand}
        className={`${workoutRowClass} w-full`}>
        <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-control bg-surface-elevated text-primary">
          {image ? <img src={image} alt="" className="size-full object-cover" /> : <Dumbbell size={18} aria-hidden="true" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold">{item.exercise.name}</span>
          <span className="block text-xs text-text-secondary">
            {item.sets.length} serie · {reps}{weights.length > 0 && ` · ${weights.join("/")} kg`} · {item.restSeconds} s
          </span>
        </span>
        <ChevronDown size={18} aria-hidden="true" className={expanded ? "rotate-180 text-primary" : ""} />
      </button>
      {expanded && (
        <div id={panelId} className="space-y-3 px-3 pb-3">
          <div className="grid grid-cols-2 gap-3">
            <Counter label="Serie" value={item.sets.length} minimum={1} maximum={999}
              onCommit={(count) => { if (count !== null) changeSetCount(count); }}
              onMinus={() => changeSetCount(item.sets.length - 1)}
              onPlus={() => changeSetCount(item.sets.length + 1)} />
            <Counter label="Ripetizioni" value={first.reps}
              onCommit={(reps) => { if (reps !== null) applyToSets({ reps }); }}
              onMinus={() => applyToSets({ reps: Math.max(0, first.reps - settings.repsIncrement) })}
              onPlus={() => applyToSets({ reps: first.reps + settings.repsIncrement })} />
            <Counter label="Carico (kg)" value={first.weightKg} decimal
              onCommit={(weightKg) => applyToSets({ weightKg })}
              onMinus={() => applyToSets({ weightKg: (first.weightKg ?? 0) <= settings.weightIncrementKg ? null : (first.weightKg ?? 0) - settings.weightIncrementKg })}
              onPlus={() => applyToSets({ weightKg: (first.weightKg ?? 0) + settings.weightIncrementKg })} />
            <Counter label="Recupero (s)" value={item.restSeconds}
              onCommit={(restSeconds) => { if (restSeconds !== null) onChange({ ...item, restSeconds }); }}
              onMinus={() => onChange({ ...item, restSeconds: Math.max(0, item.restSeconds - settings.restIncrementSeconds) })}
              onPlus={() => onChange({ ...item, restSeconds: item.restSeconds + settings.restIncrementSeconds })} />
          </div>
          <div className="flex flex-wrap border-t border-border-subtle pt-1">
            <button type="button" className={planSecondaryClass} aria-expanded={advanced} onClick={() => setAdvanced(!advanced)}>Personalizza serie</button>
            <button type="button" className={planSecondaryClass} aria-expanded={showNotes} onClick={() => setShowNotes(!showNotes)}>{item.notes ? "Note" : "Aggiungi note"}</button>
          </div>
          {advanced && (
            <div className="space-y-2">
              {item.sets.map((set, index) => (
                <fieldset key={set.id} className="grid grid-cols-2 gap-2">
                  <legend className="text-xs font-semibold">Serie {index + 1}</legend>
                  <label className="text-xs">Ripetizioni
                    <input className={planFieldClass} aria-label={`Ripetizioni serie ${index + 1}`} inputMode="numeric" type="number" min={0} step={1} value={set.reps}
                      onChange={(event) => {
                        const reps = event.currentTarget.valueAsNumber;
                        if (Number.isInteger(reps) && reps >= 0) onChange({ ...item, sets: item.sets.map((row) => row.id === set.id ? { ...row, reps } : row) });
                      }} />
                  </label>
                  <label className="text-xs">Carico (kg)
                    <input className={planFieldClass} aria-label={`Carico serie ${index + 1}`} inputMode="decimal" type="number" min={0} step="any" value={set.weightKg ?? ""}
                      onChange={(event) => {
                        const weightKg = event.currentTarget.value === "" ? null : event.currentTarget.valueAsNumber;
                        if (weightKg === null || Number.isFinite(weightKg) && weightKg >= 0) onChange({ ...item, sets: item.sets.map((row) => row.id === set.id ? { ...row, weightKg } : row) });
                      }} />
                  </label>
                </fieldset>
              ))}
            </div>
          )}
          {showNotes && <label className="block text-xs">Note<textarea className={planFieldClass} rows={2} value={item.notes} onChange={(event) => onChange({ ...item, notes: event.target.value })} /></label>}
          <div className="flex items-center gap-2 border-t border-border-subtle pt-2">
            <button type="button" className={control} disabled={!onUp} aria-label={`Sposta su ${item.exercise.name}`} onClick={onUp}><ArrowUp size={18} /></button>
            <button type="button" className={control} disabled={!onDown} aria-label={`Sposta giù ${item.exercise.name}`} onClick={onDown}><ArrowDown size={18} /></button>
            <button type="button" className={`${control} ml-auto text-danger`} aria-label={`Rimuovi ${item.exercise.name}`} onClick={onRemove}><Trash2 size={18} /></button>
          </div>
        </div>
      )}
    </article>
  );
}

export function ExerciseConfigurationStep({ exercises, settings, onChange, onAdd }: {
  exercises: DraftExercise[];
  settings: AppSettings;
  onChange: (value: DraftExercise[]) => void;
  onAdd: () => void;
}) {
  const [openId, setOpenId] = useState<string>();
  function move(index: number, target: number) {
    const next = [...exercises];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }
  return (
    <div className="space-y-3">
      {exercises.map((item, index) => {
        const id = item.exercise.id;
        return <ExerciseCard key={id} item={item} settings={settings} expanded={id === openId}
          onExpand={() => setOpenId(id === openId ? undefined : id)}
          onChange={(value) => onChange(exercises.map((row) => row.exercise.id === id ? value : row))}
          onRemove={() => onChange(exercises.filter((row) => row.exercise.id !== id))}
          onUp={index > 0 ? () => move(index, index - 1) : undefined}
          onDown={index < exercises.length - 1 ? () => move(index, index + 1) : undefined} />;
      })}
      <button className={planSecondaryClass} type="button" onClick={onAdd}><Plus size={18} className="mr-2" aria-hidden="true" />Aggiungi esercizi</button>
    </div>
  );
}
