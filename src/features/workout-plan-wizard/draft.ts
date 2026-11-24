import { v4 as uuidv4 } from "uuid";
import type { AppSettings, Exercise, ExerciseSet } from "../../db";

export interface DraftExercise {
  exercise: Exercise;
  restSeconds: number;
  notes: string;
  sets: ExerciseSet[];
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

export function newSet(reps: number, weightKg: number | null = null): ExerciseSet {
  return { id: uuidv4(), reps, weightKg };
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
  return [...selected, previous.find((item) => item.exercise.id === exercise.id) ?? {
    exercise,
    restSeconds: settings.defaultRestSeconds,
    notes: "",
    sets: Array.from({ length: settings.defaultSets }, () => newSet(settings.defaultReps)),
  }];
}
