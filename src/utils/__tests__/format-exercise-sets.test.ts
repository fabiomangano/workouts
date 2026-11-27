import { describe, expect, it } from "vitest";
import { formatExerciseSets } from "../format-exercise-sets";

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
