import { catalogMigrations } from "../data/exercises";
import type { CatalogMigration } from "../data/exercises/types";
import { DEFAULT_SETTINGS } from "../apis/settings";
import { startupMark, startupMeasure } from "../utils/startup-performance";
import type { AppDatabase } from "./database";

export async function migrateCatalog(database: AppDatabase, migrations: readonly CatalogMigration[] = catalogMigrations): Promise<void> {
  for (const [index, migration] of migrations.entries()) {
    if (migration.version !== index + 1) throw new Error("La sequenza delle migrazioni del catalogo non è valida.");
  }
  const latest = migrations.at(-1)?.version ?? 0;

  for (const migration of migrations) {
    await database.transaction("rw", database.exercises, database.appSettings, async () => {
      const readStarted = startupMark(`settings-read-v${migration.version}-start`);
      const settings = await database.appSettings.get("app");
      startupMeasure(`settings-read-v${migration.version}`, readStarted);
      const installed = settings?.builtinCatalogVersion ?? 0;
      if (!Number.isInteger(installed) || installed < 0 || installed > latest) {
        throw new Error("Catalogo installato incompatibile con questa versione di Workouts.");
      }
      if (installed >= migration.version) return;
      if (installed !== migration.version - 1) throw new Error("Versione del catalogo non valida.");

      const writesStarted = startupMark(`catalog-v${migration.version}-writes-start`);
      const now = new Date().toISOString();
      for (const exercise of migration.add ?? []) {
        if (await database.exercises.get(exercise.id)) {
          throw new Error(`ID già presente nel catalogo: ${exercise.id}.`);
        }
        await database.exercises.add({
          defaultTrackingMode: "reps_weight", defaultLaterality: "none",
          ...exercise, source: "builtin", createdAt: now, updatedAt: now,
        });
      }
      for (const { id, changes } of migration.update ?? []) {
        const exercise = await database.exercises.get(id);
        if (!exercise && migration.skipMissingUpdates) continue;
        if (exercise?.source !== "builtin") throw new Error(`Esercizio predefinito non trovato: ${id}.`);
        await database.exercises.update(id, { ...changes });
      }
      for (const id of migration.archive ?? []) {
        const exercise = await database.exercises.get(id);
        if (exercise?.source !== "builtin") throw new Error(`Esercizio predefinito non trovato: ${id}.`);
        await database.exercises.update(id, { isArchived: true });
      }
      for (const { id, values } of migration.defaults ?? []) {
        const exercise = await database.exercises.get(id);
        if (exercise?.source === "builtin") await database.exercises.update(id, { ...values });
      }

      startupMeasure(`catalog-v${migration.version}-exercise-writes`, writesStarted);
      const settingsStarted = startupMark(`settings-v${migration.version}-write-start`);
      await database.appSettings.put({
        ...(settings ?? DEFAULT_SETTINGS),
        builtinCatalogVersion: migration.version,
        updatedAt: settings?.updatedAt ?? now,
      });
      startupMeasure(settings ? `settings-v${migration.version}-update` : "settings-initialize", settingsStarted);
    });
  }
}
