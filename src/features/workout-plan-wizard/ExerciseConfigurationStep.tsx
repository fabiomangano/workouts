import { useState } from "react";
import { GripVertical, Plus } from "lucide-react";
import type { AppSettings } from "../../db";
import type { DraftExercise } from "./draft";
import { planSecondaryClass } from "../../components/shared/workout-plan-styles";
import { useExerciseReorder } from "./useExerciseReorder";
import { ExerciseConfigurationCard } from "./ExerciseConfigurationCard";
import { configurationIconButton } from "./ExerciseConfigurationFields";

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
              <ExerciseConfigurationCard item={item} settings={settings} expanded={!reordering && id === openId}
                onExpand={() => setOpenId(id === openId ? undefined : id)}
                onChange={(value) => onChange(exercises.map((row) => row.exercise.id === id ? value : row))}
                onRemove={() => { setOpenId(undefined); onRemove(index); }}
                reorderHandle={reordering ? (
                  <button type="button" data-reorder-handle className={`${configurationIconButton} cursor-grab active:cursor-grabbing`}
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
