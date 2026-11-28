import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { CatalogExercise, CatalogMigration } from "../../data/exercises/types";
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
