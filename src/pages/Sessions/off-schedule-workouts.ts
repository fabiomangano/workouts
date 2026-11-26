import { exerciseConfigurationApi } from "../../apis/exercise-configuration";
import { workoutApi } from "../../apis/workout";
import { workoutSessionApi, type ScheduledOccurrence } from "../../apis/workout-session";
import type { Workout } from "../../db";

export type OffScheduleMode = "recovery" | "advance";
export type OffScheduleWorkouts = Record<OffScheduleMode, Workout[]>;

export function getOffScheduleOccurrences(occurrences: ScheduledOccurrence[], today: string, mode: OffScheduleMode) {
  return occurrences.filter(({ scheduledDate, status }) => status === "available"
    && (mode === "recovery" ? scheduledDate < today : scheduledDate > today));
}

export async function getOffScheduleWorkouts(planId: string, today: string): Promise<OffScheduleWorkouts> {
  const workouts = await workoutApi.getByPlanId(planId);
  const scheduled = await Promise.all(workouts.filter(({ weekdays }) => weekdays.length > 0).map(async (workout) => {
    const configurations = await exerciseConfigurationApi.getByWorkoutId(workout.id);
    const occurrences = configurations.length > 0 ? await workoutSessionApi.getScheduledOccurrences(workout.id, today) : [];
    return { workout, occurrences };
  }));

  const options: OffScheduleWorkouts = { recovery: [], advance: [] };
  for (const { workout, occurrences } of scheduled) {
    if (getOffScheduleOccurrences(occurrences, today, "recovery").length) options.recovery.push(workout);
    if (getOffScheduleOccurrences(occurrences, today, "advance").length) options.advance.push(workout);
  }
  return options;
}
