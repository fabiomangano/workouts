import type { SessionExerciseRecord, SessionSet } from "../db/entities";
import {
  actualPerformanceByMode, draftPerformanceByMode, setTargetsByMode, validateSetIds,
  type ActualPerformance, type DraftPerformance, type ExecutionSide, type SessionSetExecution, type SetTarget,
} from "../domain/exercises";

export type SessionExecutionChange =
  | { kind: "target"; target: SetTarget }
  | { kind: "draft"; draft: DraftPerformance | null }
  | { kind: "complete"; actual?: ActualPerformance }
  | { kind: "correct"; actual: ActualPerformance }
  | { kind: "reopen" };

export function validateLegacySessionSets(sets: readonly SessionSet[]): void {
  validateSetIds(sets);
  for (const { reps, weightKg, completed } of sets) {
    if (typeof completed !== "boolean") throw new Error("Stato della serie non valido.");
    setTargetsByMode.reps_weight.parse({ mode: "reps_weight", reps, weightKg });
  }
}

export function changeExecution(
  mode: SessionExerciseRecord["trackingMode"], execution: SessionSetExecution, change: SessionExecutionChange,
) {
  const { sessionTarget, result } = execution;
  switch (change.kind) {
    case "target":
      if (result.status === "completed") throw new Error("Riapri l’esecuzione prima di modificare il target.");
      return { ...execution, sessionTarget: { source: "selected", target: setTargetsByMode[mode].parse(change.target) } };
    case "draft":
      if (result.status === "completed") throw new Error("Riapri l’esecuzione prima di modificare la bozza.");
      return { ...execution, result: {
        status: "pending", draft: change.draft === null ? null : draftPerformanceByMode[mode].parse(change.draft),
      } };
    case "complete": {
      const recorded = result.status === "completed" ? result.actual : result.draft;
      const defaultActual = (mode === "reps" || mode === "reps_weight") && sessionTarget.source === "selected"
        ? sessionTarget.target : undefined;
      const actual = actualPerformanceByMode[mode].safeParse(change.actual ?? recorded ?? defaultActual);
      if (!actual.success) throw new Error("Inserisci una prestazione effettiva valida prima di confermare.");
      return { ...execution, result: { status: "completed", actual: actual.data } };
    }
    case "correct":
      if (result.status !== "completed") throw new Error("Conferma l’esecuzione prima di correggere la prestazione.");
      return { ...execution, result: { status: "completed", actual: actualPerformanceByMode[mode].parse(change.actual) } };
    case "reopen":
      return result.status === "completed" ? { ...execution, result: { status: "pending", draft: result.actual } } : execution;
  }
}

export function updateSetExecution(record: SessionExerciseRecord, setId: string, side: ExecutionSide, change: SessionExecutionChange) {
  const set = record.sets.find(({ id }) => id === setId);
  if (!set || !set.executions.some((execution) => execution.side === side)) {
    throw new Error("Serie o lato non trovato.");
  }
  return {
    ...record,
    sets: record.sets.map((item) => item.id !== setId ? item : {
      ...item,
      executions: item.executions.map((execution) => execution.side === side ? changeExecution(record.trackingMode, execution, change) : execution),
    }),
  };
}
