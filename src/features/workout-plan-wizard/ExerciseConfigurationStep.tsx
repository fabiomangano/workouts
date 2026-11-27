import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { ChevronDown, Dumbbell, GripVertical, Plus, Trash2 } from "lucide-react";
import type { AppSettings, ExerciseSet } from "../../db";
import { newSet, type DraftExercise } from "./draft";
import { planFieldClass, planSecondaryClass, workoutRowClass } from "../../components/shared/workout-plan-styles";
import { NumericStepper, NumericValueInput, numericInputClass } from "../../components/shared/NumericStepper";
import { useExerciseImage } from "../../hooks/useExerciseImage";
import { useExerciseReorder } from "./useExerciseReorder";
import { ExerciseRemovalNotice } from "./ExerciseEditorControls";

const iconButton = "flex size-11 shrink-0 items-center justify-center rounded-control text-text-secondary focus-visible:outline-2 focus-visible:outline-primary";

function ExerciseCard({ item, settings, expanded, onExpand, onChange, onRemove, reorderHandle }: {
  item: DraftExercise;
  settings: AppSettings;
  expanded: boolean;
  onExpand: () => void;
  onChange: (value: DraftExercise) => void;
  onRemove: () => void;
  reorderHandle?: ReactNode;
}) {
  const image = useExerciseImage(item.exercise.imageId);
  const first = item.sets[0];
  const uniform = item.sets.every((set) => set.reps === first.reps && set.weightKg === first.weightKg);
  const [advanced, setAdvanced] = useState(!uniform);
  const [panel, setPanel] = useState<"sets" | "notes" | null>(!uniform ? "sets" : item.notes.trim() ? "notes" : null);
  const [undoSets, setUndoSets] = useState<ExerciseSet[]>();
  const personalized = advanced || !uniform;
  const reps = uniform ? `${first.reps} rip.` : `${item.sets.map((set) => set.reps).join("/")} rip.`;
  const weights = [...new Set(item.sets.flatMap((set) => set.weightKg === null ? [] : [set.weightKg]))];
  const panelId = `configure-${item.exercise.id}`;

  function applyToSets(values: { reps?: number; weightKg?: number | null }) {
    setUndoSets(undefined);
    onChange({ ...item, sets: item.sets.map((set) => ({ ...set, ...values })) });
  }

  function changeSetCount(count: number) {
    setUndoSets(undefined);
    onChange({
      ...item,
      sets: count <= item.sets.length ? item.sets.slice(0, count)
        : [...item.sets, ...Array.from({ length: count - item.sets.length }, () => newSet(first.reps, first.weightKg))],
    });
  }

  function editSet(id: string, changes: Partial<Pick<ExerciseSet, "reps" | "weightKg">>) {
    setUndoSets(undefined);
    onChange({ ...item, sets: item.sets.map((set) => set.id === id ? { ...set, ...changes } : set) });
  }

  function makeUniform() {
    if (!uniform) {
      setUndoSets(item.sets.map((set) => ({ ...set })));
      onChange({ ...item, sets: item.sets.map((set) => ({ ...set, reps: first.reps, weightKg: first.weightKg })) });
    }
    setAdvanced(false);
    setPanel(null);
  }

  useEffect(() => {
    if (!undoSets) return;
    const timeout = window.setTimeout(() => setUndoSets(undefined), 6000);
    return () => window.clearTimeout(timeout);
  }, [undoSets]);

  const row = (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-control bg-surface-elevated text-text-primary">
        {image ? <img src={image} alt="" className="size-full object-cover" /> : <Dumbbell size={18} aria-hidden="true" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold">{item.exercise.name}</span>
        {item.exercise.isArchived && <span className="block text-xs text-text-secondary">Non più nel catalogo</span>}
        <span className="block break-words text-xs text-text-secondary">
          {item.sets.length} serie · {reps}{weights.length > 0 && ` · ${weights.join("/")} kg`} · {item.restSeconds} s
        </span>
      </span>
    </>
  );

  return (
    <article className="rounded-card border border-border-subtle bg-surface">
      <div className="flex items-center pr-1">
        {reorderHandle ? (
          <div className={`${workoutRowClass} flex-1`}>{row}</div>
        ) : (
          <button type="button" aria-expanded={expanded} aria-controls={panelId} onClick={onExpand} className={`${workoutRowClass} flex-1`}>
            {row}
            <ChevronDown size={18} aria-hidden="true" className={expanded ? "rotate-180 text-primary" : "text-text-secondary"} />
          </button>
        )}
        {reorderHandle ?? (
          <button type="button" aria-label={`Rimuovi ${item.exercise.name}`} onClick={onRemove}
            className={`${iconButton} hover:text-danger`}>
            <Trash2 size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      {expanded && (
        <div id={panelId} className="space-y-3 px-3 pb-3">
          {undoSets && <ExerciseRemovalNotice message="Serie uniformate" onUndo={() => {
            onChange({ ...item, sets: undoSets.map((set) => ({ ...set })) });
            setUndoSets(undefined);
          }} />}
          <div className="grid grid-cols-2 gap-3">
            <NumericStepper label="Serie" value={item.sets.length} minimum={1} maximum={999} accentPlus
              onCommit={(count) => { if (count !== null) changeSetCount(count); }}
              onMinus={() => changeSetCount(item.sets.length - 1)}
              onPlus={() => changeSetCount(item.sets.length + 1)} />
            {personalized ? (
              <>
                <div><p className="text-xs font-medium">Ripetizioni</p><p className="py-2 text-sm text-text-secondary">Per serie</p></div>
                <div><p className="text-xs font-medium">Carico (kg)</p><p className="py-2 text-sm text-text-secondary">Per serie</p></div>
              </>
            ) : (
              <>
            <NumericStepper label="Ripetizioni" value={first.reps} accentPlus
              onCommit={(reps) => { if (reps !== null) applyToSets({ reps }); }}
              onMinus={() => applyToSets({ reps: Math.max(0, first.reps - settings.repsIncrement) })}
              onPlus={() => applyToSets({ reps: first.reps + settings.repsIncrement })} />
            <NumericStepper label="Carico (kg)" value={first.weightKg} decimal accentPlus
              onCommit={(weightKg) => applyToSets({ weightKg })}
              onMinus={() => applyToSets({ weightKg: (first.weightKg ?? 0) <= settings.weightIncrementKg ? null : (first.weightKg ?? 0) - settings.weightIncrementKg })}
              onPlus={() => applyToSets({ weightKg: (first.weightKg ?? 0) + settings.weightIncrementKg })} />
              </>
            )}
            <NumericStepper label="Recupero (s)" value={item.restSeconds} accentPlus
              onCommit={(restSeconds) => { if (restSeconds !== null) onChange({ ...item, restSeconds }); }}
              onMinus={() => onChange({ ...item, restSeconds: Math.max(0, item.restSeconds - settings.restIncrementSeconds) })}
              onPlus={() => onChange({ ...item, restSeconds: item.restSeconds + settings.restIncrementSeconds })} />
          </div>
          <div className="flex flex-wrap justify-between border-t border-border-subtle">
            <button type="button" className={planSecondaryClass} aria-expanded={panel === "sets"} onClick={() => {
              setAdvanced(true);
              setPanel(panel === "sets" ? null : "sets");
            }}>Personalizza serie</button>
            <button type="button" className={planSecondaryClass} aria-expanded={panel === "notes"} onClick={() => setPanel(panel === "notes" ? null : "notes")}>
              {item.notes.trim() ? "Modifica note" : "Aggiungi note"}
            </button>
          </div>
          {panel === "sets" && (
            <div>
            <table className="w-full table-fixed border-collapse text-center">
              <thead className="text-xs text-text-secondary">
                <tr><th scope="col" className="w-1/6 pb-2">Serie</th><th scope="col" className="pb-2">Ripetizioni</th><th scope="col" className="pb-2">Carico (kg)</th></tr>
              </thead>
              <tbody>
                {item.sets.map((set, index) => (
                  <tr key={set.id} className="border-t border-border-subtle">
                    <th scope="row" className="text-sm font-medium">{index + 1}</th>
                    <td className="p-1"><NumericValueInput label={`Ripetizioni serie ${index + 1}`} value={set.reps}
                      onCommit={(reps) => { if (reps !== null) editSet(set.id, { reps }); }}
                      className={`${numericInputClass} rounded-control bg-surface-elevated`} /></td>
                    <td className="p-1"><NumericValueInput label={`Carico serie ${index + 1}`} value={set.weightKg} decimal
                      onCommit={(weightKg) => editSet(set.id, { weightKg })}
                      className={`${numericInputClass} rounded-control bg-surface-elevated`} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button type="button" className={planSecondaryClass} onClick={makeUniform}>Usa serie uniformi</button>
            </div>
          )}
          {panel === "notes" && <label className="grid gap-2 text-xs">Note<textarea className={planFieldClass} rows={2} value={item.notes} onChange={(event) => onChange({ ...item, notes: event.target.value })} /></label>}
        </div>
      )}
    </article>
  );
}

export function ExerciseConfigurationStep({ exercises, settings, reordering, onChange, onAdd, onRemove }: {
  exercises: DraftExercise[];
  settings: AppSettings;
  reordering: boolean;
  onChange: (value: DraftExercise[]) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
}) {
  const [openId, setOpenId] = useState<string>();
  const { list, preview, handle, announcement } = useExerciseReorder(reordering, exercises.map((item) => item.exercise.id), (id, target) => {
    const index = exercises.findIndex((item) => item.exercise.id === id);
    if (index < 0) return;
    const next = [...exercises];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onChange(next);
  });

  return (
    <div className="space-y-3">
      {reordering && <p id="exercise-reorder-help" className="text-sm text-text-secondary">Trascina gli esercizi per modificare l’ordine di esecuzione.</p>}
      {reordering && <p id="exercise-reorder-keyboard" className="sr-only">Usa Freccia su o Freccia giù per spostare l’esercizio.</p>}
      <div ref={list} className="space-y-3">
        {exercises.map((item, index) => {
          const { id, name } = item.exercise;
          const dragging = preview?.from === index;
          let offset = 0;
          if (preview) {
            if (dragging) offset = preview.offset;
            else if (index > preview.from && index <= preview.target) offset = -preview.slotSize;
            else if (index < preview.from && index >= preview.target) offset = preview.slotSize;
          }
          return (
            <div key={id} data-reorder-dragging={dragging || undefined}
              onContextMenu={dragging ? (event) => event.preventDefault() : undefined}
              onDragStart={dragging ? (event) => event.preventDefault() : undefined}
              style={offset ? { transform: `translateY(${offset}px)` } : undefined}
              className={dragging ? "relative z-10 rounded-card shadow-lg ring-2 ring-primary" : reordering ? "motion-safe:transition-transform" : undefined}>
              <ExerciseCard item={item} settings={settings} expanded={!reordering && id === openId}
                onExpand={() => setOpenId(id === openId ? undefined : id)}
                onChange={(value) => onChange(exercises.map((row) => row.exercise.id === id ? value : row))}
                onRemove={() => { setOpenId(undefined); onRemove(index); }}
                reorderHandle={reordering ? (
                  <button type="button" data-reorder-handle className={`${iconButton} cursor-grab active:cursor-grabbing`}
                    onContextMenu={(event) => event.preventDefault()}
                    onDragStart={(event) => event.preventDefault()}
                    aria-label={`Sposta ${name}`} aria-describedby="exercise-reorder-help exercise-reorder-keyboard"
                    aria-keyshortcuts="ArrowUp ArrowDown Home End" {...handle(id, name)}>
                    <GripVertical size={20} aria-hidden="true" />
                  </button>
                ) : undefined} />
            </div>
          );
        })}
      </div>
      <p role="status" className="sr-only">{announcement}</p>
      {!reordering && <button className={`${planSecondaryClass} mx-auto flex`} type="button" onClick={onAdd}><Plus size={18} aria-hidden="true" />Aggiungi esercizi</button>}
    </div>
  );
}
