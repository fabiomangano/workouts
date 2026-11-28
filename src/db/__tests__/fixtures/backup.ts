import type {
  WorkoutPlan,
  Workout,
  ExerciseRecord,
  ExerciseConfigurationRecord,
  WorkoutSession,
  AppSettings,
  ExerciseImage,
} from "../../entities";

export interface BackupFixture {
  workoutPlans: WorkoutPlan[];
  workouts: Workout[];
  exercises: ExerciseRecord[];
  exerciseConfigurations: ExerciseConfigurationRecord[];
  workoutSessions: WorkoutSession[];
  appSettings: AppSettings[];
  exerciseImages: ExerciseImage[];
}

const timestamp = "2026-11-14T10:00:00.000Z";

/**
 * Generates a valid PNG image using the browser's Canvas API.
 * This avoids maintaining binary image fixtures.
 */
async function createTestImage(): Promise<Blob> {
  const canvas = document.createElement("canvas");

  canvas.width = 1;
  canvas.height = 1;

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Unable to create canvas context");
  }

  context.fillStyle = "#ff0000";
  context.fillRect(0, 0, 1, 1);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob || blob.type !== "image/png") {
        reject(new Error("Unable to generate PNG test image"));
        return;
      }

      resolve(blob);
    }, "image/png");
  });
}

/**
 * Creates a representative dataset for backup integration tests.
 * Every invocation returns fresh entities and valid PNG image bytes.
 */
export async function createBackupFixture(): Promise<BackupFixture> {
  const image = new Uint8Array(await (await createTestImage()).arrayBuffer());

  return {
    workoutPlans: [
      {
        id: "plan-1",
        name: "Full Body",
        durationWeeks: 8,
        startDate: "2026-11-01",
        isActive: true,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    ],

    workouts: [
      {
        id: "workout-1",
        planId: "plan-1",
        name: "Full Body A",
        order: 0,
        weekdays: [1, 3, 5],
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    ],

    exercises: [
      {
        id: "exercise-1",
        name: "Squat",
        type: "strength",
        defaultTrackingMode: "reps_weight",
        defaultLaterality: "none",
        source: "builtin",
        muscleGroup: "legs",
        equipment: "barbell",
        imageId: "image-1",
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    ],

    exerciseConfigurations: [
      {
        id: "configuration-1",
        workoutId: "workout-1",
        exerciseId: "exercise-1",
        order: 0,
        restSeconds: 90,
        trackingMode: "reps_weight",
        scope: { laterality: "none" },
        sets: [
          {
            id: "set-1",
            target: { mode: "reps_weight", reps: 10, weightKg: 40 },
          },
          {
            id: "set-2",
            target: { mode: "reps_weight", reps: 10, weightKg: 40 },
          },
        ],
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    ],

    workoutSessions: [
      {
        id: "session-1",
        workoutId: "workout-1",
        workoutName: "Full Body A",
        scheduledDate: "2026-11-14",
        startedAt: timestamp,
        endedAt: "2026-11-14T11:00:00.000Z",
        status: "completed",
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    ],

    appSettings: [
      {
        id: "app",
        builtinCatalogVersion: 1,
        weightIncrementKg: 2.5,
        repsIncrement: 1,
        restIncrementSeconds: 15,
        defaultSets: 3,
        defaultReps: 10,
        defaultRestSeconds: 90,
        updatedAt: timestamp,
      },
    ],

    exerciseImages: [
      {
        id: "image-1",
        mimeType: "image/png",
        data: image,
      },
    ],
  };
}
