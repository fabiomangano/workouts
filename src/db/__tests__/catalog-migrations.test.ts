import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createBackupApi } from "../../apis/backup";
import { EQUIPMENT_LABELS, MUSCLE_GROUP_LABELS } from "../../constants/exercise";
import { catalogMigrations } from "../../data/exercises";
import { v1 } from "../../data/exercises/versions/v1";
import { v5 } from "../../data/exercises/versions/v5";
import type { CatalogExercise, CatalogMigration } from "../../data/exercises/types";
import { createDefaultConfiguration } from "../../domain/exercise-series";
import { requiredExecutionSides } from "../../domain/exercises";
import { migrateCatalog } from "../catalog-migrations";
import { normalizeLegacySessionExercise } from "../legacy-records";
import type { AppDatabase } from "../database";
import { createBackupFixture } from "./fixtures/backup";
import { createTestDatabase, deleteTestDatabase } from "./helpers/database";
import { seedDatabase } from "./helpers/seed";

const exercise: CatalogExercise = { id: "builtin-example", name: "Example", type: "strength", muscleGroup: "chest", equipment: "barbell" };
const first: CatalogMigration = { version: 1, add: [exercise] };

describe("catalog migrations", () => {
  let database: AppDatabase;
  beforeEach(() => { database = createTestDatabase(); });
  afterEach(() => deleteTestDatabase(database));

  it("defines 220 valid entries, keeps every v1 ID and reserves the new IDs and search terms", () => {
    const entries = [...v5.add, ...v5.update.map(({ id, changes }) => ({ id, ...changes }))];
    expect(v5.add).toHaveLength(121);
    expect(new Set(v5.update.map(({ id }) => id))).toEqual(new Set(v1.add.map(({ id }) => id)));
    expect(new Set(entries.map(({ id }) => id)).size).toBe(220);
    expect(Object.fromEntries(["strength", "stretching", "mobility", "breathing"].map((type) =>
      [type, entries.filter((item) => item.type === type).length])))
      .toEqual({ strength: 120, stretching: 50, mobility: 40, breathing: 10 });
    const searchTerms = new Map<string, string>();
    for (const item of entries) {
      expect(!item.muscleGroup || Object.hasOwn(MUSCLE_GROUP_LABELS, item.muscleGroup)).toBe(true);
      expect(!item.equipment || Object.hasOwn(EQUIPMENT_LABELS, item.equipment)).toBe(true);
      expect(item.secondaryMuscles.every((group) => group !== item.muscleGroup && Object.hasOwn(MUSCLE_GROUP_LABELS, group))).toBe(true);
      expect(item.instructions).toHaveLength(3);
      expect(item.commonMistakes).toHaveLength(2);
      expect(item.description.trim()).not.toBe("");
      expect(item.aliases.length).toBeGreaterThan(0);
      if (item.type === "breathing") expect(item).toMatchObject({
        muscleGroup: "", secondaryMuscles: [], defaultTrackingMode: "duration", defaultLaterality: "none",
      });
      const config = createDefaultConfiguration(item, { defaultSets: 3, defaultReps: 10, defaultRestSeconds: 90 });
      expect(requiredExecutionSides(config.scope)).toEqual(item.defaultLaterality === "unilateral" ? ["left", "right"] : ["single"]);
      for (const term of [item.name, ...item.aliases]) {
        const key = term.normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
        expect(searchTerms.get(key) ?? item.id, term).toBe(item.id);
        searchTerms.set(key, item.id);
      }
    }
  });

  it("upgrades a v4 ZIP with user data and round-trips the v5 taxonomy without changing sessions", async () => {
    await migrateCatalog(database, catalogMigrations.slice(0, 4));
    const fixture = await createBackupFixture();
    const exerciseId = "builtin-side-plank";
    const dates = { createdAt: fixture.workoutPlans[0].createdAt, updatedAt: fixture.workoutPlans[0].updatedAt };
    const custom = { ...fixture.exercises[0], source: "custom" as const };
    await database.exercises.add(custom);
    await database.exerciseImages.bulkAdd(fixture.exerciseImages);
    const overrides = { name: "Plank locale", imageId: custom.imageId, videoUrl: "https://www.youtube.com/watch?v=local",
      defaultTrackingMode: "reps" as const, defaultLaterality: "none" as const };
    await database.exercises.update(exerciseId, { overrides, isArchived: true, ...dates });
    await database.workoutPlans.bulkAdd(fixture.workoutPlans);
    await database.workouts.bulkAdd(fixture.workouts);
    const configuration = { ...fixture.exerciseConfigurations[0], exerciseId };
    await database.exerciseConfigurations.add(configuration);
    const history = fixture.workoutSessions[0];
    const active = { ...dates, id: "active", workoutName: history.workoutName, workoutId: history.workoutId,
      startedAt: history.startedAt, status: "in_progress" as const, lastSessionExerciseId: "active-row" };
    await database.workoutSessions.bulkAdd([history, active]);
    await database.sessionExercises.bulkAdd([history, active].map(({ id }) => normalizeLegacySessionExercise({
      id: id + "-row", sessionId: id, exerciseId, exerciseName: "Titolo allo snapshot", order: 0, restSeconds: 90,
      sets: [{ id: id + "-set", reps: 10, weightKg: 0, completed: true }],
    })));
    const sessionExercises = await database.sessionExercises.toArray();
    const api = createBackupApi(database);
    const oldBackup = await api.exportAll();
    await api.restoreAll(new File([oldBackup], "v4-catalog.zip"));
    expect(await database.exercises.count()).toBe(221);
    expect(await database.exercises.get(exerciseId)).toMatchObject({
      ...dates, overrides, isArchived: true, defaultTrackingMode: "duration", defaultLaterality: "unilateral",
    });
    expect(await database.exercises.get(custom.id)).toEqual(custom);
    expect(await database.exerciseImages.toArray()).toEqual(fixture.exerciseImages);
    expect(await database.exerciseConfigurations.toArray()).toEqual([configuration]);
    expect(await database.workoutSessions.toArray()).toEqual([active, history]);
    expect(await database.sessionExercises.toArray()).toEqual(sessionExercises);
    expect(await database.appSettings.get("app")).toMatchObject({ builtinCatalogVersion: 5 });
    expect(await database.exercises.get("builtin-adductor-machine")).toMatchObject({ muscleGroup: "adductors", equipment: "machine" });
    expect(await database.exercises.get("builtin-band-row")).toMatchObject({ equipment: "resistance_band" });
    const complete = await database.exercises.toArray();
    await Promise.all([migrateCatalog(database), migrateCatalog(database)]);
    expect(await database.exercises.toArray()).toEqual(complete);
    const newBackup = await api.exportAll();
    await database.exercises.update("builtin-band-row", { equipment: "cable" });
    await api.restoreAll(new File([newBackup], "v5-catalog.zip"));
    expect(await database.exercises.toArray()).toEqual(complete);
    expect(await database.sessionExercises.toArray()).toEqual(sessionExercises);
  });

  it("rolls back a v5 collision and skips missing v4 records on a subsequent successful upgrade", async () => {
    await migrateCatalog(database, catalogMigrations.slice(0, 4));
    await database.exercises.delete("builtin-plank");
    const collision = v5.add.at(-1)!;
    const timestamp = new Date().toISOString();
    await database.exercises.add({ ...collision, source: "custom", createdAt: timestamp, updatedAt: timestamp });
    const before = await database.exercises.toArray();
    await expect(migrateCatalog(database)).rejects.toThrow("ID già presente");
    expect(await database.exercises.toArray()).toEqual(before);
    expect(await database.appSettings.get("app")).toMatchObject({ builtinCatalogVersion: 4 });
    await database.exercises.delete(collision.id);
    await Promise.all([migrateCatalog(database), migrateCatalog(database)]);
    expect(await database.exercises.get("builtin-plank")).toBeUndefined();
    expect(await database.exercises.count()).toBe(219);
    expect(await database.appSettings.get("app")).toMatchObject({ builtinCatalogVersion: 5 });
  });

  it("applies one version once across concurrent startups", async () => {
    await Promise.all([migrateCatalog(database, [first]), migrateCatalog(database, [first])]);
    expect(await database.exercises.count()).toBe(1);
    expect(await database.appSettings.get("app")).toMatchObject({ builtinCatalogVersion: 1 });
    await expect(migrateCatalog(database, [first])).resolves.toBeUndefined();
  });

  it("applies multiple versions and preserves workout and history references", async () => {
    const fixture = await createBackupFixture();
    await seedDatabase(database, fixture);
    const original = fixture.exercises[0];
    await database.exercises.update(original.id, { source: "builtin" });
    const history = normalizeLegacySessionExercise({
      id: "history-1",
      sessionId: fixture.workoutSessions[0].id,
      exerciseId: original.id,
      exerciseName: original.name,
      order: 0,
      restSeconds: 90,
      sets: [{ id: "history-set", reps: 10, weightKg: 40, completed: true }],
    });
    await database.sessionExercises.add(history);

    await migrateCatalog(database, [
      first,
      { version: 2, update: [{ id: original.id, changes: { name: "Revised" } }] },
      { version: 3, archive: [original.id] },
    ]);

    expect(await database.exercises.get(original.id)).toMatchObject({
      ...original, name: "Revised", source: "builtin", isArchived: true,
    });
    expect(await database.exerciseConfigurations.toArray()).toEqual(fixture.exerciseConfigurations);
    expect(await database.sessionExercises.toArray()).toEqual([history]);
    expect(await database.appSettings.get("app")).toMatchObject({ builtinCatalogVersion: 3 });
  });

  it.each(["update", "archive"] as const)("rolls back on a custom exercise %s and stops subsequent migrations", async (operation) => {
    const fixture = await createBackupFixture();
    await seedDatabase(database, fixture);
    const original = fixture.exercises[0];
    await database.exercises.update(original.id, { source: "custom" });
    const second: CatalogMigration = {
      version: 2,
      add: [exercise],
      ...(operation === "archive" ? { archive: [original.id] } : { update: [{ id: original.id, changes: { name: "Revised" } }] }),
    };
    await expect(migrateCatalog(database, [first, second, { version: 3 }])).rejects.toThrow();
    expect(await database.exercises.get(exercise.id)).toBeUndefined();
    expect(await database.exercises.get(original.id)).toMatchObject({ name: original.name, source: "custom" });
    expect(await database.appSettings.get("app")).toMatchObject({ builtinCatalogVersion: 1 });
  });

  it("rolls back an ID collision while retaining the previous committed migration", async () => {
    await expect(migrateCatalog(database, [first, { version: 2, add: [{ ...exercise, id: "new" }, exercise] }]))
      .rejects.toThrow("ID già presente");
    expect(await database.exercises.toArray()).toMatchObject([{ id: exercise.id, name: exercise.name }]);
    expect(await database.appSettings.get("app")).toMatchObject({ builtinCatalogVersion: 1 });
  });

  it("rejects a gap before writing anything", async () => {
    await expect(migrateCatalog(database, [first, { version: 3 }])).rejects.toThrow("sequenza");
    expect(await database.exercises.count()).toBe(0);
    expect(await database.appSettings.count()).toBe(0);
  });

  it("rejects a newer or experimental installed catalog without modifying data", async () => {
    const fixture = await createBackupFixture();
    fixture.appSettings[0].builtinCatalogVersion = 4;
    await seedDatabase(database, fixture);
    await expect(migrateCatalog(database, [first])).rejects.toThrow("incompatibile");
    expect(await database.exercises.toArray()).toEqual(fixture.exercises);
    expect(await database.appSettings.toArray()).toEqual(fixture.appSettings);
  });
});
