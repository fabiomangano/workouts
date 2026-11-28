import { z } from "zod";
import { workoutPlanGoals } from "../constants/workout-plan";
import {
  exerciseTypes, executionScopeSchema, lateralities, trackingModes, type TrackingMode,
} from "../domain/exercises";
import { plannedSetSchema, sessionExerciseRecordBase, sessionExerciseRecordSchema, sessionTimerSchema } from "./session";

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

const sessionExerciseSchema = sessionExerciseRecordBase.extend({ sets: z.array(sessionSetSchema) });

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

export const backupDataV6Schema = backupDataV5Schema.extend({
  exercises: z.array(exerciseSchema.extend({ overrides: exerciseOverridesSchema.optional() })),
});

const currentExerciseSchema = exerciseSchema.extend({
  type: z.enum(exerciseTypes),
  defaultTrackingMode: z.enum(trackingModes),
  defaultLaterality: z.enum(lateralities),
  overrides: exerciseOverridesSchema.extend({
    type: z.enum(exerciseTypes).optional(),
    defaultTrackingMode: z.enum(trackingModes).optional(),
    defaultLaterality: z.enum(lateralities).optional(),
  }).optional(),
});

function configuration<Mode extends TrackingMode>(mode: Mode) {
  return exerciseConfigurationSchema.extend({
    trackingMode: z.literal(mode),
    scope: executionScopeSchema,
    sets: z.array(plannedSetSchema(mode)),
  });
}

const currentConfigurationSchema = z.discriminatedUnion("trackingMode", [
  configuration("reps_weight"), configuration("reps"), configuration("duration"), configuration("duration_weight"),
]);

export const backupDataSchema = backupDataV6Schema.extend({
  exercises: z.array(currentExerciseSchema),
  exerciseConfigurations: z.array(currentConfigurationSchema),
  workoutSessions: z.array(workoutSessionSchema.extend({
    timer: sessionTimerSchema.optional(),
    timerRevision: z.int().nonnegative().optional(),
  }).refine(({ timer, timerRevision }) => !timer || timerRevision === undefined, "Conflicting timer revisions")),
  sessionExercises: z.array(sessionExerciseRecordSchema),
  appSettings: z.array(appSettingsSchema).length(1),
});

export type BackupData = z.infer<typeof backupDataSchema>;
