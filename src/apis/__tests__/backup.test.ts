import { afterEach, beforeEach, describe, expect, it } from "vitest";
import JSZip from "jszip";

import { createBackupApi } from "../backup";
import { createBackupFixture } from "../../db/__tests__/fixtures/backup";
import {
  createTestDatabase,
  deleteTestDatabase,
} from "../../db/__tests__/helpers/database";
import { seedDatabase } from "../../db/__tests__/helpers/seed";
import type { AppDatabase } from "../../db/database";

describe("backupApi", () => {
  let database: AppDatabase;

  beforeEach(() => {
    database = createTestDatabase();
  });

  afterEach(async () => {
    await deleteTestDatabase(database);
  });

  it("exports all database entities into a ZIP archive", async () => {
    // Arrange: create and persist a representative dataset.
    const fixture = await createBackupFixture();

    await seedDatabase(database, fixture);

    const api = createBackupApi(database);

    // Act: export the database.
    const backup = await api.exportAll();

    // Assert: inspect the generated ZIP independently of restoreAll.
    const zip = await JSZip.loadAsync(backup);

    const manifestFile = zip.file("manifest.json");
    const dataFile = zip.file("data.json");
    const imageFile = zip.file("images/image-1");

    expect(manifestFile).not.toBeNull();
    expect(dataFile).not.toBeNull();
    expect(imageFile).not.toBeNull();

    const manifest = JSON.parse(await manifestFile!.async("string"));

    expect(manifest).toMatchObject({
      type: "gym-tracker-backup",
      formatVersion: 2,
    });

    expect(typeof manifest.exportedAt).toBe("string");
    expect(Number.isNaN(Date.parse(manifest.exportedAt))).toBe(false);

    const data = JSON.parse(await dataFile!.async("string"));

    expect(data.workoutPlans).toEqual(fixture.workoutPlans);
    expect(data.workouts).toEqual(fixture.workouts);
    expect(data.exercises).toEqual(fixture.exercises);
    expect(data.exerciseConfigurations).toEqual(fixture.exerciseConfigurations);
    expect(data.workoutSessions).toEqual(fixture.workoutSessions);
    expect(data.appSettings).toEqual(fixture.appSettings);

    // Image binaries must be stored separately from data.json.
    expect(data.exerciseImages).toEqual([
      {
        id: "image-1",
        mimeType: "image/png",
      },
    ]);

    // Verify the exported image matches the original byte-for-byte.

    const exportedImage = await imageFile!.async("uint8array");

    const originalImage = fixture.exerciseImages[0].data;

    expect(exportedImage).toEqual(originalImage);
  });

  it("restores all database entities from a ZIP backup", async () => {
    // Arrange: populate the database.
    const fixture = await createBackupFixture();
    await seedDatabase(database, fixture);

    const api = createBackupApi(database);

    // Export the current database.
    const backup = await api.exportAll();

    // Clear all tables to simulate an empty database.
    await database.transaction("rw", database.tables, async () => {
      for (const table of database.tables) {
        await table.clear();
      }
    });

    // Verify that the database is empty before restoring.
    for (const table of database.tables) {
      expect(await table.count()).toBe(0);
    }

    // Act: restore the backup.
    const file = new File([backup], "backup.zip", {
      type: "application/zip",
    });

    await api.restoreAll(file);

    // Assert: all entities have been restored.
    expect(await database.workoutPlans.toArray()).toEqual(fixture.workoutPlans);

    expect(await database.workouts.toArray()).toEqual(fixture.workouts);

    expect(await database.exercises.toArray()).toEqual(fixture.exercises);

    expect(await database.exerciseConfigurations.toArray()).toEqual(
      fixture.exerciseConfigurations,
    );

    expect(await database.workoutSessions.toArray()).toEqual(
      fixture.workoutSessions,
    );

    expect(await database.appSettings.toArray()).toEqual(fixture.appSettings);

    // Verify image metadata and binary content.
    const restoredImages = await database.exerciseImages.toArray();

    expect(restoredImages).toHaveLength(fixture.exerciseImages.length);

    expect(restoredImages[0].id).toBe(fixture.exerciseImages[0].id);
    expect(restoredImages[0].mimeType).toBe(fixture.exerciseImages[0].mimeType);

    expect(restoredImages[0].data).toEqual(fixture.exerciseImages[0].data);
  });

  it("preserves existing data when restoring an invalid backup", async () => {
    // Arrange: populate the database with existing data.
    const fixture = await createBackupFixture();
    await seedDatabase(database, fixture);

    const api = createBackupApi(database);

    // Create a ZIP with an invalid manifest.
    const zip = new JSZip();

    zip.file(
      "manifest.json",
      JSON.stringify({
        type: "invalid-backup",
        formatVersion: 2,
        exportedAt: new Date().toISOString(),
      }),
    );

    zip.file("data.json", JSON.stringify({}));

    const invalidBackup = await zip.generateAsync({
      type: "blob",
    });

    const file = new File([invalidBackup], "invalid-backup.zip", {
      type: "application/zip",
    });

    // Act: restoring an invalid backup must fail.
    await expect(api.restoreAll(file)).rejects.toThrow();

    // Assert: existing data must remain unchanged.
    expect(await database.workoutPlans.toArray()).toEqual(fixture.workoutPlans);

    expect(await database.workouts.toArray()).toEqual(fixture.workouts);

    expect(await database.exercises.toArray()).toEqual(fixture.exercises);

    expect(await database.exerciseConfigurations.toArray()).toEqual(
      fixture.exerciseConfigurations,
    );

    expect(await database.workoutSessions.toArray()).toEqual(
      fixture.workoutSessions,
    );

    expect(await database.appSettings.toArray()).toEqual(fixture.appSettings);

    expect(await database.exerciseImages.toArray()).toEqual(
      fixture.exerciseImages,
    );
  });

  it("preserves existing data when the ZIP archive is corrupted", async () => {
    // Arrange: populate the database.
    const fixture = await createBackupFixture();
    await seedDatabase(database, fixture);

    const api = createBackupApi(database);

    // Create a file that is not a valid ZIP archive.
    const corruptedBackup = new File(
      ["this is not a valid ZIP archive"],
      "corrupted-backup.zip",
      { type: "application/zip" },
    );

    // Act: restoration must fail.
    await expect(api.restoreAll(corruptedBackup)).rejects.toThrow();

    // Assert: all existing data must remain unchanged.
    expect(await database.workoutPlans.toArray()).toEqual(fixture.workoutPlans);

    expect(await database.workouts.toArray()).toEqual(fixture.workouts);

    expect(await database.exercises.toArray()).toEqual(fixture.exercises);

    expect(await database.exerciseConfigurations.toArray()).toEqual(
      fixture.exerciseConfigurations,
    );

    expect(await database.workoutSessions.toArray()).toEqual(
      fixture.workoutSessions,
    );

    expect(await database.appSettings.toArray()).toEqual(fixture.appSettings);

    expect(await database.exerciseImages.toArray()).toEqual(
      fixture.exerciseImages,
    );
  });

  it("preserves existing data when a backup image is missing", async () => {
    // Arrange: populate the database.
    const fixture = await createBackupFixture();
    await seedDatabase(database, fixture);

    const api = createBackupApi(database);

    // Generate a valid backup.
    const backup = await api.exportAll();
    const zip = await JSZip.loadAsync(backup);

    // Remove the image while keeping its metadata in data.json.
    zip.remove("images/image-1");

    const modifiedBackup = await zip.generateAsync({
      type: "blob",
    });

    const file = new File([modifiedBackup], "missing-image.zip", {
      type: "application/zip",
    });

    // Act: restoration must reject the incomplete backup.
    await expect(api.restoreAll(file)).rejects.toThrow();

    // Assert: all existing data must remain unchanged.
    expect(await database.workoutPlans.toArray()).toEqual(fixture.workoutPlans);

    expect(await database.workouts.toArray()).toEqual(fixture.workouts);

    expect(await database.exercises.toArray()).toEqual(fixture.exercises);

    expect(await database.exerciseConfigurations.toArray()).toEqual(
      fixture.exerciseConfigurations,
    );

    expect(await database.workoutSessions.toArray()).toEqual(
      fixture.workoutSessions,
    );

    expect(await database.appSettings.toArray()).toEqual(fixture.appSettings);

    expect(await database.exerciseImages.toArray()).toEqual(
      fixture.exerciseImages,
    );
  });

  it("replaces existing database data when restoring a valid backup", async () => {
    // Arrange: create the data that will be included in the backup.
    const fixture = await createBackupFixture();
    await seedDatabase(database, fixture);

    const api = createBackupApi(database);
    const backup = await api.exportAll();

    // Simulate changes made after the backup was created.
    await database.workoutPlans.put({
      ...fixture.workoutPlans[0],
      name: "Modified Workout Plan",
    });

    await database.exercises.put({
      ...fixture.exercises[0],
      name: "Modified Exercise",
    });

    // Add a record that does not exist in the backup.
    await database.workoutPlans.add({
      ...fixture.workoutPlans[0],
      id: "plan-extra",
      name: "Extra Workout Plan",
    });

    // Verify that the current database differs from the backup.
    expect(await database.workoutPlans.count()).toBe(2);

    expect((await database.exercises.get("exercise-1"))?.name).toBe(
      "Modified Exercise",
    );

    // Act: restore the original backup.
    const file = new File([backup], "backup.zip", {
      type: "application/zip",
    });

    await api.restoreAll(file);

    // Assert: the original data must replace the current database.
    expect(await database.workoutPlans.toArray()).toEqual(fixture.workoutPlans);

    expect(await database.workouts.toArray()).toEqual(fixture.workouts);

    expect(await database.exercises.toArray()).toEqual(fixture.exercises);

    expect(await database.exerciseConfigurations.toArray()).toEqual(
      fixture.exerciseConfigurations,
    );

    expect(await database.workoutSessions.toArray()).toEqual(
      fixture.workoutSessions,
    );

    expect(await database.appSettings.toArray()).toEqual(fixture.appSettings);

    expect(await database.exerciseImages.toArray()).toEqual(
      fixture.exerciseImages,
    );

    // Records created after the backup must no longer exist.
    expect(await database.workoutPlans.get("plan-extra")).toBeUndefined();
  });
});
