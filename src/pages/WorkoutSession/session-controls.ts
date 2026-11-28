import type { SessionExecutionChange } from "../../apis/session-performance";
import type { ExerciseTimerAddress } from "../../apis/session-timing";
import type { SessionExerciseRecord } from "../../db";
import type { ExecutionSide, SessionSetExecution } from "../../domain/exercises";
import type { TimerCommand } from "../../domain/session-timer";

export type SessionControls = {
  change: (address: ExerciseTimerAddress, change: SessionExecutionChange | ((execution: SessionSetExecution) => SessionExecutionChange)) => Promise<void>;
  confirm: (address: ExerciseTimerAddress, onConfirmed: (exercise: SessionExerciseRecord) => void) => void;
  timer: (revision: number, command: TimerCommand) => void;
  add: (exerciseId: string) => void;
  remove: (exerciseId: string, setId: string) => Promise<void>;
};

export type SessionSelection = { setId: string; side: ExecutionSide };

export const sideLabels = { left: "Sinistra", right: "Destra" } as const;

export function executionAddress(sessionExerciseId: string, setId: string, side: ExecutionSide): ExerciseTimerAddress {
  return { kind: "exercise", sessionExerciseId, setId, side };
}

export function repetitionValues(execution: SessionSetExecution) {
  const { result, sessionTarget } = execution;
  const performance = result.status === "completed" ? result.actual : result.draft;
  if (performance && "reps" in performance) return performance;
  if (sessionTarget.source === "selected" && "reps" in sessionTarget.target) return sessionTarget.target;
  throw new Error("Ripetizioni della serie non disponibili.");
}

export function ignoreReportedError(task: Promise<void>) {
  void task.catch(() => { /* The session reports write errors. */ });
}

export function formatCountdown(milliseconds: number): string {
  const seconds = Math.ceil(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}
