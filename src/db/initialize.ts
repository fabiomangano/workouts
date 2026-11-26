import { db } from "./index";
import type { AppDatabase } from "./database";
import { startupMark, startupMeasure } from "../utils/startup-performance";
import { migrateCatalog } from "./catalog-migrations";

export async function initializeDatabase(database: AppDatabase = db): Promise<void> {
  const openStarted = startupMark("db-open-start");
  try {
    await database.open();
  } finally {
    startupMeasure("db-open", openStarted);
  }

  const catalogStarted = startupMark("catalog-start");
  try {
    await migrateCatalog(database);
  } finally {
    startupMeasure("catalog", catalogStarted);
  }
}

export async function resetDatabase(database: AppDatabase = db): Promise<void> {
  await database.transaction("rw", database.tables, async () => {
    await Promise.all(database.tables.map((table) => table.clear()));
    await migrateCatalog(database);
  });
}
