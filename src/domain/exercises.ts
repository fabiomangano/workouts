import { z } from "zod";

export const exerciseTypes = ["strength", "mobility", "stretching", "breathing"] as const;
export type ExerciseType = (typeof exerciseTypes)[number];
export const trackingModes = ["reps_weight", "reps", "duration", "duration_weight"] as const;
export const lateralities = ["none", "bilateral", "unilateral"] as const;

export const exerciseSides = ["left", "right"] as const;
export type ExerciseSide = (typeof exerciseSides)[number];
export type ExecutionSide = "single" | ExerciseSide;

export const executionScopeSchema = z.discriminatedUnion("laterality", [
  z.strictObject({ laterality: z.enum(["none", "bilateral"]) }),
  z.strictObject({
    laterality: z.literal("unilateral"),
    sides: z.enum(["both", ...exerciseSides]),
  }),
]);

export type ExecutionScope = z.infer<typeof executionScopeSchema>;
export type Laterality = ExecutionScope["laterality"];

const reps = z.int().nonnegative();
const durationSeconds = z.int().positive();
const weightKg = z.number().nonnegative().nullable();

export const setTargetsByMode = {
  reps_weight: z.strictObject({ mode: z.literal("reps_weight"), reps, weightKg }),
  reps: z.strictObject({ mode: z.literal("reps"), reps }),
  duration: z.strictObject({ mode: z.literal("duration"), durationSeconds }),
  duration_weight: z.strictObject({ mode: z.literal("duration_weight"), durationSeconds, weightKg }),
} satisfies Record<(typeof trackingModes)[number], z.ZodType>;

export const setTargetSchema = z.discriminatedUnion("mode", [
  setTargetsByMode.reps_weight, setTargetsByMode.reps, setTargetsByMode.duration, setTargetsByMode.duration_weight,
]);

const durationMs = z.int().nonnegative();
export const actualPerformanceByMode = {
  reps_weight: setTargetsByMode.reps_weight,
  reps: setTargetsByMode.reps,
  duration: z.strictObject({ mode: z.literal("duration"), durationMs }),
  duration_weight: z.strictObject({ mode: z.literal("duration_weight"), durationMs, weightKg }),
};

export const draftPerformanceByMode = {
  ...actualPerformanceByMode,
  duration: actualPerformanceByMode.duration.extend({ durationMs: durationMs.nullable() }),
  duration_weight: actualPerformanceByMode.duration_weight.extend({ durationMs: durationMs.nullable() }),
};

type ActualPerformances = { [Mode in keyof typeof actualPerformanceByMode]: z.infer<(typeof actualPerformanceByMode)[Mode]> };
type DraftPerformances = { [Mode in keyof typeof draftPerformanceByMode]: z.infer<(typeof draftPerformanceByMode)[Mode]> };

type Target = z.infer<typeof setTargetSchema>;
export type TrackingMode = Target["mode"];
export type SetTarget<Mode extends TrackingMode = TrackingMode> = Extract<Target, { mode: Mode }>;
export type ActualPerformance<Mode extends TrackingMode = TrackingMode> = ActualPerformances[Mode];
export type DraftPerformance<Mode extends TrackingMode = TrackingMode> = DraftPerformances[Mode];

export interface ExerciseDefaults {
  defaultTrackingMode: TrackingMode;
  defaultLaterality: Laterality;
}

export interface ExerciseCatalogProfile extends ExerciseDefaults {
  type: ExerciseType;
}

export const exerciseTypeDefaults: Readonly<Record<ExerciseType, Readonly<ExerciseDefaults>>> = {
  strength: { defaultTrackingMode: "reps_weight", defaultLaterality: "none" },
  mobility: { defaultTrackingMode: "reps", defaultLaterality: "none" },
  stretching: { defaultTrackingMode: "duration", defaultLaterality: "none" },
  breathing: { defaultTrackingMode: "duration", defaultLaterality: "none" },
};

export const DEFAULT_DURATION_SECONDS = 30;
export const DURATION_STEP_SECONDS = 5;

export function createDefaultSetTarget(mode: TrackingMode, defaultReps: number): SetTarget {
  switch (mode) {
    case "reps_weight":
      return { mode, reps: defaultReps, weightKg: null };
    case "reps":
      return { mode, reps: defaultReps };
    case "duration":
      return { mode, durationSeconds: DEFAULT_DURATION_SECONDS };
    case "duration_weight":
      return { mode, durationSeconds: DEFAULT_DURATION_SECONDS, weightKg: null };
  }
}

export function sameSetTarget(left: SetTarget, right: SetTarget): boolean {
  if (left.mode !== right.mode) return false;
  if ("reps" in left && (!("reps" in right) || left.reps !== right.reps)) return false;
  if ("durationSeconds" in left && (!("durationSeconds" in right) || left.durationSeconds !== right.durationSeconds)) return false;
  return !("weightKg" in left) || ("weightKg" in right && left.weightKg === right.weightKg);
}

export function validateRestSeconds(seconds: number): void {
  if (!Number.isSafeInteger(seconds) || seconds < 0) {
    throw new Error("Il recupero deve essere un numero intero non negativo.");
  }
}

export function validateSetIds(sets: readonly { id: string }[]): void {
  if (!sets.length) throw new Error("Serve almeno una serie.");
  if (sets.some(({ id }) => typeof id !== "string" || !id.trim()) || new Set(sets.map(({ id }) => id)).size !== sets.length) {
    throw new Error("Gli identificativi delle serie devono essere presenti e univoci.");
  }
}

export interface PlannedSet<Mode extends TrackingMode = TrackingMode> {
  readonly id: string;
  readonly target: Readonly<SetTarget<Mode>>;
}

type ExerciseConfigurationByMode = {
  [Mode in TrackingMode]: {
    trackingMode: Mode;
    scope: ExecutionScope;
    restSeconds: number;
    sets: readonly PlannedSet<Mode>[];
  };
};

export type ExerciseConfigurationProfile = ExerciseConfigurationByMode[TrackingMode];

export function validateConfigurationProfile(profile: ExerciseConfigurationProfile): void {
  executionScopeSchema.parse(profile.scope);
  validateRestSeconds(profile.restSeconds);
  validateSetIds(profile.sets);
  if (!trackingModes.includes(profile.trackingMode)) throw new Error("Modalità di esecuzione non valida.");
  const schema = setTargetsByMode[profile.trackingMode];
  for (const set of profile.sets) schema.parse(set.target);
}

export type SessionSetExecution<Mode extends TrackingMode = TrackingMode> = {
  [Tracking in Mode]: {
    side: ExecutionSide;
    sessionTarget: { source: "selected"; target: SetTarget<Tracking> } | { source: "legacy_unknown" };
    result:
      | { status: "pending"; draft: DraftPerformances[Tracking] | null }
      | { status: "completed"; actual: ActualPerformances[Tracking] };
  };
}[Mode];

export type SessionLogicalSet<Mode extends TrackingMode = TrackingMode> = {
  [Tracking in Mode]: {
    id: string;
    plannedSetId?: string;
    executions: readonly SessionSetExecution<Tracking>[];
  };
}[Mode];

type SessionExerciseByMode = {
  [Mode in TrackingMode]: {
    /** Legacy sessions did not record the exercise type. */
    exerciseType: ExerciseType | null;
    trackingMode: Mode;
    scope: ExecutionScope;
    programmed:
      | {
        readonly source: "plan";
        readonly configurationId: string;
        readonly configurationUpdatedAt: string;
        readonly restSeconds: number;
        readonly sets: readonly PlannedSet<Mode>[];
      }
      | { readonly source: "unplanned" }
      | { readonly source: "legacy_unknown" };
    restSeconds: number;
    sets: readonly SessionLogicalSet<Mode>[];
  };
};

export type SessionExerciseProfile = SessionExerciseByMode[TrackingMode];

export function requiredExecutionSides(scope: ExecutionScope): readonly ExecutionSide[] {
  if (scope.laterality !== "unilateral") return ["single"];
  if (scope.sides === "both") return ["left", "right"];
  return [scope.sides];
}

type ExecutionCompletion = Pick<SessionSetExecution, "side"> & { result: { status: "pending" | "completed" } };
type LogicalSetCompletion = { id: string; executions: readonly ExecutionCompletion[] };
type ExerciseCompletion = { scope: ExecutionScope; sets: readonly LogicalSetCompletion[] };

export function isExecutionComplete(execution: ExecutionCompletion): boolean {
  return execution.result.status === "completed";
}

export function isLogicalSetComplete(scope: ExecutionScope, set: LogicalSetCompletion): boolean {
  const sides = requiredExecutionSides(scope);

  return set.executions.length === sides.length && sides.every((side) =>
    set.executions.some((execution) => execution.side === side && isExecutionComplete(execution)),
  );
}

export function isExerciseComplete(exercise: ExerciseCompletion): boolean {
  return exercise.sets.length > 0 && exercise.sets.every((set) => isLogicalSetComplete(exercise.scope, set));
}

export type ExerciseCompletionStatus = "pending" | "partial" | "completed" | "skipped";

export function getExerciseCompletion(exercise: ExerciseCompletion, ended = false): ExerciseCompletionStatus {
  if (isExerciseComplete(exercise)) return "completed";
  if (exercise.sets.some(({ executions }) => executions.some(isExecutionComplete))) return "partial";
  return ended ? "skipped" : "pending";
}

export function countCompletedSets(exercise: ExerciseCompletion): number {
  return exercise.sets.filter((set) => isLogicalSetComplete(exercise.scope, set)).length;
}

export function getSessionProgress(exercises: readonly ExerciseCompletion[], ended = false) {
  const result = { completedExercises: 0, partialExercises: 0, skippedExercises: 0, completedSets: 0, totalSets: 0 };
  for (const exercise of exercises) {
    const status = getExerciseCompletion(exercise, ended);
    if (status === "completed") result.completedExercises++;
    if (status === "partial") result.partialExercises++;
    if (status === "skipped") result.skippedExercises++;
    result.completedSets += countCompletedSets(exercise);
    result.totalSets += exercise.sets.length;
  }
  return {
    ...result,
    totalExercises: exercises.length,
    ended,
    fullyCompleted: exercises.length > 0 && result.completedExercises === exercises.length,
  };
}
