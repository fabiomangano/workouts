import { z } from "zod";
import type { SessionExerciseRecord, SessionTimer, WorkoutSession } from "../db/entities";
import {
  actualPerformanceByMode, draftPerformanceByMode, exerciseSides, exerciseTypes,
  executionScopeSchema, requiredExecutionSides, setTargetsByMode, type TrackingMode,
} from "../domain/exercises";

const idSchema = z.string().min(1);
const timestampSchema = z.iso.datetime({ offset: true });
const restSeconds = z.int().nonnegative();
const executionSide = z.enum(["single", ...exerciseSides]);

export const sessionExerciseRecordBase = z.strictObject({
  id: idSchema,
  sessionId: idSchema,
  exerciseId: idSchema,
  exerciseName: z.string(),
  order: z.int().nonnegative(),
  restSeconds,
  notes: z.string().optional(),
  sessionNotes: z.string().optional(),
  equipment: z.string().optional(),
});

export function plannedSetSchema<Mode extends TrackingMode>(mode: Mode) {
  return z.strictObject({ id: idSchema, target: setTargetsByMode[mode] });
}

function sessionExercise<Mode extends TrackingMode>(mode: Mode) {
  const sessionTarget = z.discriminatedUnion("source", [
    z.strictObject({ source: z.literal("selected"), target: setTargetsByMode[mode] }),
    z.strictObject({ source: z.literal("legacy_unknown") }),
  ]);
  const result = z.discriminatedUnion("status", [
    z.strictObject({ status: z.literal("pending"), draft: z.nullable(draftPerformanceByMode[mode]) }),
    z.strictObject({ status: z.literal("completed"), actual: actualPerformanceByMode[mode] }),
  ]);
  return sessionExerciseRecordBase.extend({
    exerciseType: z.enum(exerciseTypes).nullable(),
    trackingMode: z.literal(mode),
    scope: executionScopeSchema,
    programmed: z.discriminatedUnion("source", [
      z.strictObject({
        source: z.literal("plan"),
        configurationId: idSchema,
        configurationUpdatedAt: timestampSchema,
        restSeconds,
        sets: z.array(plannedSetSchema(mode)),
      }),
      z.strictObject({ source: z.literal("unplanned") }),
      z.strictObject({ source: z.literal("legacy_unknown") }),
    ]),
    sets: z.array(z.strictObject({
      id: idSchema,
      plannedSetId: idSchema.optional(),
      executions: z.array(z.strictObject({ side: executionSide, sessionTarget, result })),
    })),
  });
}

export const sessionExerciseRecordSchema = z.discriminatedUnion("trackingMode", [
  sessionExercise("reps_weight"), sessionExercise("reps"), sessionExercise("duration"), sessionExercise("duration_weight"),
]).superRefine((record, context) => {
  const expectedSides = requiredExecutionSides(record.scope);
  const program = record.programmed;
  const plannedIds = new Set(program.source === "plan" ? program.sets.map(({ id }) => id) : []);
  if (program.source === "plan" && plannedIds.size !== program.sets.length) {
    context.addIssue({ code: "custom", path: ["programmed", "sets"], message: "Duplicate planned set IDs" });
  }
  const linkedIds = new Set<string>();
  if (new Set(record.sets.map(({ id }) => id)).size !== record.sets.length) {
    context.addIssue({ code: "custom", path: ["sets"], message: "Duplicate session set IDs" });
  }
  for (const [index, set] of record.sets.entries()) {
    if (set.plannedSetId !== undefined) {
      if (!plannedIds.has(set.plannedSetId) || linkedIds.has(set.plannedSetId)) {
        context.addIssue({ code: "custom", path: ["sets", index, "plannedSetId"], message: "Invalid planned set reference" });
      }
      linkedIds.add(set.plannedSetId);
    }
    const sides = new Set(set.executions.map(({ side }) => side));
    if (set.executions.length !== expectedSides.length || !expectedSides.every((side) => sides.has(side))) {
      context.addIssue({ code: "custom", path: ["sets", index, "executions"], message: "Executions do not match configured sides" });
    }
    if (set.executions.some(({ sessionTarget, result }) =>
      sessionTarget.source === "legacy_unknown"
      && (program.source !== "legacy_unknown" || (result.status === "pending" && result.draft === null)),
    )) {
      context.addIssue({ code: "custom", path: ["sets", index, "executions"], message: "Missing session target" });
    }
  }
});

const timerContext = {
  sessionExerciseId: idSchema,
  setId: idSchema,
  initialDurationMs: z.int().positive(),
  revision: z.int().nonnegative(),
  adjustedDurationMs: z.int().nonnegative().optional(),
};

const timerFinish = z.discriminatedUnion("reason", [
  z.strictObject({ reason: z.literal("interrupted"), remainingMs: z.int().positive() }),
  z.strictObject({ reason: z.literal("skipped"), remainingMs: z.int().positive() }),
  z.strictObject({ reason: z.literal("adjusted_to_zero") }),
]).optional();

function timerForKind<Kind extends "exercise" | "rest">(
  kind: Kind,
  fields: Kind extends "exercise" ? { side: typeof executionSide } : Record<never, never>,
) {
  const context = { ...timerContext, kind: z.literal(kind), ...fields };
  return z.discriminatedUnion("status", [
    z.strictObject({ ...context, status: z.literal("running"), endsAt: z.int().nonnegative() }),
    z.strictObject({ ...context, status: z.literal("finished"), endsAt: z.int().nonnegative(), finish: timerFinish }),
    z.strictObject({ ...context, status: z.literal("paused"), remainingMs: z.int().positive() }),
  ]);
}

export const sessionTimerSchema = z.union([timerForKind("exercise", { side: executionSide }), timerForKind("rest", {})])
  .refine((timer) => timer.kind === "rest" || timer.adjustedDurationMs === undefined, "Only rest timers can be adjusted")
  .refine((timer) => timer.adjustedDurationMs !== 0 || timer.status === "finished", "An active timer must have a positive duration")
  .refine((timer) => timer.status !== "paused" || timer.adjustedDurationMs === undefined
    || timer.remainingMs <= timer.adjustedDurationMs, "Remaining time exceeds adjusted duration")
  .refine((timer) => {
    if (timer.status !== "finished" || !timer.finish) return true;
    const { finish } = timer;
    if ((finish.reason === "interrupted") !== (timer.kind === "exercise")) return false;
    return "remainingMs" in finish
      ? finish.remainingMs <= (timer.adjustedDurationMs ?? timer.initialDurationMs)
      : timer.adjustedDurationMs !== undefined;
  }, "Invalid timer finish reason or remaining time");

export function validateSessionTimerReference(
  session: Pick<WorkoutSession, "id" | "status">,
  exercise: SessionExerciseRecord | undefined,
  timer: SessionTimer,
): void {
  const set = exercise?.sets.find(({ id }) => id === timer.setId);
  if (session.status !== "in_progress" || exercise?.id !== timer.sessionExerciseId || exercise.sessionId !== session.id || !set) {
    throw new Error(`Invalid timer reference in session ${session.id}`);
  }
  if (timer.kind === "exercise" && (
    (exercise.trackingMode !== "duration" && exercise.trackingMode !== "duration_weight")
    || !set.executions.some(({ side }) => side === timer.side)
  )) {
    throw new Error(`Invalid exercise timer in session ${session.id}`);
  }
}
