import { Check } from "lucide-react";
import type { SessionExerciseRecord } from "../../db";
import { requiredExecutionSides, type SessionSetExecution } from "../../domain/exercises";
import { EQUIPMENT_LABELS } from "../../constants/exercise";
import { fieldsByTrackingMode, formatExerciseDuration, formatExecutionScope, formatLoad } from "../../utils/format-exercise-sets";
import { sideLabels } from "../WorkoutSession/session-controls";

function ConfirmedMark() {
  return <><Check size={16} className="shrink-0 text-primary" aria-hidden="true" /><span className="sr-only">Confermata</span></>;
}

function DurationResult({ execution }: { execution?: SessionSetExecution }) {
  if (!execution || execution.result.status !== "completed") {
    return <span className="text-xs text-text-secondary">{execution ? "Non confermata" : "Dato non disponibile"}</span>;
  }
  const { actual } = execution.result;
  if (!("durationMs" in actual)) return <span className="text-xs text-text-secondary">Dato non disponibile</span>;
  return <span className="inline-flex flex-wrap items-center justify-center gap-1">
    {formatExerciseDuration(actual.durationMs / 1000)} <ConfirmedMark />
  </span>;
}

function WeightResult({ execution }: { execution?: SessionSetExecution }) {
  if (execution?.result.status !== "completed" || !("weightKg" in execution.result.actual)) return "—";
  const { weightKg } = execution.result.actual;
  if (weightKg !== null) return formatLoad(weightKg);
  return execution.sessionTarget.source === "legacy_unknown"
    ? <span className="text-xs text-text-secondary">Sconosciuto</span>
    : <span className="text-xs text-text-secondary">Non specificato</span>;
}

export function SessionExerciseResults({ exercise, id, open }: { exercise: SessionExerciseRecord; id: string; open: boolean }) {
  const { scope, sets, trackingMode } = exercise;
  const sides = requiredExecutionSides(scope);
  const timed = trackingMode === "duration" || trackingMode === "duration_weight";
  const weighted = fieldsByTrackingMode[trackingMode].some((field) => field === "weightKg");
  const legacy = exercise.programmed.source === "legacy_unknown"
    || sets.some(({ executions }) => executions.some(({ sessionTarget }) => sessionTarget.source === "legacy_unknown"));
  const compactSides = trackingMode === "duration" && scope.laterality === "unilateral" && scope.sides === "both";

  return (
    <div id={id} hidden={!open} className="space-y-2 border-t border-border-subtle px-3 py-2">
      {scope.laterality === "unilateral" && scope.sides !== "both" && <p className="text-xs text-text-secondary">{formatExecutionScope(scope)}</p>}
      {legacy && <p className="text-xs text-text-secondary">Target storico non disponibile</p>}
      {exercise.equipment && <p className="text-xs text-text-secondary">{EQUIPMENT_LABELS[exercise.equipment] ?? exercise.equipment}</p>}
      {compactSides ? (
        <table className="w-full table-fixed border-separate border-spacing-y-1 text-center text-sm tabular-nums">
          <colgroup><col className="w-11" /><col /><col /></colgroup>
          <thead className="text-xs text-text-secondary">
            <tr><th scope="col">Serie</th><th scope="col">Sinistra</th><th scope="col">Destra</th></tr>
          </thead>
          <tbody>
            {sets.map(({ id: setId, executions }, index) => (
              <tr key={setId}>
                <th scope="row" className="py-2 font-normal">{index + 1}</th>
                {sides.map((side) => <td key={side} className="px-0.5">
                  <span className="grid min-h-8 place-items-center rounded-md bg-surface-elevated px-1 py-1 wrap-anywhere">
                    <DurationResult execution={executions.find((item) => item.side === side)} />
                  </span>
                </td>)}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <table className="w-full table-fixed text-left text-sm tabular-nums">
          <thead className="text-xs text-text-secondary">
            <tr>
              <th scope="col" className="pr-1">Serie</th><th scope="col" className="pr-1 wrap-anywhere">{timed ? "Durata" : "Ripetizioni"}</th>
              {weighted && <th scope="col" className="pr-1">Carico</th>}<th scope="col" className="text-right">Stato</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {sets.flatMap((set, index) => sides.map((side) => {
              const execution = set.executions.find((item) => item.side === side);
              const result = execution?.result;
              const actual = result?.status === "completed" ? result.actual : null;
              const amount = actual && ("reps" in actual ? actual.reps : formatExerciseDuration(actual.durationMs / 1000));
              return (
                <tr key={`${set.id}/${side}`}>
                  <th scope="row" className="py-2 pr-1 text-xs font-normal wrap-anywhere">
                    {index + 1}{side !== "single" && scope.laterality === "unilateral" && scope.sides === "both" && ` · ${sideLabels[side]}`}
                  </th>
                  <td className="pr-1 wrap-anywhere">{amount ?? "—"}</td>
                  {weighted && <td className="pr-1 wrap-anywhere"><WeightResult execution={execution} /></td>}
                  <td className="text-right wrap-anywhere">
                    {actual ? <span className="inline-flex"><ConfirmedMark /></span> : (
                      <span className="text-xs text-text-secondary">{execution ? "Non confermata" : "Sconosciuta"}</span>
                    )}
                  </td>
                </tr>
              );
            }))}
          </tbody>
        </table>
      )}
      {exercise.sessionNotes && <div className="border-t border-border-subtle pt-2 text-sm">
        <p className="font-medium">Nota della sessione</p>
        <p className="whitespace-pre-wrap wrap-anywhere text-text-secondary">{exercise.sessionNotes}</p>
      </div>}
    </div>
  );
}
