import { describe, expect, it } from "vitest";
import { createTestDatabase, deleteTestDatabase } from "./helpers/database";
import { createBackupFixture } from "./fixtures/backup";
import { seedDatabase } from "./helpers/seed";

describe("IndexedDB browser integration", () => {
  it("should persist and retrieve data using native IndexedDB", async () => {
    const databaseName = `gym-tracker-test-${crypto.randomUUID()}`;

    const openRequest = indexedDB.open(databaseName, 1);

    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      openRequest.onupgradeneeded = () => {
        openRequest.result.createObjectStore("items", {
          keyPath: "id",
        });
      };

      openRequest.onsuccess = () => resolve(openRequest.result);
      openRequest.onerror = () => reject(openRequest.error);
    });

    try {
      const item = {
        id: "exercise-1",
        name: "Squat",
      };

      const writeTransaction = db.transaction("items", "readwrite");
      writeTransaction.objectStore("items").put(item);

      await new Promise<void>((resolve, reject) => {
        writeTransaction.oncomplete = () => resolve();
        writeTransaction.onerror = () => reject(writeTransaction.error);
        writeTransaction.onabort = () => reject(writeTransaction.error);
      });

      const readTransaction = db.transaction("items", "readonly");
      const readRequest = readTransaction.objectStore("items").get(item.id);

      const result = await new Promise<unknown>((resolve, reject) => {
        readRequest.onsuccess = () => resolve(readRequest.result);
        readRequest.onerror = () => reject(readRequest.error);
      });

      expect(result).toEqual(item);
    } finally {
      db.close();

      await new Promise<void>((resolve, reject) => {
        const deleteRequest = indexedDB.deleteDatabase(databaseName);

        const timeout = setTimeout(() => {
          reject(new Error("Database deletion timed out after 5 seconds"));
        }, 5000);

        deleteRequest.onsuccess = () => {
          clearTimeout(timeout);
          resolve();
        };

        deleteRequest.onerror = () => {
          clearTimeout(timeout);
          reject(deleteRequest.error);
        };

        deleteRequest.onblocked = () => {
          console.warn(
            `Database deletion temporarily blocked: ${databaseName}`,
          );
        };
      });
    }
  });

  it("rolls back all changes when a database transaction fails", async () => {
    const database = createTestDatabase();

    try {
      const fixture = await createBackupFixture();
      await seedDatabase(database, fixture);

      await expect(
        database.transaction("rw", database.tables, async () => {
          await database.workoutPlans.clear();
          await database.workouts.clear();

          // Simulate an unexpected failure after data deletion.
          throw new Error("Simulated transaction failure");
        }),
      ).rejects.toThrow("Simulated transaction failure");

      // Verify that the transaction was rolled back.
      expect(await database.workoutPlans.toArray()).toEqual(
        fixture.workoutPlans,
      );

      expect(await database.workouts.toArray()).toEqual(fixture.workouts);
    } finally {
      await deleteTestDatabase(database);
    }
  });
});
