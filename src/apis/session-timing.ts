import type { SessionExerciseRecord, WorkoutSession } from "../db/entities";
import { isLogicalSetComplete, sameSetTarget, type ActualPerformance } from "../domain/exercises";
import {
  getTimerReading, sameTimerAddress, type SessionTimer, type SessionTimerState, type TimerAddress, type TimerEvent,
} from "../domain/session-timer";

export type TimerRejection =
  | { type: "conflict"; reason: "revision" | "replacement"; state: SessionTimerState }
  | { type: "invalid"; reason: "operation" | "association" | "duration"; state: SessionTimerState }
  | { type: "unavailable" };

export type TimerCommandResult = TimerRejection
  | { type: "applied"; event: TimerEvent; state: SessionTimerState }
  | { type: "unchanged"; state: SessionTimerState };

export type ExerciseTimerAddress = Extract<TimerAddress, { kind: "exercise" }>;

export type TimedConfirmationResult = TimerRejection
  | { type: "confirmed" | "unchanged"; exercise: SessionExerciseRecord; state: SessionTimerState; restStarted: boolean };

export function timerSet(exercise: SessionExerciseRecord | undefined, address: TimerAddress) {
  if (exercise?.id !== address.sessionExerciseId) return undefined;
  return exercise.sets.find(({ id }) => id === address.setId);
}

export function timerExecution(exercise: SessionExerciseRecord | undefined, address: ExerciseTimerAddress) {
  return timerSet(exercise, address)?.executions.find(({ side }) => side === address.side);
}

export function timedDraft(exercise: SessionExerciseRecord, address: ExerciseTimerAddress) {
  const result = timerExecution(exercise, address)?.result;
  const draft = result?.status === "pending" ? result.draft : null;
  return draft && "durationMs" in draft ? draft : null;
}

export function getCountdownDuration(exercise: SessionExerciseRecord, address: TimerAddress): number | undefined {
  if (address.kind === "rest") {
    const set = timerSet(exercise, address);
    return set && isLogicalSetComplete(exercise.scope, set) && exercise.restSeconds > 0 ? exercise.restSeconds * 1000 : undefined;
  }
  const execution = timerExecution(exercise, address);
  const selected = execution?.sessionTarget;
  if (execution?.result.status === "pending" && selected?.source === "selected" && "durationSeconds" in selected.target) {
    return selected.target.durationSeconds * 1000;
  }
  return undefined;
}

export function isTimerAttached(exercise: SessionExerciseRecord | undefined, timer: SessionTimer): boolean {
  if (!exercise) return false;
  if (timer.kind === "exercise") return getCountdownDuration(exercise, timer) === timer.initialDurationMs;
  const set = timerSet(exercise, timer);
  return !!set && isLogicalSetComplete(exercise.scope, set);
}

export function validateSessionTimerReference(
  session: Pick<WorkoutSession, "id" | "status">, exercise: SessionExerciseRecord | undefined, timer: SessionTimer,
): void {
  if (session.status !== "in_progress" || exercise?.sessionId !== session.id || !timerSet(exercise, timer)) {
    throw new Error(`Invalid timer reference in session ${session.id}`);
  }
  if (!isTimerAttached(exercise, timer)) throw new Error(`Invalid ${timer.kind} timer in session ${session.id}`);
}

export function timerSurvivesEdit(timer: SessionTimer, before: SessionExerciseRecord, after: SessionExerciseRecord): boolean {
  if (!isTimerAttached(after, timer)) return false;
  if (timer.kind === "rest") return true;
  const previous = timerExecution(before, timer)?.sessionTarget;
  const next = timerExecution(after, timer)?.sessionTarget;
  return previous?.source === "selected" && next?.source === "selected" && sameSetTarget(previous.target, next.target);
}

export function activeCountdown(timer: SessionTimer | null, now: number): timer is SessionTimer {
  return !!timer && timer.status !== "finished" && getTimerReading(timer, now).remainingMs > 0;
}

export function getMeasuredPerformance(
  timer: SessionTimer | null, exercise: SessionExerciseRecord, address: ExerciseTimerAddress, now: number,
): ActualPerformance | undefined {
  if (!timer || !sameTimerAddress(timer, address) || activeCountdown(timer, now)) return undefined;
  const selected = timerExecution(exercise, address)?.sessionTarget;
  if (selected?.source !== "selected") return undefined;
  const { elapsedMs: durationMs } = getTimerReading(timer, now);
  const { target } = selected;
  if (target.mode === "duration") return { mode: "duration", durationMs };
  if (target.mode === "duration_weight") {
    const draft = timedDraft(exercise, address);
    return { mode: "duration_weight", durationMs, weightKg: draft?.mode === "duration_weight" ? draft.weightKg : target.weightKg };
  }
  return undefined;
}
