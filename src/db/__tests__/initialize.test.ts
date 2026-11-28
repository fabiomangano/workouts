import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { BUILTIN_CATALOG_VERSION } from "../../data/exercises";
import { migrateCatalog } from "../catalog-migrations";
import { v1 } from "../../data/exercises/versions/v1";
import { v5 } from "../../data/exercises/versions/v5";
import { createBackupApi } from "../../apis/backup";
import { initializeDatabase } from "../initialize";
import { createTestDatabase, deleteTestDatabase } from "./helpers/database";
import type { AppDatabase } from "../database";

const builtinExercises = v1.add;
const catalogSize = 220;

describe("initializeDatabase", () => {
  let database: AppDatabase;

  beforeEach(() => {
    database = createTestDatabase();
  });

  afterEach(async () => {
    await deleteTestDatabase(database);
  });

  it("initializes settings and builtin exercises on first launch", async () => {
    await initializeDatabase(database);

    const settings = await database.appSettings.get("app");
    const exercises = await database.exercises.toArray();

    expect(settings).toBeDefined();
    expect(settings?.builtinCatalogVersion).toBe(BUILTIN_CATALOG_VERSION);

    expect(exercises).toHaveLength(catalogSize);

    const expected = [...v5.add, ...v5.update.map(({ id, changes }) => ({ id, ...changes }))];
    expect(new Set(exercises.map(({ id }) => id))).toEqual(new Set(expected.map(({ id }) => id)));
    for (const builtin of expected) expect(await database.exercises.get(builtin.id)).toMatchObject({ ...builtin, source: "builtin" });
  });

  it("enriches all 99 v1 builtin exercises in place without changing their identity", async () => {
    await migrateCatalog(database, [v1]);
    const before = await database.exercises.toArray();
    await initializeDatabase(database);
    const after = await database.exercises.toArray();

    expect(after).toHaveLength(catalogSize);
    expect(before).toHaveLength(99);
    for (const previous of before) {
      const exercise = after.find(({ id }) => id === previous.id);
      expect(exercise).toMatchObject({
        ...v5.update.find(({ id }) => id === previous.id)?.changes,
        id: previous.id, source: previous.source, createdAt: previous.createdAt, updatedAt: previous.updatedAt,
        type: previous.type,
      });
      expect(exercise).toBeDefined();
      if (!exercise) throw new Error(`Missing builtin ${previous.id}`);
      expect(exercise.instructions?.length).toBeGreaterThan(0);
      expect(exercise.commonMistakes?.length).toBeGreaterThan(0);
      expect(exercise.aliases?.length).toBeGreaterThan(0);
      expect(exercise.videoUrl).toBe(exercise.id === "builtin-pull-up" ? "https://www.youtube.com/shorts/9rckBLbVe8c" : previous.videoUrl);
    }
  });

  it("does not duplicate or overwrite builtin exercises on subsequent launches", async () => {
    await initializeDatabase(database);

    const builtin = builtinExercises[0];

    // Simulate a user modification.
    await database.exercises.update(builtin.id, {
      name: "Modified Exercise",
    });

    // Simulate restarting the application.
    await initializeDatabase(database);

    const exercises = await database.exercises.toArray();
    const modified = await database.exercises.get(builtin.id);

    expect(exercises).toHaveLength(catalogSize);
    expect(modified?.name).toBe("Modified Exercise");
  });

  it("does not recreate deleted builtin exercises on subsequent launches", async () => {
    await initializeDatabase(database);

    const builtin = builtinExercises[0];

    // Simulate deleting a builtin exercise.
    await database.exercises.delete(builtin.id);

    expect(await database.exercises.get(builtin.id)).toBeUndefined();

    // Simulate restarting the application.
    await initializeDatabase(database);

    expect(await database.exercises.get(builtin.id)).toBeUndefined();

    expect(await database.exercises.count()).toBe(catalogSize - 1);

    const settings = await database.appSettings.get("app");

    expect(settings?.builtinCatalogVersion).toBe(BUILTIN_CATALOG_VERSION);
  });

  it("rejects collisions in an unversioned database without overwriting existing exercises", async () => {
    await database.open();
    const original = {
      ...builtinExercises[0],
      defaultTrackingMode: "reps_weight" as const,
      defaultLaterality: "none" as const,
      source: "builtin" as const,
      name: "Previously Modified Exercise",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await database.exercises.add(original);

    await expect(initializeDatabase(database)).rejects.toThrow("ID già presente");
    expect(await database.exercises.toArray()).toEqual([original]);
    expect(await database.appSettings.get("app")).toBeUndefined();
  });

  it("does not recreate deleted builtin exercises after backup restoration and restart", async () => {
    // First launch.
    await initializeDatabase(database);

    const builtin = builtinExercises[0];

    // User deletes a builtin exercise.
    await database.exercises.delete(builtin.id);

    const api = createBackupApi(database);

    // Export the database with the deleted exercise.
    const backup = await api.exportAll();

    // Simulate a fresh installation.
    await database.transaction("rw", database.tables, async () => {
      for (const table of database.tables) {
        await table.clear();
      }
    });

    // Restore the backup.
    const file = new File([backup], "backup.zip", {
      type: "application/zip",
    });

    await api.restoreAll(file);

    // Simulate restarting the application.
    await initializeDatabase(database);

    // The deleted builtin must remain absent.
    expect(await database.exercises.get(builtin.id)).toBeUndefined();

    expect(await database.exercises.count()).toBe(catalogSize - 1);

    const settings = await database.appSettings.get("app");

    expect(settings?.builtinCatalogVersion).toBe(BUILTIN_CATALOG_VERSION);
  });
});
