import type { AppSettings, Exercise, ExerciseConfigurationRecord } from "../../db";
import type { ConfigurationDraft } from "../../apis/exercise-configuration";
import type { ExerciseConfigurationProfile } from "../../domain/exercises";
import { createDefaultConfiguration } from "../../domain/exercise-series";

export interface DraftExercise {
  exercise: Exercise;
  notes: string;
  profile: ExerciseConfigurationProfile;
}

export interface DraftWorkout {
  id: string;
  name: string;
  suggestedName: string;
  weekdays: number[];
  exercises: DraftExercise[];
}

export function workoutName(workout: DraftWorkout): string {
  return workout.name.trim() || workout.suggestedName;
}

export function draftExercise(exercise: Exercise, settings: AppSettings, record?: ExerciseConfigurationRecord): DraftExercise {
  return {
    exercise,
    notes: record?.notes ?? "",
    profile: record
      ? { trackingMode: record.trackingMode, scope: record.scope, sets: record.sets, restSeconds: record.restSeconds } as ExerciseConfigurationProfile
      : createDefaultConfiguration(exercise, settings),
  };
}

export function configurationDraft({ exercise, notes, profile }: DraftExercise): ConfigurationDraft {
  return { ...profile, exerciseId: exercise.id, notes: notes.trim() || undefined };
}

export function toggleExercise(
  selected: DraftExercise[],
  exercise: Exercise,
  settings: AppSettings,
  previous: DraftExercise[] = [],
): DraftExercise[] {
  if (selected.some((item) => item.exercise.id === exercise.id)) {
    return selected.filter((item) => item.exercise.id !== exercise.id);
  }
  return [...selected, previous.find((item) => item.exercise.id === exercise.id) ?? draftExercise(exercise, settings)];
}
