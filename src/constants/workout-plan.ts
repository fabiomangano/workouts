export const planDurations = [4, 6, 8, 12, null, "custom"] as const;
export type Duration = (typeof planDurations)[number];

// export const workoutPlanGoals = ["definition", "hypertrophy", "maintenance", "strength", "recomposition", "other"] as const;
export const workoutPlanGoals = ["definition", "hypertrophy",  "strength", "recomposition"] as const;
export type WorkoutPlanGoal = (typeof workoutPlanGoals)[number];

export const workoutPlanGoalLabels: Record<WorkoutPlanGoal, string> = {
  definition: "Definizione",
  hypertrophy: "Massa",
  // maintenance: "Mantenimento",
  strength: "Forza",
  recomposition: "Ricomposizione",
  // other: "Altro",
};

export const weekdays = [
  [1, "L", "Lunedì"], [2, "M", "Martedì"], [3, "M", "Mercoledì"],
  [4, "G", "Giovedì"], [5, "V", "Venerdì"], [6, "S", "Sabato"], [7, "D", "Domenica"],
] as const;

export function daysLabel(days: number[]): string {
  return weekdays.filter(([day]) => days.includes(day)).map(([, , name]) => name).join(" · ");
}
