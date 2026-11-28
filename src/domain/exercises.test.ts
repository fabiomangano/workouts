import { describe, expect, expectTypeOf, it } from "vitest";
import type { LegacyExerciseType } from "../db/entities";
import {
  createDefaultSetTarget,
  DURATION_STEP_SECONDS,
  exerciseTypeDefaults,
  executionScopeSchema,
  isExerciseComplete,
  isLogicalSetComplete,
  requiredExecutionSides,
  setTargetSchema,
} from "./exercises";
import type {
  ExecutionScope,
  ExecutionSide,
  ExerciseCatalogProfile,
  ExerciseConfigurationProfile,
  SessionExerciseProfile,
  SessionSetExecution,
  SetTarget,
} from "./exercises";

describe("exercise targets", () => {
  it.each([
    { mode: "reps_weight", reps: 12, weightKg: 0 },
    { mode: "reps_weight", reps: 0, weightKg: null },
    { mode: "reps", reps: 12 },
    { mode: "duration", durationSeconds: 45 },
    { mode: "duration_weight", durationSeconds: 30, weightKg: 2.5 },
  ] satisfies SetTarget[])("preserves valid $mode targets", (target) => {
    expect(setTargetSchema.parse(target)).toEqual(target);
  });

  it.each([
    { mode: "cardio", durationSeconds: 30 },
    { mode: "reps", reps: 4, weightKg: 0 },
    { mode: "reps", reps: -1 },
    { mode: "reps", reps: 1.5 },
    { mode: "reps_weight", reps: 5 },
    { mode: "reps_weight", reps: 5, weightKg: -0.5 },
    { mode: "duration", reps: 10 },
    { mode: "duration", durationSeconds: 0 },
    { mode: "duration", durationSeconds: 1.5 },
    { mode: "duration_weight", durationSeconds: 30, weightKg: Infinity },
  ])("rejects invalid or incompatible targets (%j)", (target) => {
    expect(setTargetSchema.safeParse(target).success).toBe(false);
  });

  it("uses the configured default repetitions and starts timed targets at 30 seconds", () => {
    expect(createDefaultSetTarget("reps_weight", 8)).toEqual({ mode: "reps_weight", reps: 8, weightKg: null });
    expect(createDefaultSetTarget("reps", 8)).toEqual({ mode: "reps", reps: 8 });
    expect(createDefaultSetTarget("duration", 8)).toEqual({ mode: "duration", durationSeconds: 30 });
    expect(createDefaultSetTarget("duration_weight", 8)).toEqual({
      mode: "duration_weight", durationSeconds: 30, weightKg: null,
    });
    expect(DURATION_STEP_SECONDS).toBe(5);
  });

  it("keeps exercise type defaults independent of the configured tracking mode and sides", () => {
    expect(exerciseTypeDefaults).toEqual({
      strength: { defaultTrackingMode: "reps_weight", defaultLaterality: "none" },
      mobility: { defaultTrackingMode: "reps", defaultLaterality: "none" },
      stretching: { defaultTrackingMode: "duration", defaultLaterality: "none" },
      breathing: { defaultTrackingMode: "duration", defaultLaterality: "none" },
    });

    const catalogEntry: ExerciseCatalogProfile = { type: "strength", ...exerciseTypeDefaults.strength };
    const configuration = {
      trackingMode: "duration_weight",
      scope: { laterality: "unilateral", sides: "left" },
      restSeconds: 45,
      sets: [{ id: "plan-set", target: { mode: "duration_weight", durationSeconds: 60, weightKg: 10 } }],
    } satisfies ExerciseConfigurationProfile;
    const editedCatalogEntry = { ...catalogEntry, ...exerciseTypeDefaults.mobility };

    expect(editedCatalogEntry.defaultTrackingMode).toBe("reps");
    expect(configuration.sets[0].target).toEqual({ mode: "duration_weight", durationSeconds: 60, weightKg: 10 });
    expect(requiredExecutionSides(configuration.scope)).toEqual(["left"]);
    expectTypeOf<LegacyExerciseType>().toEqualTypeOf<"strength" | "mobility" | "stretching">();
  });

  it("links the target shape to the configured tracking mode at compile time", () => {
    type TimedConfiguration = Extract<ExerciseConfigurationProfile, { trackingMode: "duration" }>;
    type TimedSession = Extract<SessionExerciseProfile, { trackingMode: "duration" }>;
    type ConfigurationTarget = TimedConfiguration["sets"][number]["target"];
    type Result = TimedSession["sets"][number]["executions"][number]["result"];

    expectTypeOf<ConfigurationTarget>().toEqualTypeOf<Readonly<SetTarget<"duration">>>();
    expectTypeOf<Extract<Result, { status: "completed" }>["actual"]>()
      .toEqualTypeOf<{ mode: "duration"; durationMs: number }>();
  });
});

describe("logical sets", () => {
  const both: ExecutionScope = { laterality: "unilateral", sides: "both" };

  const completed = (side: ExecutionSide) => ({
    side,
    sessionTarget: { source: "selected", target: { mode: "reps", reps: 10 } },
    result: { status: "completed", actual: { mode: "reps", reps: 10 } },
  }) satisfies SessionSetExecution<"reps">;

  it.each<[ExecutionScope, ExecutionSide[]]>([
    [{ laterality: "none" }, ["single"]],
    [{ laterality: "bilateral" }, ["single"]],
    [both, ["left", "right"]],
    [{ laterality: "unilateral", sides: "left" }, ["left"]],
    [{ laterality: "unilateral", sides: "right" }, ["right"]],
  ])("completes a set only with the executions configured by %j", (scope, sides) => {
    expect(requiredExecutionSides(executionScopeSchema.parse(scope))).toEqual(sides);
    expect(isLogicalSetComplete(scope, { id: "set", executions: sides.map(completed) })).toBe(true);
    expect(isLogicalSetComplete(scope, { id: "set", executions: [...sides.map(completed), completed("single")] })).toBe(false);
  });

  it.each([
    { laterality: "unilateral" },
    { laterality: "unilateral", sides: "single" },
    { laterality: "none", sides: "both" },
    { laterality: "bilateral", sides: "left" },
  ])("rejects invalid execution scopes (%j)", (scope) => {
    expect(executionScopeSchema.safeParse(scope).success).toBe(false);
  });

  it("accepts either side order and detects missing, duplicated and reopened sides", () => {
    const left = completed("left");
    const right = completed("right");
    const set = { id: "set", executions: [right, left] };
    const reopened: SessionSetExecution<"reps"> = {
      ...left,
      result: { status: "pending", draft: left.result.actual },
    };

    expect(isLogicalSetComplete(both, set)).toBe(true);
    expect(isLogicalSetComplete(both, { ...set, executions: [right] })).toBe(false);
    expect(isLogicalSetComplete(both, { ...set, executions: [right, right] })).toBe(false);
    expect(isLogicalSetComplete(both, { ...set, executions: [right, reopened] })).toBe(false);
    expect(isLogicalSetComplete({ laterality: "unilateral", sides: "left" }, { ...set, executions: [right] })).toBe(false);
    expect(isExerciseComplete({ scope: both, sets: [set] })).toBe(true);
    expect(isExerciseComplete({ scope: both, sets: [set, { id: "other", executions: [left] }] })).toBe(false);
    expect(isExerciseComplete({ scope: both, sets: [] })).toBe(false);
  });
});

describe("session snapshots", () => {
  it("keeps programmed and chosen targets separate from confirmed results on each side", () => {
    const left = {
      side: "left",
      sessionTarget: { source: "selected", target: { mode: "duration_weight", durationSeconds: 45, weightKg: 0 } },
      result: { status: "completed", actual: { mode: "duration_weight", durationMs: 17_000, weightKg: 0 } },
    } satisfies SessionSetExecution<"duration_weight">;
    const right = {
      side: "right",
      sessionTarget: { source: "selected", target: { mode: "duration_weight", durationSeconds: 45, weightKg: 0 } },
      result: { status: "pending", draft: { mode: "duration_weight", durationMs: null, weightKg: 2.5 } },
    } satisfies SessionSetExecution<"duration_weight">;
    const exercise = {
      exerciseType: "stretching",
      trackingMode: "duration_weight",
      scope: { laterality: "unilateral", sides: "both" },
      programmed: {
        source: "plan",
        configurationId: "configuration",
        configurationUpdatedAt: "2026-11-14T10:00:00.000Z",
        restSeconds: 60,
        sets: [{ id: "plan-set", target: { mode: "duration_weight", durationSeconds: 30, weightKg: null } }],
      },
      restSeconds: 30,
      sets: [{
        id: "session-set",
        plannedSetId: "plan-set",
        executions: [left, right],
      }],
    } satisfies SessionExerciseProfile;

    expect(exercise.programmed.sets[0].target.durationSeconds).toBe(30);
    expect(left.sessionTarget.target.durationSeconds).toBe(45);
    expect(left.result.actual.durationMs).toBe(17_000);
    expect(right.result.draft.weightKg).toBe(2.5);
    expect(isExerciseComplete(exercise)).toBe(false);
  });

  it("represents absent plans and unknown legacy targets while preserving confirmed performance", () => {
    const legacy = {
      exerciseType: null,
      trackingMode: "reps_weight",
      scope: { laterality: "none" },
      programmed: { source: "legacy_unknown" },
      restSeconds: 45,
      sets: [{
        id: "legacy-set",
        executions: [{
          side: "single",
          sessionTarget: { source: "legacy_unknown" },
          result: { status: "completed", actual: { mode: "reps_weight", reps: 9, weightKg: null } },
        }],
      }],
    } satisfies SessionExerciseProfile;
    const free: SessionExerciseProfile = { ...legacy, exerciseType: "strength", programmed: { source: "unplanned" }, sets: [] };

    expect(legacy.sets[0].executions[0].result.actual).toEqual({ mode: "reps_weight", reps: 9, weightKg: null });
    expect(isExerciseComplete(legacy)).toBe(true);
    expect(free.programmed.source).toBe("unplanned");
    expect(isExerciseComplete(free)).toBe(false);
  });
});
