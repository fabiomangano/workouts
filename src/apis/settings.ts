import { db } from "../db";
import type { AppSettings } from "../db";

type SettingsChanges = Partial<
  Omit<AppSettings, "id" | "updatedAt" | "builtinCatalogVersion">
>;

export const DEFAULT_SETTINGS: AppSettings = {
  id: "app",
  builtinCatalogVersion: 0,
  weightIncrementKg: 2.5,
  repsIncrement: 1,
  restIncrementSeconds: 15,
  defaultSets: 3,
  defaultReps: 10,
  defaultRestSeconds: 90,
  updatedAt: new Date().toISOString(),
};

export const settingsApi = {
  get: (): Promise<AppSettings | undefined> => db.appSettings.get("app"),

  async getOrCreate(): Promise<AppSettings> {
    return db.transaction("rw", db.appSettings, async () => {
      const existing = await db.appSettings.get("app");

      if (existing) {
        return existing;
      }

      const settings: AppSettings = {
        ...DEFAULT_SETTINGS,
        updatedAt: new Date().toISOString(),
      };

      await db.appSettings.add(settings);

      return settings;
    });
  },

  async update(changes: SettingsChanges): Promise<AppSettings> {
    return db.transaction("rw", db.appSettings, async () => {
      const current = await db.appSettings.get("app");

      const updated: AppSettings = {
        ...(current ?? DEFAULT_SETTINGS),
        ...changes,
        id: "app",
        updatedAt: new Date().toISOString(),
      };

      await db.appSettings.put(updated);

      return updated;
    });
  },

  async reset(): Promise<AppSettings> {
    return db.transaction("rw", db.appSettings, async () => {
      const current = await db.appSettings.get("app");

      const settings: AppSettings = {
        ...DEFAULT_SETTINGS,
        builtinCatalogVersion: current?.builtinCatalogVersion,
        updatedAt: new Date().toISOString(),
      };

      await db.appSettings.put(settings);

      return settings;
    });
  },
};
