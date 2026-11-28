import type { ExecutionSide } from "./exercises";

export type TimerAddress = { sessionExerciseId: string; setId: string } &
  ({ kind: "exercise"; side: ExecutionSide } | { kind: "rest"; side?: never });

export type TimerFinish =
  | { reason: "interrupted" | "skipped"; remainingMs: number }
  | { reason: "adjusted_to_zero" };

type TimerTiming =
  | { status: "running"; endsAt: number }
  | { status: "paused"; remainingMs: number }
  | { status: "finished"; endsAt: number; finish?: TimerFinish };

export type SessionTimerUpdate = TimerAddress & {
  initialDurationMs: number;
  /** Effective budget for a rest countdown after adjustment. */
  adjustedDurationMs?: number;
} & TimerTiming;

export type SessionTimer = SessionTimerUpdate & { revision: number };
export type SessionTimerState = { timer: SessionTimer | null; revision: number };

export const REST_ADJUSTMENT_MS = 15_000;

export type TimerControl =
  | { kind: "pause" | "resume" | "reset" | "cancel" | "interrupt" | "skip" | "expire" }
  | { kind: "adjust"; direction: -1 | 1 };

export type TimerCommand = TimerControl | { kind: "start"; address: TimerAddress; replace?: boolean };
export type TimerEvent =
  | "started" | "paused" | "resumed" | "reset" | "cancelled"
  | "interrupted" | "skipped" | "adjusted" | "expired" | "adjusted_to_zero" | "invalidated";

export type TimerTransition =
  | { type: "changed"; event: TimerEvent; timer: SessionTimerUpdate | null }
  | { type: "unchanged" }
  | { type: "invalid"; reason: "operation" | "duration" };

export function sameTimerAddress(a: TimerAddress, b: TimerAddress): boolean {
  return a.kind === b.kind && a.sessionExerciseId === b.sessionExerciseId && a.setId === b.setId && a.side === b.side;
}

export function getTimerReading(timer: SessionTimerUpdate, now: number) {
  const durationMs = timer.adjustedDurationMs ?? timer.initialDurationMs;
  const remaining = timer.status === "running" ? timer.endsAt - now
    : timer.status === "paused" ? timer.remainingMs
      : timer.finish && "remainingMs" in timer.finish ? timer.finish.remainingMs : 0;
  const remainingMs = Math.min(durationMs, Math.max(0, remaining));
  return {
    durationMs, remainingMs, elapsedMs: durationMs - remainingMs,
    progress: durationMs === 0 ? 0 : remainingMs / durationMs,
  };
}

export function startCountdown(address: TimerAddress, initialDurationMs: number, now: number): SessionTimerUpdate {
  if (!Number.isSafeInteger(initialDurationMs) || initialDurationMs <= 0 || !Number.isSafeInteger(now + initialDurationMs)) {
    throw new RangeError("Durata del timer non valida.");
  }
  return { ...address, initialDurationMs, status: "running", endsAt: now + initialDurationMs };
}

export function timerControls(timer: SessionTimerUpdate): readonly TimerControl["kind"][] {
  if (timer.status === "finished") return ["reset", "cancel"];
  return [
    timer.status === "running" ? "pause" : "resume", "reset", "cancel",
    ...(timer.kind === "rest" ? ["adjust", "skip"] as const : ["interrupt"] as const),
  ];
}

export function transitionTimer(timer: SessionTimer | null, command: TimerControl, now: number): TimerTransition {
  if (!timer) return command.kind === "expire" ? { type: "unchanged" } : { type: "invalid", reason: "operation" };
  const { kind, side, sessionExerciseId, setId, initialDurationMs, adjustedDurationMs } = timer;
  const original = {
    ...(kind === "exercise" ? { kind, side } : { kind }),
    sessionExerciseId, setId, initialDurationMs,
  } as const;
  const base = adjustedDurationMs === undefined ? original : { ...original, adjustedDurationMs };
  const { elapsedMs, remainingMs } = getTimerReading(timer, now);
  if (command.kind === "cancel") return { type: "changed", event: "cancelled", timer: null };
  if (timer.status === "running" && remainingMs === 0 && command.kind !== "reset") {
    return { type: "changed", event: "expired", timer: { ...base, status: "finished", endsAt: timer.endsAt } };
  }
  if (command.kind === "expire") return { type: "unchanged" };
  if (!timerControls(timer).includes(command.kind)) return { type: "invalid", reason: "operation" };
  switch (command.kind) {
    case "pause":
      return { type: "changed", event: "paused", timer: { ...base, status: "paused", remainingMs } };
    case "resume":
      if (!Number.isSafeInteger(now + remainingMs)) return { type: "invalid", reason: "duration" };
      return { type: "changed", event: "resumed", timer: { ...base, status: "running", endsAt: now + remainingMs } };
    case "reset":
      return { type: "changed", event: "reset", timer: { ...original, status: "paused", remainingMs: initialDurationMs } };
    case "interrupt":
    case "skip": {
      const reason = command.kind === "interrupt" ? "interrupted" : "skipped";
      return { type: "changed", event: reason, timer: { ...base, status: "finished", endsAt: now, finish: { reason, remainingMs } } };
    }
    case "adjust": {
      const remaining = Math.max(0, remainingMs + command.direction * REST_ADJUSTMENT_MS);
      const duration = elapsedMs + remaining;
      if (!Number.isSafeInteger(duration) || !Number.isSafeInteger(now + remaining)) return { type: "invalid", reason: "duration" };
      const adjusted = { ...base, adjustedDurationMs: duration };
      if (remaining === 0) return {
        type: "changed", event: "adjusted_to_zero",
        timer: { ...adjusted, status: "finished", endsAt: now, finish: { reason: "adjusted_to_zero" } },
      };
      return { type: "changed", event: "adjusted", timer: timer.status === "paused"
        ? { ...adjusted, status: "paused", remainingMs: remaining }
        : { ...adjusted, status: "running", endsAt: now + remaining } };
    }
  }
}
