
import type { AppDatabase } from "../../database";
import type { BackupFixture } from "../fixtures/backup";

export async function seedDatabase(
  database: AppDatabase,
  fixture: BackupFixture,
): Promise<void> {
  await database.transaction("rw", database.tables, async () => {
    await database.workoutPlans.bulkAdd(fixture.workoutPlans);
    await database.workouts.bulkAdd(fixture.workouts);
    await database.exercises.bulkAdd(fixture.exercises);
    await database.exerciseConfigurations.bulkAdd(
      fixture.exerciseConfigurations,
    );
    await database.workoutSessions.bulkAdd(fixture.workoutSessions);
    await database.appSettings.bulkAdd(fixture.appSettings);
    await database.exerciseImages.bulkAdd(fixture.exerciseImages);
  });
}
