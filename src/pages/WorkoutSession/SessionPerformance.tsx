import type { AppSettings, SessionExerciseRecord } from "../../db";
import { isExecutionComplete, isLogicalSetComplete, type ExecutionSide } from "../../domain/exercises";
import { useSessionTimerRecord } from "../../hooks/useSessionTimer";
import { SessionExerciseSets } from "./SessionExerciseSets";
import { SessionSeriesPicker, SessionSidePicker } from "./SessionSeriesSelection";
import { SessionTimedSets } from "./SessionTimedSets";
import { executionAddress, type SessionControls, type SessionSelection } from "./session-controls";

export function SessionPerformance({ exercise, settings, controls, disabled, selection, onSelect }: {
  exercise: SessionExerciseRecord;
  settings: AppSettings;
  controls: SessionControls;
  disabled: boolean;
  selection?: SessionSelection;
  onSelect: (next: SessionSelection, previous?: SessionSelection) => void;
}) {
  const timer = useSessionTimerRecord(exercise.sessionId);
  const attached = timer?.kind === "exercise" && timer.sessionExerciseId === exercise.id ? timer : null;
  const timed = exercise.trackingMode === "duration" || exercise.trackingMode === "duration_weight";
  const unilateral = exercise.scope.laterality === "unilateral";
  const set = exercise.sets.find(({ id }) => id === selection?.setId) ?? exercise.sets.find(({ id }) => id === attached?.setId)
    ?? exercise.sets.find((item) => !isLogicalSetComplete(exercise.scope, item)) ?? exercise.sets[0];

  function onConfirmed(updated: SessionExerciseRecord, setId: string, side: ExecutionSide) {
    if (!timed && !unilateral) return;
    const saved = updated.sets.find(({ id }) => id === setId);
    const remainingSide = saved?.executions.find((item) => !isExecutionComplete(item));
    if (remainingSide) {
      onSelect({ setId, side: remainingSide.side }, { setId, side });
      return;
    }
    const nextSet = updated.sets.find((item) => !isLogicalSetComplete(updated.scope, item));
    if (!nextSet) return;
    const nextSide = nextSet.executions.find((item) => !isExecutionComplete(item)) ?? nextSet.executions[0];
    onSelect({ setId: nextSet.id, side: nextSide.side }, { setId, side });
  }

  if (!set) return <p className="text-sm text-text-secondary">Nessuna serie disponibile.</p>;
  const selectedSide = selection?.setId === set.id ? selection.side : attached?.setId === set.id ? attached.side : undefined;
  const execution = set.executions.find(({ side }) => side === selectedSide)
    ?? set.executions.find((item) => !isExecutionComplete(item)) ?? set.executions[0];
  const address = executionAddress(exercise.id, set.id, execution.side);

  return (
    <div className="space-y-2">
      {(timed || unilateral) && <SessionSeriesPicker exercise={exercise} selectedId={set.id} onSelect={(setId) => {
        const next = exercise.sets.find(({ id }) => id === setId);
        const nextSide = next?.executions.find((item) => !isExecutionComplete(item)) ?? next?.executions[0];
        if (nextSide) onSelect({ setId, side: nextSide.side });
      }} />}
      {unilateral && <SessionSidePicker exercise={exercise} set={set} side={execution.side} onSelect={(side) => onSelect({ setId: set.id, side })} />}
      {timed ? (
        <SessionTimedSets key={`${set.id}/${execution.side}`} exercise={exercise} execution={execution} address={address}
          settings={settings} controls={controls} disabled={disabled} onConfirmed={(updated) => onConfirmed(updated, set.id, execution.side)} />
      ) : (
        <SessionExerciseSets exercise={exercise} selection={unilateral ? { setId: set.id, side: execution.side } : undefined}
          settings={settings} controls={controls} disabled={disabled} onConfirmed={onConfirmed}
          restSetId={timer?.kind === "rest" && timer.sessionExerciseId === exercise.id ? timer.setId : undefined} />
      )}
    </div>
  );
}
