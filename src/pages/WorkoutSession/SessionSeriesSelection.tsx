import { useLayoutEffect, useRef } from "react";
import { Check } from "lucide-react";
import type { SessionExerciseRecord } from "../../db";
import { isLogicalSetComplete, type ExecutionSide, type SessionLogicalSet } from "../../domain/exercises";
import { formatExecutionScope } from "../../utils/format-exercise-sets";
import { sideLabels } from "./session-controls";

export function SessionSeriesPicker({ exercise, selectedId, onSelect }: {
  exercise: SessionExerciseRecord;
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const selectedButton = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const list = strip.current;
    const item = selectedButton.current;
    if (!list || !item) return;
    const left = item.offsetLeft;
    const right = left + item.offsetWidth;
    if (left < list.scrollLeft) list.scrollLeft = left;
    else if (right > list.scrollLeft + list.clientWidth) list.scrollLeft = right - list.clientWidth;
  }, [selectedId]);

  return (
    <div ref={strip} role="group" aria-label="Seleziona serie" data-session-no-swipe
      className="relative flex min-w-0 snap-x gap-1 overflow-x-auto overscroll-x-contain">
      {exercise.sets.map((set, index) => {
        const selected = set.id === selectedId;
        const done = isLogicalSetComplete(exercise.scope, set);
        return (
          <button key={set.id} type="button" aria-pressed={selected}
            aria-label={`Seleziona serie ${index + 1}${done ? ", completata" : ""}`} onClick={() => onSelect(set.id)}
            className="grid size-11 shrink-0 snap-start place-items-center rounded-control focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
            ref={selected ? selectedButton : undefined}>
            <span className={`flex size-8 items-center justify-center gap-0.5 rounded-full border text-sm tabular-nums ${selected
              ? "border-primary bg-primary text-app-bg"
              : done ? "border-primary/45 bg-surface text-primary" : "border-border-subtle bg-surface-elevated text-text-secondary"}`}>
              {index + 1}{done && <Check size={11} aria-hidden="true" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function SessionSidePicker({ exercise, set, side, onSelect }: {
  exercise: SessionExerciseRecord;
  set: SessionLogicalSet;
  side: ExecutionSide;
  onSelect: (side: ExecutionSide) => void;
}) {
  if (exercise.scope.laterality !== "unilateral") return null;
  if (exercise.scope.sides !== "both") return <p className="text-sm text-text-secondary">{formatExecutionScope(exercise.scope)}</p>;
  return (
    <div role="group" aria-label="Lato della serie" data-session-no-swipe
      className="grid grid-cols-2 gap-1 rounded-control bg-surface p-1">
      {set.executions.map((execution) => {
        if (execution.side === "single") return null;
        const label = sideLabels[execution.side];
        const done = execution.result.status === "completed";
        const selected = execution.side === side;
        return <button key={execution.side} type="button" aria-pressed={selected} onClick={() => onSelect(execution.side)}
          aria-label={done ? `${label}, completata` : label}
          className={`flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-control px-1 text-sm focus-visible:outline-2 focus-visible:outline-primary ${selected
            ? "bg-surface-elevated font-semibold text-primary" : "text-text-secondary"}`}>
          {label}{done && <Check size={16} aria-hidden="true" className="text-primary" />}
        </button>;
      })}
    </div>
  );
}
