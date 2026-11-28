import { describe, expect, it } from "vitest";
import {
  appendPlannedSet, areSetsUniform, changeTrackingMode, copyPlannedSets, createDefaultConfiguration, createPlannedSet,
  duplicatePlannedSet, makeSetsUniform, removePlannedSet, updatePlannedTarget,
} from "./exercise-series";
import type { PlannedSet } from "./exercises";

describe("planned set editing", () => {
  const first = { mode: "duration_weight", durationSeconds: 30, weightKg: null } as const;
  const second = { mode: "duration_weight", durationSeconds: 45, weightKg: 0 } as const;

  it("creates series from catalog profile and settings, with 30 seconds and both sides by default", () => {
    const configuration = createDefaultConfiguration({ defaultTrackingMode: "duration", defaultLaterality: "unilateral" }, {
      defaultSets: 3, defaultReps: 8, defaultRestSeconds: 45,
    });
    expect(configuration).toMatchObject({ trackingMode: "duration", scope: { laterality: "unilateral", sides: "both" }, restSeconds: 45 });
    expect(configuration.sets.map(({ target }) => target)).toEqual(Array(3).fill({ mode: "duration", durationSeconds: 30 }));
    expect(new Set(configuration.sets.map(({ id }) => id)).size).toBe(3);
  });

  it("adds, duplicates, edits and deletes sets using stable identities", () => {
    const a = createPlannedSet<"duration_weight">(first);
    const added = appendPlannedSet<"duration_weight">([a], second);
    const duplicated = duplicatePlannedSet(added, a.id);
    expect(duplicated[1].id).not.toBe(a.id);
    expect(duplicated[1].target).toEqual(first);
    expect(duplicated[1].target).not.toBe(a.target);
    const updated = updatePlannedTarget(duplicated, a.id, second);
    expect(updated.map(({ id }) => id)).toEqual(duplicated.map(({ id }) => id));
    expect(updated[0].target).toEqual(second);
    expect(removePlannedSet(updated, duplicated[1].id)).toEqual([updated[0], added[1]]);
    expect(() => removePlannedSet([a], a.id)).toThrow("almeno una serie");
    expect(() => updatePlannedTarget([a] as PlannedSet[], a.id, { mode: "reps", reps: 8 })).toThrow("modalità differente");
  });

  it("keeps an undo snapshot for destructive conversions and preserves targets when expanding", () => {
    const custom = [{ id: "a", target: first }, { id: "b", target: second }];
    expect(areSetsUniform(custom)).toBe(false);
    expect(() => makeSetsUniform<"duration_weight">(custom, first)).toThrow("Conferma");
    const { sets, previousSets } = makeSetsUniform<"duration_weight">(custom, first, true);
    expect(areSetsUniform(sets)).toBe(true);
    expect(sets.map(({ id }) => id)).toEqual(["a", "b"]);
    expect(previousSets).toEqual(custom);
    expect(previousSets[1].target).not.toBe(second);
    expect(copyPlannedSets(sets)).toEqual(sets);
    expect(copyPlannedSets(sets)[0].target).not.toBe(sets[0].target);
  });

  it("changes measurement without treating repetitions as seconds or losing compatible loads", () => {
    const custom = {
      trackingMode: "reps_weight", scope: { laterality: "unilateral", sides: "right" }, restSeconds: 0,
      sets: [
        { id: "a", target: { mode: "reps_weight", reps: 4, weightKg: 0 } },
        { id: "b", target: { mode: "reps_weight", reps: 12, weightKg: null } },
      ],
    } as const;
    const timed = changeTrackingMode(custom, "duration_weight", 10);
    expect(timed.removed).toEqual({ reps: true, durationSeconds: false, weightKg: false });
    expect(timed.profile).toEqual({
      ...custom, trackingMode: "duration_weight", sets: [
        { id: "a", target: { mode: "duration_weight", durationSeconds: 30, weightKg: 0 } },
        { id: "b", target: { mode: "duration_weight", durationSeconds: 30, weightKg: null } },
      ],
    });
    const unloaded = changeTrackingMode(timed.profile, "duration", 10);
    expect(unloaded.removed.weightKg).toBe(true);
    expect(unloaded.profile.sets[0].target).toEqual({ mode: "duration", durationSeconds: 30 });
    expect(changeTrackingMode(unloaded.profile, "reps", 8).profile.sets.map(({ target }) => target))
      .toEqual([{ mode: "reps", reps: 8 }, { mode: "reps", reps: 8 }]);
  });
});
