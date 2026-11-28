import { describe, expect, it } from "vitest";
import {
  type ActualPerformance, type SessionExerciseProfile, type SessionLogicalSet, type ExecutionScope,
} from "./exercises";
import { getSessionDurationMs, getSessionResultMetrics } from "./session-metrics";
import { normalizeLegacySessionExercise } from "../db/legacy-records";

const timing = { startedAt: "2026-11-28T18:00:00.000Z", endedAt: "2026-11-28T18:48:27.000Z" };
const reps = (weightKg: number | null, count = 10): ActualPerformance => ({ mode: "reps_weight", reps: count, weightKg });
const hold = (durationMs: number): ActualPerformance => ({ mode: "duration", durationMs });

function testExercise(trackingMode: ActualPerformance["mode"], scope: ExecutionScope, sets: SessionLogicalSet[]): SessionExerciseProfile {
  return { exerciseType: null, trackingMode, scope, restSeconds: 0, programmed: { source: "unplanned" }, sets } as SessionExerciseProfile;
}

function completed(side: "single" | "left" | "right", actual: ActualPerformance) {
  return { side, sessionTarget: { source: "legacy_unknown" }, result: { status: "completed", actual } } as const;
}

describe("session metrics from persisted results", () => {
  it("uses wall-clock elapsed time and keeps missing or reversed timestamps unavailable", () => {
    expect(getSessionDurationMs(timing.startedAt, timing.endedAt)).toBe(2_907_000);
    expect(getSessionDurationMs(timing.startedAt, timing.startedAt)).toBe(0);
    expect(getSessionDurationMs(timing.startedAt)).toBeNull();
    expect(getSessionDurationMs("invalid", timing.endedAt)).toBeNull();
    expect(getSessionDurationMs(timing.endedAt, timing.startedAt)).toBeNull();
  });

  it("counts logical series and aggregates only confirmed executions of the required sides", () => {
    const strength = testExercise("reps_weight", { laterality: "unilateral", sides: "both" }, [
      { id: "first", executions: [completed("left", reps(30)), completed("right", reps(20, 8))] } as SessionLogicalSet,
      { id: "second", executions: [completed("left", reps(0)), completed("right", reps(null))] } as SessionLogicalSet,
    ]);
    const timed = testExercise("duration", { laterality: "unilateral", sides: "both" }, [{
      id: "hold",
      executions: [
        { side: "left", sessionTarget: { source: "selected", target: { mode: "duration", durationSeconds: 45 } },
          result: { status: "completed", actual: { mode: "duration", durationMs: 17_000 } } },
        { side: "right", sessionTarget: { source: "selected", target: { mode: "duration", durationSeconds: 45 } },
          result: { status: "pending", draft: { mode: "duration", durationMs: 40_000 } } },
      ],
    }]);
    const weightedHold = testExercise("duration_weight", { laterality: "unilateral", sides: "right" }, [
      { id: "weighted", executions: [completed("right", { mode: "duration_weight", durationMs: 25_000, weightKg: 12 })] } as SessionLogicalSet,
    ]);
    const mobility = testExercise("reps", { laterality: "none" }, [
      { id: "mobility", executions: [completed("single", { mode: "reps", reps: 12 })] } as SessionLogicalSet,
    ]);
    expect(getSessionResultMetrics(timing, [strength, timed, weightedHold, mobility])).toMatchObject({
      durationMs: 2_907_000, timedExecutionMs: 42_000,
      loadVolume: { kg: 460, specifiedLoad: 3, eligibleLoad: 4 },
      progress: { completedSets: 4, totalSets: 5, completedExercises: 3, totalExercises: 4, fullyCompleted: false },
    });
  });

  it("keeps measured zero separate from missing historical load or timing", () => {
    const legacy = normalizeLegacySessionExercise({
      id: "example", sessionId: "session", exerciseId: "exercise", exerciseName: "Panca", order: 0, restSeconds: 0,
      sets: [{ id: "saved", completed: true, reps: 8, weightKg: null }, { id: "draft", completed: false, reps: 20, weightKg: 60 }],
    });
    expect(getSessionResultMetrics(timing, [legacy])).toMatchObject({
      timedExecutionMs: null, loadVolume: null, progress: { completedSets: 1, totalSets: 2 },
    });
    const zeroLoad = testExercise("reps_weight", { laterality: "bilateral" }, [
      { id: "zero-load", executions: [completed("single", reps(0))] } as SessionLogicalSet,
    ]);
    const zeroDuration = testExercise("duration", { laterality: "none" }, [
      { id: "zero-time", executions: [completed("single", hold(0))] } as SessionLogicalSet,
    ]);
    expect(getSessionResultMetrics(timing, [zeroLoad, zeroDuration])).toMatchObject({
      timedExecutionMs: 0, loadVolume: { kg: 0, specifiedLoad: 1, eligibleLoad: 1 }, progress: { fullyCompleted: true },
    });
  });
});
