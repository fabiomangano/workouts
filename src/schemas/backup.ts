import { z } from "zod";
import { workoutPlanGoals } from "../constants/workout-plan";

const idSchema = z.string().min(1);
const timestampSchema = z.iso.datetime({ offset: true });
const dateSchema = z.iso.date();

const workoutPlanSchema = z.strictObject({
  id: idSchema,
  name: z.string().min(1),
  goal: z.enum(workoutPlanGoals).nullable().optional(),
  durationWeeks: z.number().int().positive().nullable(),
  startDate: dateSchema.optional(),
  isActive: z.boolean(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});

const workoutSchema = z.strictObject({
  id: idSchema,
  planId: idSchema,
  name: z.string().min(1),
  order: z.number().int().nonnegative(),
  weekdays: z.array(z.number().int().min(1).max(7)),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});

const exerciseSchema = z.strictObject({
  id: idSchema,
  name: z.string().min(1),
  muscleGroup: z.string(),
  equipment: z.string(),
  secondaryMuscles: z.array(z.string()).optional(),
  description: z.string().optional(),
  instructions: z.array(z.string()).optional(),
  commonMistakes: z.array(z.string()).optional(),
  aliases: z.array(z.string()).optional(),
  videoUrl: z.string().optional(),
  imageId: idSchema.optional(),
  type: z.enum(["strength", "mobility", "stretching"]),
  source: z.enum(["builtin", "custom"]),
  isArchived: z.boolean().optional(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});

const exerciseOverridesSchema = exerciseSchema.pick({
  name: true, type: true, muscleGroup: true, equipment: true, secondaryMuscles: true,
  description: true, instructions: true, commonMistakes: true, aliases: true, videoUrl: true, imageId: true,
}).extend({
  description: z.string().nullable(),
  videoUrl: z.string().nullable(),
  imageId: idSchema.nullable(),
}).partial();

const exerciseSetSchema = z.strictObject({
  id: idSchema,
  reps: z.number().int().nonnegative(),
  weightKg: z.number().nonnegative().nullable(),
});

const exerciseConfigurationSchema = z.strictObject({
  id: idSchema,
  workoutId: idSchema,
  exerciseId: idSchema,
  order: z.number().int().nonnegative(),
  restSeconds: z.number().int().nonnegative(),
  notes: z.string().optional(),
  sets: z.array(exerciseSetSchema),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});

const workoutSessionSchema = z.strictObject({
  id: idSchema,
  workoutId: idSchema.optional(),
  workoutName: z.string(),
  scheduledDate: dateSchema.optional(),
  startedAt: timestampSchema,
  endedAt: timestampSchema.optional(),
  status: z.enum(["in_progress", "completed", "cancelled"]),
  lastSessionExerciseId: idSchema.optional(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});

const sessionSetSchema = exerciseSetSchema.extend({
  completed: z.boolean(),
});

const sessionExerciseSchema = z.strictObject({
  id: idSchema,
  sessionId: idSchema,
  exerciseId: idSchema,
  exerciseName: z.string(),
  order: z.number().int().nonnegative(),
  restSeconds: z.number().int().nonnegative(),
  notes: z.string().optional(),
  sessionNotes: z.string().optional(),
  equipment: z.string().optional(),
  sets: z.array(sessionSetSchema),
});

const appSettingsSchema = z.strictObject({
  id: z.literal("app"),
  builtinCatalogVersion: z.number().int().nonnegative(),
  weightIncrementKg: z.number().positive(),
  repsIncrement: z.number().int().positive(),
  restIncrementSeconds: z.number().int().positive(),
  defaultSets: z.number().int().positive(),
  defaultReps: z.number().int().positive(),
  defaultRestSeconds: z.number().int().nonnegative(),
  updatedAt: timestampSchema,
});

const exerciseImageMetadataSchema = z.strictObject({
  id: idSchema,
  mimeType: z.enum(["image/webp", "image/jpeg", "image/png"]),
});

export const backupManifestSchema = z.strictObject({
  type: z.literal("gym-tracker-backup"),
  formatVersion: z.number().int().positive(),
  exportedAt: timestampSchema,
});

export const backupDataV5Schema = z.strictObject({
  workoutPlans: z.array(workoutPlanSchema),
  workouts: z.array(workoutSchema),
  exercises: z.array(exerciseSchema),
  exerciseConfigurations: z.array(exerciseConfigurationSchema),
  workoutSessions: z.array(workoutSessionSchema),
  sessionExercises: z.array(sessionExerciseSchema),
  appSettings: z.array(appSettingsSchema),
  exerciseImages: z.array(exerciseImageMetadataSchema),
});

export const backupDataSchema = backupDataV5Schema.extend({
  exercises: z.array(exerciseSchema.extend({ overrides: exerciseOverridesSchema.optional() })),
});

export type BackupData = z.infer<typeof backupDataSchema>;
