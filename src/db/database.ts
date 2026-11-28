import Dexie, { type EntityTable } from "dexie";

import type {
  WorkoutPlan, Workout, ExerciseRecord, ExerciseConfiguration, ExerciseConfigurationRecord,
  WorkoutSession, SessionExercise, SessionExerciseRecord, AppSettings, ExerciseImage, LegacyExerciseRecord,
} from "./entities";
import { normalizeLegacyConfiguration, normalizeLegacyExercise, normalizeLegacySessionExercise } from "./legacy-records";

export type AppDatabase = Dexie & {
  workoutPlans: EntityTable<WorkoutPlan, "id">;
  workouts: EntityTable<Workout, "id">;
  exercises: EntityTable<ExerciseRecord, "id">;
  exerciseConfigurations: EntityTable<ExerciseConfigurationRecord, "id">;
  workoutSessions: EntityTable<WorkoutSession, "id">;
  sessionExercises: EntityTable<SessionExerciseRecord, "id">;
  appSettings: EntityTable<AppSettings, "id">;
  exerciseImages: EntityTable<ExerciseImage, "id">;
};

export const v1Stores = {
  workoutPlans: "id, createdAt",
  workouts: "id, planId, [planId+order], *weekdays",
  exercises: "id, name, muscleGroup, equipment, imageId, type",
  exerciseConfigurations: "id, workoutId, exerciseId, [workoutId+order]",
  workoutSessions: "id, workoutId, status, startedAt, scheduledDate",
  sessionExercises: "id, sessionId, [sessionId+order]",
  appSettings: "id",
  exerciseImages: "id",
};

export function createDatabase(name: string): AppDatabase {
  const database = new Dexie(name) as AppDatabase;

  database.version(1).stores(v1Stores);
  database.version(2).stores(v1Stores).upgrade(async (transaction) => {
    await transaction.table<LegacyExerciseRecord>("exercises").toCollection()
      .modify((record) => { Object.assign(record, normalizeLegacyExercise(record)); });
    await transaction.table<ExerciseConfiguration>("exerciseConfigurations").toCollection()
      .modify((record) => { Object.assign(record, normalizeLegacyConfiguration(record)); });
    await transaction.table<SessionExercise>("sessionExercises").toCollection()
      .modify((record) => { Object.assign(record, normalizeLegacySessionExercise(record)); });
  });

  return database;
}

export const db = createDatabase("Workouts");
