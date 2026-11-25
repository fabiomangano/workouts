import { db } from "./index";
import type { AppDatabase } from "./database";
import { migrateCatalog } from "./catalog-migrations";

export async function initializeDatabase(database: AppDatabase = db): Promise<void> {
  await database.open();
  await migrateCatalog(database);
}
