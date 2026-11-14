import { createDatabase, type AppDatabase } from "../../database";

export function createTestDatabase(): AppDatabase {
  return createDatabase(`WorkoutsTest-${crypto.randomUUID()}`);
}

export async function clearTestDatabase(database: AppDatabase): Promise<void> {
  await database.transaction("rw", database.tables, async () => {
    await Promise.all(database.tables.map((table) => table.clear()));
  });
}

export async function deleteTestDatabase(database: AppDatabase): Promise<void> {
  await database.delete();
}
