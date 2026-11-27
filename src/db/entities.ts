import type { WorkoutPlanGoal } from "../constants/workout-plan";
export type { WorkoutPlanGoal } from "../constants/workout-plan";

/**
 * Represents a workout plan containing one or more workouts.
 * Defines its validity period and whether it is currently active.
 */
export interface WorkoutPlan {
  id: string;
  name: string;
  goal?: WorkoutPlanGoal | null;
  durationWeeks: number | null;
  startDate?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Represents a workout belonging to a workout plan.
 * Defines its execution order and scheduled weekdays.
 */
export interface Workout {
  id: string;
  planId: string;
  name: string;
  order: number;
  /** Weekdays from 1 (Monday) to 7 (Sunday). */
  weekdays: number[];
  createdAt: string;
  updatedAt: string;
}

export type ExerciseType = "strength" | "mobility" | "stretching";

export type ExerciseSource = "builtin" | "custom";

/**
 * Represents a reusable exercise in the exercise catalog.
 * Contains general exercise information, independent of any workout.
 */
interface ExerciseFields {
  id: string;
  name: string;
  type: ExerciseType;
  source: ExerciseSource;
  isArchived?: boolean;
  muscleGroup: string;
  equipment: string;
  secondaryMuscles?: string[];
  description?: string;
  instructions?: string[];
  commonMistakes?: string[];
  aliases?: string[];
  videoUrl?: string;
  imageId?: string;
  createdAt: string;
  updatedAt: string;
}

export type ExerciseOverrides = Partial<
  Pick<ExerciseFields, "name" | "type" | "muscleGroup" | "equipment"> & {
    secondaryMuscles: string[];
    description: string | null;
    instructions: string[];
    commonMistakes: string[];
    aliases: string[];
    videoUrl: string | null;
    imageId: string | null;
  }
>;

export const effectiveExercise = Symbol("effective exercise");

export interface ExerciseRecord extends ExerciseFields {
  overrides?: ExerciseOverrides;
  readonly [effectiveExercise]?: never;
}

export interface Exercise extends ExerciseFields {
  readonly [effectiveExercise]: true;
}

/**
 * Represents a single set within an exercise configuration.
 * Defines the target repetitions and weight.
 */
export interface ExerciseSet {
  id: string;
  reps: number;
  /** Weight in kilograms; null if not specified. */
  weightKg: number | null;
}

/**
 * Represents the configuration of an exercise within a workout.
 * Defines its execution order, rest time, notes and sets.
 */
export interface ExerciseConfiguration {
  id: string;
  workoutId: string;
  exerciseId: string;
  order: number;
  restSeconds: number;
  notes?: string;
  sets: ExerciseSet[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Represents an exercise performed during a workout session.
 * Stores a snapshot independent of the original workout configuration.
 */
export interface SessionExercise {
  id: string;
  sessionId: string;
  exerciseId: string;
  exerciseName: string;
  order: number;
  restSeconds: number;
  notes?: string;
  sessionNotes?: string;
  equipment?: string;
  sets: SessionSet[];
}

/**
 * Represents an individual workout session.
 * Tracks its lifecycle and the last visited exercise.
 * Exercise performance is stored separately in SessionExercise.
 */
export interface WorkoutSession {
  id: string;
  /** Optional to preserve session history if the workout is deleted. */
  workoutId?: string;
  /** Snapshot of the workout name for historical display. */
  workoutName: string;
  /** Original scheduled date, including recovered or anticipated workouts. */
  scheduledDate?: string;
  startedAt: string;
  endedAt?: string;
  status: "in_progress" | "completed" | "cancelled";
  /** Last visited session exercise, used to resume a session. */
  lastSessionExerciseId?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Represents global application settings.
 * Stores default exercise values and adjustment increments.
 */
export interface AppSettings {
  id: "app";
  weightIncrementKg: number;
  repsIncrement: number;
  restIncrementSeconds: number;
  defaultSets: number;
  defaultReps: number;
  defaultRestSeconds: number;
  builtinCatalogVersion?: number;
  updatedAt: string;
}

export interface ExerciseImage {
  id: string;
  data: Uint8Array;
  mimeType: string;
}

/**
 * Represents a set performed during a workout session.
 * Stores actual performance independently of the planned set.
 */
export interface SessionSet {
  id: string;
  reps: number;
  weightKg: number | null;
  completed: boolean;
}
