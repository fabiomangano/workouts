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
  adductors: "Adduttori",
  abductors: "Abduttori",
  forearms: "Avambracci",
};

export const EQUIPMENT_LABELS: Record<string, string> = {
  barbell: "Bilanciere",
  dumbbell: "Manubri",
  machine: "Macchina",
  cable: "Cavi",
  bodyweight: "Corpo libero",
  foam_roller: "Foam roller",
  resistance_band: "Elastico",
  kettlebell: "Kettlebell",
  pull_up_bar: "Sbarra",
  parallel_bars: "Parallele",
  bench: "Panca",
  stick: "Bastone",
  ab_wheel: "Ruota addominale",
  wrist_roller: "Rullo per avambracci",
  stretch_strap: "Cinghia da stretching",
};

export const EXERCISE_TYPE_OPTIONS = exerciseTypes.map((value) => ({ value, label: EXERCISE_TYPE_LABELS[value] }));
