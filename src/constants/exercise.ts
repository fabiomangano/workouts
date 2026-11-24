
export const EXERCISE_TYPE_LABELS: Record<string, string> = {
  strength: "FORZA",
  mobility: "MOBILITÀ",
  stretching: "STRETCHING",
};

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


export const EXERCISE_TYPE_OPTIONS = [
  { label: "Forza", value: "strength" },
  { label: "Mobilità", value: "mobility" },
  { label: "Stretching", value: "stretching" },
] as const;
