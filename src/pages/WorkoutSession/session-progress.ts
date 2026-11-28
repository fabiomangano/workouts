import type { SessionExercise } from "../../db";
import { countCompletedSets, getSessionProgress as getProgress, isExerciseComplete as isComplete } from "../../domain/exercises";

function project(exercise: SessionExercise) {
  return {
    scope: { laterality: "none" } as const,
    sets: exercise.sets.map(({ id, completed }) => ({
      id, executions: [{ side: "single", result: { status: completed ? "completed" : "pending" } }] as const,
    })),
  };
}

export function completedCount(exercise: SessionExercise) {
  return countCompletedSets(project(exercise));
}

export function isExerciseComplete(exercise: SessionExercise) {
  return isComplete(project(exercise));
}

export function getSessionProgress(exercises: readonly SessionExercise[]) {
  return getProgress(exercises.map(project));
}

export type SessionProgress = ReturnType<typeof getSessionProgress>;
