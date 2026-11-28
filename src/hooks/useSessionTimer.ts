import { useMemo, useSyncExternalStore } from "react";
import type { ExerciseTimerAddress, TimedConfirmationResult, TimerCommandResult } from "../apis/session-timing";
import type { ActualPerformance } from "../domain/exercises";
import type { TimerCommand } from "../domain/session-timer";
import { getSessionTimerSnapshot, getSessionTimerStore, subscribeSessionTimer } from "../features/session-timer/store";

export function useSessionTimerRecord(sessionId: string) {
  const subscription = useMemo(() => ({
    subscribe: (listener: () => void) => subscribeSessionTimer(sessionId, listener),
    getSnapshot: () => getSessionTimerSnapshot(sessionId).timer,
  }), [sessionId]);
  return useSyncExternalStore(subscription.subscribe, subscription.getSnapshot);
}

export function useSessionTimer(sessionId: string | undefined) {
  const actions = useMemo(() => ({
    subscribe: (listener: () => void) => sessionId ? subscribeSessionTimer(sessionId, listener) : () => {},
    getSnapshot: () => getSessionTimerSnapshot(sessionId),
    async dispatch(revision: number, command: TimerCommand): Promise<TimerCommandResult> {
      const store = getSessionTimerStore(sessionId);
      return store ? store.run(() => store.engine.dispatch(revision, command)) : { type: "unavailable" };
    },
    async confirm(
      revision: number, address: ExerciseTimerAddress, options: { actual?: ActualPerformance; replace?: boolean } = {},
    ): Promise<TimedConfirmationResult> {
      const store = getSessionTimerStore(sessionId);
      return store ? store.run(() => store.engine.confirm(revision, address, options)) : { type: "unavailable" };
    },
    async refresh() {
      await getSessionTimerStore(sessionId)?.refresh();
    },
  }), [sessionId]);
  const view = useSyncExternalStore(actions.subscribe, actions.getSnapshot);
  return { ...view, dispatch: actions.dispatch, confirm: actions.confirm, refresh: actions.refresh };
}
