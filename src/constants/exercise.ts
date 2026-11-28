import { exerciseTypes, type ExerciseType } from "../domain/exercises";

export const EXERCISE_TYPE_LABELS = {
  strength: "Forza",
  mobility: "Mobilità",
  stretching: "Stretching",
  breathing: "Respirazione",
} satisfies Record<ExerciseType, string>;

export const MUSCLE_GROUP_LABELS: Record<string, string> = {
  chest: "Petto",
  back: "Schiena",
  shoulders: "Spalle",
  biceps: "Bicipiti",
  triceps: "Tricipiti",
  quadriceps: "Quadricipiti",
  hamstrings: "Femorali",
  glutes: "Glutei",
  calves: "Polpacci",
  core: "Core",
  neck: "Collo",
  hips: "Anche",
};

export const EQUIPMENT_LABELS: Record<string, string> = {
  barbell: "Bilanciere",
  dumbbell: "Manubri",
  machine: "Macchina",
  cable: "Cavi",
  bodyweight: "Corpo libero",
  foam_roller: "Foam roller",
};

export const EXERCISE_TYPE_OPTIONS = exerciseTypes.map((value) => ({ value, label: EXERCISE_TYPE_LABELS[value] }));
