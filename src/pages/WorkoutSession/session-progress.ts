import type { SessionExercise } from "../../db";

export function completedCount(exercise: SessionExercise) {
  return exercise.sets.filter(({ completed }) => completed).length;
}

export function isExerciseComplete(exercise: SessionExercise) {
  return exercise.sets.length > 0 && completedCount(exercise) === exercise.sets.length;
}

export function getSessionProgress(exercises: readonly SessionExercise[]) {
  return {
    completedExercises: exercises.filter(isExerciseComplete).length,
    completedSets: exercises.reduce((count, exercise) => count + completedCount(exercise), 0),
    totalSets: exercises.reduce((count, exercise) => count + exercise.sets.length, 0),
  };
}

export type SessionProgress = ReturnType<typeof getSessionProgress>;
