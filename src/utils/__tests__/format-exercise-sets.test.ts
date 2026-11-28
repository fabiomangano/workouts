import { describe, expect, it } from "vitest";
import type { PlannedSet, SessionExerciseProfile, SetTarget } from "../../domain/exercises";
import {
  fieldsByTrackingMode, formatExerciseDuration, formatExerciseSets, formatExecutionScope, formatLoad, formatPlannedSets,
  formatSessionPerformance, formatSessionTarget, formatSessionTargets, formatWorkoutDuration, getTrackingFieldStep,
} from "../format-exercise-sets";

describe("formatExerciseSets", () => {
  it("formats uniform repetitions", () => {
    expect(formatExerciseSets([
      { reps: 10, weightKg: null }, { reps: 10, weightKg: null }, { reps: 10, weightKg: null },
    ])).toBe("3 × 10");
  });

  it("formats repetition ranges, including identical custom values", () => {
    expect(formatExerciseSets([{ reps: 12, weightKg: null }, { reps: 10, weightKg: null }, { reps: 8, weightKg: null }]))
      .toBe("3 × 8–12");
    expect(formatExerciseSets([{ reps: 10, weightKg: null }, { reps: 10, weightKg: null }]))
      .toBe("2 × 10");
  });

  it("marks differing explicit loads, including an unspecified load or zero", () => {
    expect(formatExerciseSets([{ reps: 10, weightKg: 10 }, { reps: 10, weightKg: 12 }, { reps: 10, weightKg: 14 }]))
      .toBe("3 × 10 · Carico var.");
    expect(formatExerciseSets([{ reps: 10, weightKg: null }, { reps: 10, weightKg: 0 }]))
      .toBe("2 × 10 · Carico var.");
    expect(formatExerciseSets([{ reps: 10, weightKg: undefined }, { reps: 10, weightKg: 10 }]))
      .toBe("2 × 10 · Carico var.");
    expect(formatExerciseSets([{ reps: 8, weightKg: null }, { reps: 12, weightKg: 10 }]))
      .toBe("2 × 8–12 · Carico var.");
  });

  it("omits unavailable and invalid values without showing null or NaN", () => {
    expect(formatExerciseSets([{ reps: Number.NaN, weightKg: Number.NaN }, { weightKg: undefined }]))
      .toBe("2 serie");
    expect(formatExerciseSets([])).toBe("0 serie");
  });
});

const sets = (...targets: SetTarget[]): PlannedSet[] => targets.map((target, index) => ({ id: String(index), target }));

describe("typed exercise summaries", () => {
  it.each([
    [{ mode: "reps_weight", reps: 10, weightKg: 30 }, "3 × 10 · 30 kg"],
    [{ mode: "reps", reps: 12 }, "3 × 12 rip."],
    [{ mode: "duration", durationSeconds: 45 }, "3 × 45 s"],
    [{ mode: "duration_weight", durationSeconds: 30, weightKg: 10 }, "3 × 30 s · 10 kg"],
    [{ mode: "reps_weight", reps: 10, weightKg: 0 }, "3 × 10 · 0 kg"],
  ] as const)("formats uniform %j targets", (target, expected) => {
    expect(formatPlannedSets(sets(target, target, target), { laterality: "bilateral" })).toBe(expected);
  });

  it("summarizes ranges, variable load and sides without expanding every set", () => {
    expect(formatPlannedSets(sets(...[8, 10, 12].map((reps): SetTarget => ({ mode: "reps", reps }))), { laterality: "none" }))
      .toBe("3 × 8–12 rip.");
    expect(formatPlannedSets(sets(...[30, 60, 45].map((durationSeconds): SetTarget => ({ mode: "duration", durationSeconds }))), { laterality: "none" }))
      .toBe("3 × 30–60 s");
    expect(formatPlannedSets(sets(...[null, 0, 15].map((weightKg): SetTarget => ({ mode: "reps_weight", reps: 10, weightKg }))), { laterality: "none" }))
      .toBe("3 × 10 · Carico variabile");
    const hold = { mode: "duration", durationSeconds: 30 } as const;
    const longHold = { mode: "duration", durationSeconds: 300 } as const;
    expect(formatPlannedSets(sets(longHold, longHold), { laterality: "none" })).toBe("2 × 5 min");
    expect(formatPlannedSets(sets(hold, hold, hold), { laterality: "unilateral", sides: "both" })).toBe("3 × 30 s per lato");
    expect(formatPlannedSets(sets({ mode: "reps", reps: 12 }), { laterality: "unilateral", sides: "left" })).toBe("1 × 12 rip. · Solo sinistra");
    expect(formatExecutionScope({ laterality: "unilateral", sides: "right" })).toBe("Solo destra");
  });

  it("formats durations and field metadata without guessing units", () => {
    expect(formatExerciseDuration(0)).toBe("0 s");
    expect(formatExerciseDuration(45)).toBe("45 s");
    expect(formatExerciseDuration(61)).toBe("1 min 1 s");
    expect(formatExerciseDuration(4500)).toBe("1 h 15 min");
    expect(formatLoad(2840)).toBe("2.840 kg");
    expect(formatWorkoutDuration("2026-11-27T12:00:00Z", "2026-11-27T13:15:00Z")).toBe("1 h 15 min");
    expect(formatWorkoutDuration("2026-11-27T12:00:00Z")).toBe("—");
    expect(fieldsByTrackingMode.duration_weight).toEqual(["durationSeconds", "weightKg"]);
    expect(getTrackingFieldStep("durationSeconds", { repsIncrement: 1, weightIncrementKg: 2.5, restIncrementSeconds: 15 })).toBe(5);
  });

  it("summarizes only confirmed performances and distinguishes missing historical targets", () => {
    const record = {
      trackingMode: "duration", exerciseType: "mobility",
      scope: { laterality: "unilateral", sides: "both" },
      programmed: { source: "unplanned" }, restSeconds: 0,
      sets: [{ id: "set", executions: [
        { side: "left", sessionTarget: { source: "selected", target: { mode: "duration", durationSeconds: 45 } },
          result: { status: "completed", actual: { mode: "duration", durationMs: 17_000 } } },
        { side: "right", sessionTarget: { source: "selected", target: { mode: "duration", durationSeconds: 45 } },
          result: { status: "pending", draft: { mode: "duration", durationMs: 12_000 } } },
      ] }],
    } satisfies SessionExerciseProfile;
    expect(formatSessionPerformance(record)).toBe("Sinistra · 1 × 17 s");
    expect(formatSessionTargets(record)).toBe("1 × 45 s per lato");
    const { id, executions: [left, right] } = record.sets[0];
    expect(formatSessionTargets({ ...record, sets: [{ id, executions: [left, {
      ...right, sessionTarget: { source: "selected", target: { mode: "duration", durationSeconds: 50 } },
    }] }] })).toBe("1 × 45 s · Sinistra / 1 × 50 s · Destra");
    expect(formatSessionTargets({ scope: { laterality: "unilateral", sides: "left" }, sets: [{ id, executions: [left] }] }))
      .toBe("1 × 45 s · Solo sinistra");
    expect(formatSessionTarget(record.sets[0].executions[0])).toBe("45 s");
    expect(formatSessionTarget({ sessionTarget: { source: "legacy_unknown" } })).toBe("Target storico non disponibile");
    expect(formatSessionPerformance({ ...record, sets: [] })).toBe("Nessuna prestazione confermata");
  });
});
