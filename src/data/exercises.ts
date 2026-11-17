import type { Exercise } from "../db/entities";

type BuiltinExercise = Omit<Exercise, "createdAt" | "updatedAt" | "source"> & {
  source: "builtin";
};

export const builtinExercises: BuiltinExercise[] = [
  {
    id: "builtin-bench-press",
    name: "Panca piana",
    type: "strength",
    source: "builtin",
    muscleGroup: "chest",
    equipment: "barbell",
  },
  {
    id: "builtin-squat",
    name: "Squat",
    type: "strength",
    source: "builtin",
    muscleGroup: "quadriceps",
    equipment: "barbell",
  },
  {
    id: "builtin-wall-slides",
    name: "Wall slides",
    type: "mobility",
    source: "builtin",
    muscleGroup: "shoulders",
    equipment: "bodyweight",
  },
  {
    id: "builtin-chest-stretch",
    name: "Stretching pettorale",
    type: "stretching",
    source: "builtin",
    muscleGroup: "chest",
    equipment: "bodyweight",
  },
];
