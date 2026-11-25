import type { SessionExercise } from "../../db";

export function completedCount(exercise: SessionExercise) {
  return exercise.sets.filter(({ completed }) => completed).length;
}

export function isExerciseComplete(exercise: SessionExercise) {
  return exercise.sets.length > 0 && completedCount(exercise) === exercise.sets.length;
}
