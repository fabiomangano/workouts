import { workoutSessionApi } from "../../apis/workout-session";
import type { ExerciseTimerAddress, TimedConfirmationResult, TimerCommandResult } from "../../apis/session-timing";
import type { ActualPerformance } from "../../domain/exercises";
import type { TimerCommand } from "../../domain/session-timer";

type TimerRepository = Pick<typeof workoutSessionApi, "getTimerState" | "applyTimerCommand" | "confirmExecutionWithRest">;
export type TimerClock = () => number;

export function createSessionTimerEngine(
  sessionId: string,
  repository: TimerRepository = workoutSessionApi,
  now: TimerClock = () => Date.now(),
) {
  return {
    now,

    dispatch(expectedRevision: number, command: TimerCommand): Promise<TimerCommandResult> {
      return repository.applyTimerCommand(sessionId, expectedRevision, command, now());
    },

    async restore(): Promise<TimerCommandResult> {
      const state = await repository.getTimerState(sessionId);
      if (!state) return { type: "unavailable" };
      if (!state.timer) return { type: "unchanged", state };
      const result = await repository.applyTimerCommand(sessionId, state.revision, { kind: "expire" }, now());
      if (result.type !== "conflict" || result.reason !== "revision") return result;
      return repository.applyTimerCommand(sessionId, result.state.revision, { kind: "expire" }, now());
    },

    confirm(
      expectedRevision: number, address: ExerciseTimerAddress, options: { actual?: ActualPerformance; replace?: boolean } = {},
    ): Promise<TimedConfirmationResult> {
      return repository.confirmExecutionWithRest(sessionId, expectedRevision, address, options, now());
    },
  };
}

export type SessionTimerEngine = ReturnType<typeof createSessionTimerEngine>;
