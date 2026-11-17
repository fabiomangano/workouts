import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { builtinExercises } from "../../data/exercises";
import { createBackupApi } from "../../apis/backup";
import { initializeDatabase } from "../initialize";
import { createTestDatabase, deleteTestDatabase } from "./helpers/database";
import type { AppDatabase } from "../database";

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
    expect(settings?.builtinCatalogVersion).toBe(1);

    expect(exercises).toHaveLength(builtinExercises.length);

    for (const builtin of builtinExercises) {
      const saved = await database.exercises.get(builtin.id);

      expect(saved).toMatchObject(builtin);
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

    expect(exercises).toHaveLength(builtinExercises.length);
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

    expect(await database.exercises.count()).toBe(builtinExercises.length - 1);

    const settings = await database.appSettings.get("app");

    expect(settings?.builtinCatalogVersion).toBe(1);
  });

  it("preserves existing exercises when initializing a database without catalog version", async () => {
    await database.open();

    const builtin = builtinExercises[0];

    // Simulate a database created before catalog versioning.
    await database.exercises.add({
      ...builtin,
      name: "Previously Modified Exercise",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    await initializeDatabase(database);

    const saved = await database.exercises.get(builtin.id);
    const settings = await database.appSettings.get("app");

    expect(saved?.name).toBe("Previously Modified Exercise");
    expect(settings?.builtinCatalogVersion).toBe(1);

    // Only missing builtin exercises should be added.
    expect(await database.exercises.count()).toBe(builtinExercises.length);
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

    expect(await database.exercises.count()).toBe(builtinExercises.length - 1);

    const settings = await database.appSettings.get("app");

    expect(settings?.builtinCatalogVersion).toBe(1);
  });
});
