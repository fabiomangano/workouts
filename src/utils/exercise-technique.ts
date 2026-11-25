import type { Exercise } from "../db";

export type Technique = Pick<Exercise, "description" | "instructions" | "commonMistakes">;

export function hasExerciseTechnique(exercise: Technique) {
  return Boolean(exercise.description?.trim() || exercise.instructions?.some((value) => value.trim()) || exercise.commonMistakes?.some((value) => value.trim()));
}
