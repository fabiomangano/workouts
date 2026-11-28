import { setTargetsByMode, type SessionLogicalSet, type SessionSetExecution } from "../domain/exercises";
import type {
  ExerciseConfiguration, ExerciseConfigurationRecord, ExerciseRecord, ExerciseSet,
  LegacyExerciseRecord, SessionExercise, SessionExerciseRecord, SessionSet,
} from "./entities";

export function normalizeLegacyExercise(record: LegacyExerciseRecord): ExerciseRecord {
  return { ...record, defaultTrackingMode: "reps_weight", defaultLaterality: "none" };
}

function repsWeight({ reps, weightKg }: ExerciseSet) {
  return setTargetsByMode.reps_weight.parse({ mode: "reps_weight", reps, weightKg });
}

export function normalizeLegacyConfiguration(record: ExerciseConfiguration): ExerciseConfigurationRecord & { trackingMode: "reps_weight" } {
  return {
    ...record,
    trackingMode: "reps_weight",
    scope: { laterality: "none" },
    sets: record.sets.map((set) => ({ id: set.id, target: repsWeight(set) })),
  };
}

function encodeSessionSet(set: SessionSet, sessionTarget: SessionSetExecution<"reps_weight">["sessionTarget"]): SessionLogicalSet<"reps_weight"> {
  if (typeof set.completed !== "boolean") throw new Error("Invalid legacy set completion");
  const value = repsWeight(set);
  return {
    id: set.id,
    executions: [{
      side: "single",
      sessionTarget,
      result: set.completed ? { status: "completed", actual: value } : { status: "pending", draft: value },
    }],
  };
}

export function normalizeLegacySessionExercise(record: SessionExercise): SessionExerciseRecord & { trackingMode: "reps_weight" } {
  return {
    ...record,
    exerciseType: null,
    trackingMode: "reps_weight",
    scope: { laterality: "none" },
    programmed: { source: "legacy_unknown" },
    sets: record.sets.map((set) => encodeSessionSet(set, { source: "legacy_unknown" })),
  };
}

type RepsWeightSessionExercise = Extract<SessionExerciseRecord, { trackingMode: "reps_weight" }>;

export function requireSingleRepsWeight<T extends ExerciseConfigurationRecord | SessionExerciseRecord>(
  record: T,
): Extract<T, { trackingMode: "reps_weight" }> {
  if (record.trackingMode !== "reps_weight" || record.scope.laterality === "unilateral") {
    throw new Error("Questa modalità di esecuzione richiede una versione più recente di Workouts.");
  }
  return record as Extract<T, { trackingMode: "reps_weight" }>;
}

export function readLegacyConfiguration(record: ExerciseConfigurationRecord): ExerciseConfiguration {
  const { trackingMode, scope, sets, ...fields } = record;
  return {
    ...fields,
    sets: trackingMode === "reps_weight" && scope.laterality !== "unilateral"
      ? sets.map(({ id, target: { reps, weightKg } }) => ({ id, reps, weightKg }))
      : [],
  };
}

function readLegacySet({ id, executions }: SessionLogicalSet<"reps_weight">): SessionSet | undefined {
  const [{ result, sessionTarget }] = executions;
  const value = result.status === "completed" ? result.actual : result.draft
    ?? (sessionTarget.source === "selected" ? sessionTarget.target : null);
  if (value) return { id, reps: value.reps, weightKg: value.weightKg, completed: result.status === "completed" };
}

export function readLegacySessionExercise(record: SessionExerciseRecord): SessionExercise {
  const { id, sessionId, exerciseId, exerciseName, order, restSeconds, notes, sessionNotes, equipment, trackingMode, scope, sets } = record;
  return {
    id, sessionId, exerciseId, exerciseName, order, restSeconds, notes, sessionNotes, equipment,
    sets: trackingMode === "reps_weight" && scope.laterality !== "unilateral"
      ? sets.map(readLegacySet).filter((set) => set !== undefined)
      : [],
  };
}

export function writeLegacySessionSets(record: RepsWeightSessionExercise, sets: SessionSet[]): RepsWeightSessionExercise {
  const previous = new Map(record.sets.map((set) => [set.id, set]));
  return {
    ...record,
    sets: sets.map((set) => {
      const before = previous.get(set.id);
      if (before) {
        const displayed = readLegacySet(before);
        if (displayed && displayed.completed === set.completed && displayed.reps === set.reps && displayed.weightKg === set.weightKg) {
          return before;
        }
      }
      return {
        ...before,
        ...encodeSessionSet(set, before?.executions[0].sessionTarget ?? { source: "selected", target: repsWeight(set) }),
      };
    }),
  };
}
