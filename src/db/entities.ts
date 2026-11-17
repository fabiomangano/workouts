/**
 * Represents a workout plan containing one or more workouts.
 * Defines its validity period and whether it is currently active.
 */
export interface WorkoutPlan {
  id: string;
  name: string;
  startDate: string;
  endDate?: string;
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
export interface Exercise {
  id: string;
  name: string;
  type: ExerciseType;
  source: ExerciseSource;
  muscleGroup: string;
  equipment: string;
  secondaryMuscles?: string[];
  description?: string;
  videoUrl?: string;
  imageId?: string;
  createdAt: string;
  updatedAt: string;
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
 * Represents an individual workout session.
 * Tracks its lifecycle and completed sets without storing
 * historical exercise performance data.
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
  /** Last visited exercise configuration, used to resume a session. */
  lastExerciseConfigId?: string;
  /** Maps exercise configuration IDs to completed set IDs. */
  completedSets: Record<string, string[]>;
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
