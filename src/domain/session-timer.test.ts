import { describe, expect, it } from "vitest";
import {
  getTimerReading, startCountdown, transitionTimer, type SessionTimer, type TimerAddress, type TimerControl,
} from "./session-timer";

const exercise = { kind: "exercise", sessionExerciseId: "row", setId: "set", side: "left" } satisfies TimerAddress;
const rest = { kind: "rest", sessionExerciseId: "row", setId: "set" } satisfies TimerAddress;

function start(address: TimerAddress, duration = 45_000) {
  return { ...startCountdown(address, duration, 1000), revision: 1 };
}

function apply(timer: SessionTimer, command: TimerControl, now: number) {
  const result = transitionTimer(timer, command, now);
  if (result.type !== "changed" || !result.timer) throw new Error("Expected saved countdown");
  return { ...result.timer, revision: timer.revision + 1 };
}

describe("session countdown transitions", () => {
  it("derives time from the absolute deadline and expires exactly once", () => {
    const timer = start(exercise);
    expect(getTimerReading(timer, 1000)).toEqual({ durationMs: 45_000, remainingMs: 45_000, elapsedMs: 0, progress: 1 });
    expect(getTimerReading(timer, 44_000)).toMatchObject({ remainingMs: 2_000, elapsedMs: 43_000 });
    expect(transitionTimer(timer, { kind: "expire" }, 45_999)).toEqual({ type: "unchanged" });
    const expired = apply(timer, { kind: "expire" }, 46_000);
    expect(expired).toMatchObject({ status: "finished", endsAt: 46_000 });
    expect(getTimerReading(expired, 56_000)).toMatchObject({ remainingMs: 0, elapsedMs: 45_000, progress: 0 });
    expect(apply(timer, { kind: "expire" }, 100_000)).toEqual(expired);
    expect(transitionTimer(expired, { kind: "expire" }, 100_000)).toEqual({ type: "unchanged" });
  });

  it("excludes repeated pauses, freezes interrupted duration, and resets the attempt", () => {
    const paused = apply(start(exercise), { kind: "pause" }, 11_000);
    expect(getTimerReading(paused, 31_000).elapsedMs).toBe(10_000);
    const resumed = apply(paused, { kind: "resume" }, 31_000);
    const pausedAgain = apply(resumed, { kind: "pause" }, 35_000);
    const running = apply(pausedAgain, { kind: "resume" }, 49_000);
    const stopped = apply(running, { kind: "interrupt" }, 52_000);
    expect(stopped).toMatchObject({ status: "finished", finish: { reason: "interrupted", remainingMs: 28_000 } });
    expect(getTimerReading(stopped, 120_000).elapsedMs).toBe(17_000);
    const reset = apply(stopped, { kind: "reset" }, 121_000);
    expect(reset).toMatchObject({ status: "paused", remainingMs: 45_000 });
    expect(getTimerReading(reset, 122_000).elapsedMs).toBe(0);
  });

  it("adjusts rest while running or paused without adding to elapsed time", () => {
    const adjusted = apply(start(rest), { kind: "adjust", direction: 1 }, 11_000);
    expect(getTimerReading(adjusted, 11_000)).toEqual({
      durationMs: 60_000, elapsedMs: 10_000, remainingMs: 50_000, progress: 50 / 60,
    });
    const paused = apply(adjusted, { kind: "pause" }, 26_000);
    const shorter = apply(paused, { kind: "adjust", direction: -1 }, 57_000);
    expect(getTimerReading(shorter, 80_000)).toMatchObject({ elapsedMs: 25_000, remainingMs: 20_000 });
    const almost = apply(shorter, { kind: "adjust", direction: -1 }, 80_000);
    const finished = apply(almost, { kind: "adjust", direction: -1 }, 80_000);
    expect(finished).toMatchObject({ status: "finished", finish: { reason: "adjusted_to_zero" }, adjustedDurationMs: 25_000 });
    expect(getTimerReading(finished, 90_000)).toMatchObject({ elapsedMs: 25_000, remainingMs: 0, progress: 0 });
    expect(getTimerReading(apply(finished, { kind: "reset" }, 90_000), 91_000).remainingMs).toBe(45_000);
  });

  it("distinguishes skip and cancel, rejects inapplicable controls, and clamps backward clock readings", () => {
    const timer = start(rest, 10_000);
    expect(apply(timer, { kind: "skip" }, 3_000)).toMatchObject({ status: "finished", finish: { reason: "skipped", remainingMs: 8_000 } });
    expect(transitionTimer(timer, { kind: "cancel" }, 3_000)).toEqual({ type: "changed", event: "cancelled", timer: null });
    expect(getTimerReading(timer, 100)).toMatchObject({ elapsedMs: 0, remainingMs: 10_000, progress: 1 });
    for (const command of [{ kind: "resume" }, { kind: "interrupt" }] as const) {
      expect(transitionTimer(timer, command, 3_000)).toEqual({ type: "invalid", reason: "operation" });
    }
    expect(transitionTimer(start(exercise), { kind: "adjust", direction: 1 }, 3_000)).toEqual({ type: "invalid", reason: "operation" });
    expect(transitionTimer(null, { kind: "pause" }, 3_000)).toEqual({ type: "invalid", reason: "operation" });
  });
});
