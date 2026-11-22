import Dexie, { type EntityTable } from "dexie";

import type {
  WorkoutPlan,
  Workout,
  Exercise,
  ExerciseConfiguration,
  WorkoutSession,
  SessionExercise,
  AppSettings,
  ExerciseImage,
} from "./entities";

export type AppDatabase = Dexie & {
  workoutPlans: EntityTable<WorkoutPlan, "id">;
  workouts: EntityTable<Workout, "id">;
  exercises: EntityTable<Exercise, "id">;
  exerciseConfigurations: EntityTable<ExerciseConfiguration, "id">;
  workoutSessions: EntityTable<WorkoutSession, "id">;
  sessionExercises: EntityTable<SessionExercise, "id">;
  appSettings: EntityTable<AppSettings, "id">;
  exerciseImages: EntityTable<ExerciseImage, "id">;
};

export function createDatabase(name: string): AppDatabase {
  const database = new Dexie(name) as AppDatabase;

  database.version(1).stores({
    workoutPlans: "id, startDate",
    workouts: "id, planId, [planId+order], *weekdays",
    exercises: "id, name, muscleGroup, equipment, imageId, type",
    exerciseConfigurations: "id, workoutId, exerciseId, [workoutId+order]",
    workoutSessions: "id, workoutId, status, startedAt, scheduledDate",
    sessionExercises: "id, sessionId, [sessionId+order]",
    appSettings: "id",
    exerciseImages: "id",
  });

  return database;
}

export const db = createDatabase("Workouts");
