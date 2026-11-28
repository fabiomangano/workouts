import { afterEach, beforeEach, describe, expect, it } from "vitest";
import JSZip from "jszip";

import { createBackupApi } from "../backup";
import { BUILTIN_CATALOG_VERSION, catalogMigrations } from "../../data/exercises";
import { v1 } from "../../data/exercises/versions/v1";
import { migrateCatalog } from "../../db/catalog-migrations";
import { createBackupFixture as createBaseFixture } from "../../db/__tests__/fixtures/backup";
import { createLegacyFixture, legacyArchive } from "../../db/__tests__/fixtures/legacy";
import {
  createTestDatabase,
  deleteTestDatabase,
} from "../../db/__tests__/helpers/database";
import { seedDatabase } from "../../db/__tests__/helpers/seed";
import type { AppDatabase } from "../../db/database";
import { createExerciseApi } from "../exercise";

async function createBackupFixture() {
  const fixture = await createBaseFixture();
  fixture.appSettings[0].builtinCatalogVersion = BUILTIN_CATALOG_VERSION;
  return fixture;
}

describe("backupApi", () => {
  let database: AppDatabase;

  beforeEach(() => {
    database = createTestDatabase();
  });

  afterEach(async () => {
    await deleteTestDatabase(database);
  });

  it("exports all database entities into a ZIP archive", async () => {
    const fixture = await createBackupFixture();
    await seedDatabase(database, fixture);

    const api = createBackupApi(database);
    const backup = await api.exportAll();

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
      formatVersion: 7,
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

    // The backup must preserve the builtin catalog version.
    expect(data.appSettings).toHaveLength(1);
    expect(data.appSettings[0].builtinCatalogVersion).toBe(BUILTIN_CATALOG_VERSION);

    // Image binaries must be stored separately from data.json.
    expect(data.exerciseImages).toEqual([
      {
        id: "image-1",
        mimeType: "image/png",
      },
    ]);

    const exportedImage = await imageFile!.async("uint8array");
    const originalImage = fixture.exerciseImages[0].data;

    expect(exportedImage).toEqual(originalImage);
  });

  it("restores all database entities from a ZIP backup", async () => {
    const fixture = await createBackupFixture();
    await seedDatabase(database, fixture);

    const api = createBackupApi(database);
    const backup = await api.exportAll();

    // Clear all tables to simulate an empty database.
    await database.transaction("rw", database.tables, async () => {
      for (const table of database.tables) {
        await table.clear();
      }
    });

    for (const table of database.tables) {
      expect(await table.count()).toBe(0);
    }

    const file = new File([backup], "backup.zip", {
      type: "application/zip",
    });

    await api.restoreAll(file);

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

    const restoredImages = await database.exerciseImages.toArray();

    expect(restoredImages).toHaveLength(fixture.exerciseImages.length);
    expect(restoredImages[0].id).toBe(fixture.exerciseImages[0].id);
    expect(restoredImages[0].mimeType).toBe(fixture.exerciseImages[0].mimeType);
    expect(restoredImages[0].data).toEqual(fixture.exerciseImages[0].data);
  });

  it("restores a v5 backup without overrides and round-trips a plan with a goal", async () => {
    const fixture = await createBackupFixture();
    await seedDatabase(database, fixture);
    const api = createBackupApi(database);
    const legacyZip = await legacyArchive(5, await createLegacyFixture());
    const legacy = await legacyZip.generateAsync({ type: "blob" });
    const plan = fixture.workoutPlans[0];

    await database.workoutPlans.update(plan.id, { goal: "recomposition" });
    const withGoal = await api.exportAll();

    await api.restoreAll(new File([legacy], "legacy.zip"));
    expect(await database.workoutPlans.get(plan.id)).not.toHaveProperty("goal");
    expect(await database.exercises.get("builtin-plank")).not.toHaveProperty("overrides");

    await api.restoreAll(new File([withGoal], "goal.zip"));
    expect(await database.workoutPlans.get(plan.id)).toMatchObject({ goal: "recomposition" });
  });

  it.each([4, 8])("rejects format %s before replacing local data", async (formatVersion) => {
    const fixture = await createBackupFixture();
    await seedDatabase(database, fixture);
    const api = createBackupApi(database);
    const zip = await JSZip.loadAsync(await api.exportAll());
    const manifest = JSON.parse(await zip.file("manifest.json")!.async("string"));
    zip.file("manifest.json", JSON.stringify({ ...manifest, formatVersion }));
    const incoming = await zip.generateAsync({ type: "blob" });
    await expect(api.restoreAll(new File([incoming], "incompatible.zip"))).rejects.toThrow(/non è compatibile|più recente/);
    expect(await database.workoutPlans.toArray()).toEqual(fixture.workoutPlans);
  });

  it("restores overrides and both images while advancing the original catalog version", async () => {
    const fixture = await createBackupFixture();
    await migrateCatalog(database, catalogMigrations.slice(0, 2));
    const id = "builtin-pull-up";
    const image = fixture.exerciseImages[0];
    await database.exerciseImages.bulkAdd([{ ...image, id: "catalog-image" }, { ...image, id: "personal-image" }]);
    await database.exercises.update(id, {
      imageId: "catalog-image",
      overrides: { name: "Trazioni locali", aliases: [], videoUrl: null, imageId: "personal-image" },
    });
    const catalogBefore = await database.exercises.get(id);
    const settingsBefore = await database.appSettings.get("app");

    const api = createBackupApi(database);
    const backup = await api.exportAll();
    const zip = await JSZip.loadAsync(backup);
    expect(zip.file("images/catalog-image")).not.toBeNull();
    expect(zip.file("images/personal-image")).not.toBeNull();
    await database.exercises.update(id, { name: "Da sostituire" });
    await api.restoreAll(new File([backup], "overrides.zip"));
    expect(await database.appSettings.get("app")).toMatchObject({
      builtinCatalogVersion: BUILTIN_CATALOG_VERSION, updatedAt: settingsBefore?.updatedAt,
    });
    expect(await database.exercises.get(id)).toMatchObject({
      name: "Trazioni alla sbarra", imageId: "catalog-image", videoUrl: "https://www.youtube.com/shorts/9rckBLbVe8c",
      updatedAt: catalogBefore?.updatedAt,
      overrides: { name: "Trazioni locali", aliases: [], videoUrl: null, imageId: "personal-image" },
    });
    expect(await createExerciseApi(database).getById(id)).toMatchObject({
      name: "Trazioni locali", aliases: [], videoUrl: undefined, imageId: "personal-image",
    });
    expect(await database.exerciseImages.count()).toBe(2);
  });

  it.each(["forbidden-field", "missing-image", "legacy-overrides"] as const)("rejects invalid overrides in a %s archive atomically", async (scenario) => {
    const fixture = await createBackupFixture();
    await seedDatabase(database, fixture);
    const api = createBackupApi(database);
    const zip = scenario === "legacy-overrides"
      ? await legacyArchive(5, await createLegacyFixture())
      : await JSZip.loadAsync(await api.exportAll());
    const data = JSON.parse(await zip.file("data.json")!.async("string"));
    data.workoutPlans[0].name = "Da rifiutare";
    data.exercises[0].overrides = scenario === "forbidden-field" ? { id: "other" } : { imageId: "missing" };
    zip.file("data.json", JSON.stringify(data));
    await expect(api.restoreAll(new File([await zip.generateAsync({ type: "blob" })], "invalid.zip"))).rejects.toThrow();
    expect(await database.exercises.toArray()).toEqual(fixture.exercises);
    expect(await database.workoutPlans.toArray()).toEqual(fixture.workoutPlans);
    expect(await database.exerciseImages.toArray()).toEqual(fixture.exerciseImages);
  });

  it.each(["older", "newer", "collision"] as const)("handles a %s catalog atomically on restore", async (scenario) => {
    const fixture = await createBackupFixture();
    await seedDatabase(database, fixture);
    const api = createBackupApi(database);
    const zip = await JSZip.loadAsync(await api.exportAll());
    const data = JSON.parse(await zip.file("data.json")!.async("string"));
    data.appSettings[0].builtinCatalogVersion = scenario === "newer" ? BUILTIN_CATALOG_VERSION + 1 : 0;
    data.workoutPlans[0].name = "Incoming plan";
    if (scenario === "collision") data.exercises.push({ ...data.exercises[0], id: "builtin-bench-press" });
    zip.file("data.json", JSON.stringify(data));
    const incoming = new File([await zip.generateAsync({ type: "blob" })], "catalog.zip");

    if (scenario === "older") {
      await api.restoreAll(incoming);
      expect(await database.appSettings.get("app")).toMatchObject({ builtinCatalogVersion: BUILTIN_CATALOG_VERSION });
      expect(await database.exercises.get("builtin-bench-press")).toMatchObject({ source: "builtin" });
      expect((await database.workoutPlans.toArray())[0].name).toBe("Incoming plan");
    } else {
      await expect(api.restoreAll(incoming)).rejects.toThrow(scenario === "newer" ? "catalogo più recente" : "ID già presente");
      expect(await database.workoutPlans.toArray()).toEqual(fixture.workoutPlans);
      expect(await database.exercises.toArray()).toEqual(fixture.exercises);
    }
  });

  it("upgrades a v1 backup and preserves technique fields on subsequent backup round trips", async () => {
    await migrateCatalog(database, [v1]);
    const api = createBackupApi(database);
    const original = await api.exportAll();
    await api.restoreAll(new File([original], "catalog-v1.zip"));
    const enriched = await database.exercises.get("builtin-bench-press");
    expect(enriched).toMatchObject({
      aliases: ["Panca piana bilanciere", "Barbell bench press", "Bench press"],
      secondaryMuscles: ["triceps", "shoulders"],
      instructions: expect.any(Array),
      commonMistakes: expect.any(Array),
    });
    const enrichedBackup = await api.exportAll();
    await database.exercises.update("builtin-bench-press", { aliases: ["Changed alias"] });
    await api.restoreAll(new File([enrichedBackup], "catalog-v2.zip"));
    expect(await database.exercises.get("builtin-bench-press")).toEqual(enriched);
  });

  it("preserves existing data when restoring an invalid backup", async () => {
    const fixture = await createBackupFixture();
    await seedDatabase(database, fixture);

    const api = createBackupApi(database);
    const zip = new JSZip();

    zip.file(
      "manifest.json",
      JSON.stringify({
        type: "invalid-backup",
        formatVersion: 3,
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

    await expect(api.restoreAll(file)).rejects.toThrow();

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
    const fixture = await createBackupFixture();
    await seedDatabase(database, fixture);

    const api = createBackupApi(database);

    const corruptedBackup = new File(
      ["this is not a valid ZIP archive"],
      "corrupted-backup.zip",
      { type: "application/zip" },
    );

    await expect(api.restoreAll(corruptedBackup)).rejects.toThrow();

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
    const fixture = await createBackupFixture();
    await seedDatabase(database, fixture);

    const api = createBackupApi(database);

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

    await expect(api.restoreAll(file)).rejects.toThrow();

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

    await database.workoutPlans.add({
      ...fixture.workoutPlans[0],
      id: "plan-extra",
      name: "Extra Workout Plan",
    });

    expect(await database.workoutPlans.count()).toBe(2);
    expect((await database.exercises.get("exercise-1"))?.name).toBe(
      "Modified Exercise",
    );

    const file = new File([backup], "backup.zip", {
      type: "application/zip",
    });

    await api.restoreAll(file);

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

    expect(await database.workoutPlans.get("plan-extra")).toBeUndefined();
  });

  it("rejects backups without builtinCatalogVersion", async () => {
    const fixture = await createBackupFixture();
    await seedDatabase(database, fixture);

    const api = createBackupApi(database);
    const backup = await api.exportAll();
    const zip = await JSZip.loadAsync(backup);

    const dataFile = zip.file("data.json");
    expect(dataFile).not.toBeNull();

    const data = JSON.parse(await dataFile!.async("string"));

    // Simulate a backup missing the catalog initialization state.
    delete data.appSettings[0].builtinCatalogVersion;

    zip.file("data.json", JSON.stringify(data));

    const invalidBackup = await zip.generateAsync({
      type: "blob",
    });

    const file = new File([invalidBackup], "invalid-settings.zip", {
      type: "application/zip",
    });

    await expect(api.restoreAll(file)).rejects.toThrow();

    // Existing data must remain unchanged.
    expect(await database.exercises.toArray()).toEqual(fixture.exercises);
    expect(await database.appSettings.toArray()).toEqual(fixture.appSettings);
  });

  it("preserves deleted builtin exercises after backup restoration", async () => {
    const fixture = await createBackupFixture();
    await seedDatabase(database, fixture);

    const api = createBackupApi(database);

    // Create a builtin exercise not referenced by any workout.
    const builtin = {
      ...fixture.exercises[0],
      id: "builtin-test-deletion",
      name: "Builtin Test Exercise",
      source: "builtin" as const,
    };

    await database.exercises.add(builtin);

    // Delete the builtin before exporting.
    await database.exercises.delete(builtin.id);

    const backup = await api.exportAll();

    // Simulate the exercise being added again after the backup.
    await database.exercises.add(builtin);

    // Restore the backup containing the deletion.
    const file = new File([backup], "backup.zip", {
      type: "application/zip",
    });

    await api.restoreAll(file);

    // The deleted builtin must remain absent.
    expect(await database.exercises.get(builtin.id)).toBeUndefined();

    // Its absence must not reset the catalog initialization state.
    const settings = await database.appSettings.get("app");

    expect(settings?.builtinCatalogVersion).toBe(BUILTIN_CATALOG_VERSION);
  });
});
