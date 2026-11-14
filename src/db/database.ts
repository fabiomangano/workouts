import Dexie, { type EntityTable } from "dexie";

import type {
  WorkoutPlan,
  Workout,
  Exercise,
  ExerciseConfiguration,
  WorkoutSession,
  AppSettings,
  ExerciseImage,
} from "./entities";

export const db = new Dexie("Workouts") as Dexie & {
  workoutPlans: EntityTable<WorkoutPlan, "id">;
  workouts: EntityTable<Workout, "id">;
  exercises: EntityTable<Exercise, "id">;
  exerciseConfigurations: EntityTable<ExerciseConfiguration, "id">;
  workoutSessions: EntityTable<WorkoutSession, "id">;
  appSettings: EntityTable<AppSettings, "id">;
  exerciseImages: EntityTable<ExerciseImage, "id">;
};

db.version(1).stores({
  workoutPlans: "id, startDate",

  workouts: "id, planId, [planId+order], *weekdays",

  exercises: "id, name, muscleGroup, equipment, imageId",

  exerciseConfigurations: "id, workoutId, exerciseId, [workoutId+order]",

  workoutSessions: "id, workoutId, status, startedAt, scheduledDate",

  appSettings: "id",

  exerciseImages: "id",
});
