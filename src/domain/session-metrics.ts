import { getSessionProgress, requiredExecutionSides, type SessionExerciseProfile } from "./exercises";

export function getSessionDurationMs(startedAt: string, endedAt?: string): number | null {
  if (!endedAt) return null;
  const duration = Date.parse(endedAt) - Date.parse(startedAt);
  return Number.isFinite(duration) && duration >= 0 ? duration : null;
}

export function getSessionResultMetrics(
  { startedAt, endedAt }: { startedAt: string; endedAt?: string },
  exercises: readonly SessionExerciseProfile[],
) {
  let volumeKg = 0;
  let specifiedLoad = 0;
  let eligibleLoad = 0;
  let timedExecutionMs: number | null = null;
  for (const exercise of exercises) {
    const sides = requiredExecutionSides(exercise.scope);
    for (const set of exercise.sets) {
      for (const side of sides) {
        const result = set.executions.find((execution) => execution.side === side)?.result;
        if (result?.status !== "completed") continue;
        const { actual } = result;
        if (actual.mode === "reps_weight") {
          eligibleLoad++;
          if (actual.weightKg !== null) {
            specifiedLoad++;
            volumeKg += actual.reps * actual.weightKg;
          }
        }
        if ("durationMs" in actual) timedExecutionMs = (timedExecutionMs ?? 0) + actual.durationMs;
      }
    }
  }

  return {
    durationMs: getSessionDurationMs(startedAt, endedAt),
    progress: getSessionProgress(exercises, true),
    loadVolume: specifiedLoad > 0 && Number.isFinite(volumeKg) ? { kg: volumeKg, specifiedLoad, eligibleLoad } : null,
    timedExecutionMs,
  };
}
