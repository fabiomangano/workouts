import { v4 as uuidv4 } from "uuid";
import type { Exercise, ExerciseConfigurationRecord, SessionExerciseRecord } from "../db/entities";
import {
  requiredExecutionSides, sameSetTarget, validateSetIds,
  type ExecutionScope, type ExecutionSide, type PlannedSet, type SessionLogicalSet, type SessionSetExecution, type SetTarget,
} from "../domain/exercises";
import { sessionExerciseRecordSchema } from "../schemas/session";

function onlyMatch<T>(items: readonly T[], test: (item: T) => boolean): T | undefined {
  const matches = items.filter(test);
  return matches.length === 1 ? matches[0] : undefined;
}

function sameScope(left: ExecutionScope, right: ExecutionScope): boolean {
  return left.laterality === right.laterality
    && (left.laterality !== "unilateral" || (right.laterality === "unilateral" && left.sides === right.sides));
}

function carriedTarget(
  previous: SessionExerciseRecord | undefined, setId: string, programmedTarget: SetTarget, side: ExecutionSide,
): SetTarget {
  if (previous?.programmed.source !== "plan") return programmedTarget;
  const priorTarget = onlyMatch<PlannedSet>(previous.programmed.sets, (set) => set.id === setId)?.target;
  if (!priorTarget || !sameSetTarget(priorTarget, programmedTarget)) return programmedTarget;

  const set = onlyMatch<SessionLogicalSet>(previous.sets, (candidate) => candidate.plannedSetId === setId);
  const execution = set && onlyMatch<SessionSetExecution>(set.executions, (candidate) => candidate.side === side);
  if (execution?.result.status !== "completed") return programmedTarget;

  const actual = execution.result.actual;
  if (actual.mode !== programmedTarget.mode) return programmedTarget;
  if (actual.mode === "reps" || actual.mode === "reps_weight") return actual;

  const selected = execution.sessionTarget;
  if (actual.mode === "duration" && selected.source === "selected" && selected.target.mode === "duration") {
    return selected.target;
  }
  if (actual.mode === "duration_weight" && programmedTarget.mode === "duration_weight") {
    const durationSeconds = selected.source === "selected" && selected.target.mode === "duration_weight"
      ? selected.target.durationSeconds : programmedTarget.durationSeconds;
    return { mode: "duration_weight", durationSeconds, weightKg: actual.weightKg };
  }
  return programmedTarget;
}

export function createSessionSnapshot(
  sessionId: string, configuration: ExerciseConfigurationRecord, exercise: Pick<Exercise, "id" | "type" | "name" | "equipment">,
  previousExercises: readonly SessionExerciseRecord[],
): SessionExerciseRecord {
  validateSetIds(configuration.sets);
  const match = onlyMatch(previousExercises, ({ programmed }) =>
    programmed.source === "plan" && programmed.configurationId === configuration.id,
  );
  const previous = match?.exerciseId === configuration.exerciseId && match.trackingMode === configuration.trackingMode
    && sameScope(match.scope, configuration.scope) ? match : undefined;
  const sides = requiredExecutionSides(configuration.scope);

  return sessionExerciseRecordSchema.parse({
    id: uuidv4(),
    sessionId,
    exerciseId: exercise.id,
    exerciseType: exercise.type,
    exerciseName: exercise.name,
    equipment: exercise.equipment,
    notes: configuration.notes,
    order: configuration.order,
    trackingMode: configuration.trackingMode,
    scope: configuration.scope,
    restSeconds: configuration.restSeconds,
    programmed: {
      source: "plan",
      configurationId: configuration.id,
      configurationUpdatedAt: configuration.updatedAt,
      restSeconds: configuration.restSeconds,
      sets: configuration.sets,
    },
    sets: configuration.sets.map(({ id, target }) => ({
      id: uuidv4(),
      plannedSetId: id,
      executions: sides.map((side) => ({
        side,
        sessionTarget: { source: "selected", target: carriedTarget(previous, id, target, side) },
        result: { status: "pending", draft: null },
      })),
    })),
  });
}
