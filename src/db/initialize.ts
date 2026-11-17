
import { db } from "./index";
import type { AppDatabase } from "./database";
import { builtinExercises } from "../data/exercises";
import type { AppSettings } from "./entities";

const BUILTIN_CATALOG_VERSION = 1;

const DEFAULT_SETTINGS: AppSettings = {
  id: "app",
  weightIncrementKg: 2.5,
  repsIncrement: 1,
  restIncrementSeconds: 15,
  defaultSets: 3,
  defaultReps: 10,
  defaultRestSeconds: 90,
  updatedAt: new Date().toISOString(),
};

export async function initializeDatabase(
  database: AppDatabase = db,
): Promise<void> {
  await database.open();

  await database.transaction(
    "rw",
    database.exercises,
    database.appSettings,
    async () => {
      let settings = await database.appSettings.get("app");

      if (!settings) {
        settings = {
          ...DEFAULT_SETTINGS,
          updatedAt: new Date().toISOString(),
        };

        await database.appSettings.add(settings);
      }

      const currentVersion = settings.builtinCatalogVersion ?? 0;

      if (currentVersion >= BUILTIN_CATALOG_VERSION) {
        return;
      }

      const now = new Date().toISOString();

      if (currentVersion === 0) {
        const existingIds = new Set(
          await database.exercises.toCollection().primaryKeys(),
        );

        const missingExercises = builtinExercises
          .filter((exercise) => !existingIds.has(exercise.id))
          .map((exercise) => ({
            ...exercise,
            createdAt: now,
            updatedAt: now,
          }));

        if (missingExercises.length > 0) {
          await database.exercises.bulkAdd(missingExercises);
        }
      }

      await database.appSettings.update("app", {
        builtinCatalogVersion: BUILTIN_CATALOG_VERSION,
      });
    },
  );
}
