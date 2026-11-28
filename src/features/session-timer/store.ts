import { liveQuery } from "dexie";
import type { TimedConfirmationResult, TimerCommandResult, TimerRejection } from "../../apis/session-timing";
import { workoutSessionApi } from "../../apis/workout-session";
import {
  getTimerReading, timerControls, type SessionTimerState, type TimerCommand, type TimerFinish,
} from "../../domain/session-timer";
import { createSessionTimerEngine } from "./engine";

type Feedback = Extract<TimerRejection, { type: "conflict" | "invalid" }>;
export type SessionTimerView = {
  status: "loading" | "unavailable" | "idle" | "running" | "paused" | "finished";
  timer: SessionTimerState["timer"];
  revision: number | undefined;
  remainingMs: number;
  elapsedMs: number;
  durationMs: number;
  progress: number;
  finishReason?: TimerFinish["reason"] | "expired";
  controls: readonly TimerCommand["kind"][];
  feedback: Feedback | null;
  error: unknown;
};

const emptyView: SessionTimerView = {
  status: "loading", timer: null, revision: undefined, remainingMs: 0, elapsedMs: 0, durationMs: 0, progress: 0,
  controls: [], feedback: null, error: null,
};
const unavailableView: SessionTimerView = { ...emptyView, status: "unavailable" };
const refreshIntervalMs = 250;

function createTimerStore(sessionId: string) {
  const engine = createSessionTimerEngine(sessionId);
  const listeners = new Set<() => void>();
  let view = emptyView;
  let saved: SessionTimerState | undefined;
  let initialized = false;
  let disposed = false;
  let refreshing = false;
  let refreshQueued = false;
  let interval: number | undefined;
  let refreshError: unknown = null;
  let commandError: unknown = null;
  let feedback: Feedback | null = null;

  function publish() {
    const timer = saved?.timer ?? null;
    const reading = timer ? getTimerReading(timer, engine.now()) : emptyView;
    const controls: SessionTimerView["controls"] = timer?.status === "finished" ? ["start", ...timerControls(timer)]
      : timer && reading.remainingMs > 0 ? timerControls(timer)
        : saved && !timer ? ["start"] : [];
    const next: SessionTimerView = {
      status: timer?.status ?? (saved ? "idle" : initialized ? "unavailable" : "loading"),
      timer, revision: saved?.revision, remainingMs: reading.remainingMs, elapsedMs: reading.elapsedMs,
      durationMs: reading.durationMs, progress: reading.progress,
      finishReason: timer?.status === "finished" ? timer.finish?.reason ?? "expired" : undefined,
      controls,
      feedback, error: commandError ?? refreshError,
    };
    if (view.status === next.status && view.revision === next.revision && view.remainingMs === next.remainingMs
      && view.elapsedMs === next.elapsedMs && view.error === next.error && view.feedback === next.feedback) return;
    view = next;
    for (const listener of listeners) listener();
  }

  function schedule() {
    if (interval !== undefined) window.clearInterval(interval);
    interval = undefined;
    if (saved?.timer?.status !== "running" || document.visibilityState !== "visible") return;
    interval = window.setInterval(() => {
      publish();
      if (view.remainingMs === 0) {
        window.clearInterval(interval);
        interval = undefined;
        void refresh();
      }
    }, refreshIntervalMs);
  }

  async function refresh() {
    if (disposed) return;
    if (refreshing) {
      refreshQueued = true;
      return;
    }
    refreshing = true;
    try {
      const result = await engine.restore();
      if (disposed) return;
      if (result.type === "conflict" || result.type === "invalid") {
        feedback = result;
        return;
      }
      initialized = true;
      saved = result.type === "unavailable" ? undefined : result.state;
      refreshError = null;
      schedule();
    } catch (error) {
      if (!disposed) refreshError = error;
    } finally {
      refreshing = false;
      if (!disposed) {
        publish();
        if (refreshQueued) {
          refreshQueued = false;
          void refresh();
        }
      }
    }
  }

  function onVisibility() {
    if (document.visibilityState === "visible") void refresh();
    else schedule();
  }

  const observation = liveQuery(() => workoutSessionApi.getTimerState(sessionId)).subscribe({
    next: () => { void refresh(); },
    error: (error: unknown) => {
      refreshError = error;
      publish();
    },
  });
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pageshow", onVisibility);

  function dispose() {
    disposed = true;
    observation.unsubscribe();
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pageshow", onVisibility);
    if (interval !== undefined) window.clearInterval(interval);
  }

  return {
    getSnapshot: () => view,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        return listeners.size === 0;
      };
    },
    dispose,
    refresh,
    async run<T extends TimerCommandResult | TimedConfirmationResult>(action: () => Promise<T>): Promise<T> {
      try {
        const result = await action();
        if (!disposed) {
          feedback = result.type === "conflict" || result.type === "invalid" ? result : null;
          commandError = null;
          publish();
          void refresh();
        }
        return result;
      } catch (error) {
        if (!disposed) {
          commandError = error;
          publish();
        }
        throw error;
      }
    },
    engine,
  };
}

type TimerStore = ReturnType<typeof createTimerStore>;
const stores = new Map<string, TimerStore>();

export function subscribeSessionTimer(sessionId: string, listener: () => void) {
  let store = stores.get(sessionId);
  if (!store) {
    store = createTimerStore(sessionId);
    stores.set(sessionId, store);
  }
  const unsubscribe = store.subscribe(listener);
  return () => {
    if (unsubscribe()) {
      store.dispose();
      stores.delete(sessionId);
    }
  };
}

export function getSessionTimerSnapshot(sessionId: string | undefined): SessionTimerView {
  return sessionId ? stores.get(sessionId)?.getSnapshot() ?? emptyView : unavailableView;
}

export function getSessionTimerStore(sessionId: string | undefined) {
  return sessionId ? stores.get(sessionId) : undefined;
}
