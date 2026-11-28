import { act, createElement, StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { createWorkoutSessionApi, workoutSessionApi } from "../apis/workout-session";
import { createTestDatabase, deleteTestDatabase } from "../db/__tests__/helpers/database";
import { useSessionTimer } from "./useSessionTimer";

it("shares one controller in Strict Mode and restores it after visibility changes and remount", async () => {
  const database = createTestDatabase();
  const api = createWorkoutSessionApi(database);
  const timestamp = "2026-11-28T09:00:00Z";
  const sessionId = "active";
  const sessionExerciseId = "row";
  const setId = "series";
  const address = { kind: "exercise", sessionExerciseId, setId, side: "single" } as const;
  const target = { mode: "duration", durationSeconds: 30 } as const;
  let now = Date.parse(timestamp);
  let visibility: DocumentVisibilityState = "visible";
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  const views = new Map<string, ReturnType<typeof useSessionTimer>>();

  function Probe({ label }: { label: string }) {
    const view = useSessionTimer(sessionId);
    useEffect(() => { views.set(label, view); }, [label, view]);
    return null;
  }

  const first = () => views.get("first")!;
  async function expectStatus(status: ReturnType<typeof useSessionTimer>["status"]) {
    await vi.waitFor(async () => {
      await act(async () => {});
      expect(first()?.status).toBe(status);
      expect(views.get("second")?.status).toBe(status);
    });
  }

  function mount() {
    root.render(createElement(StrictMode, null,
      createElement(Probe, { label: "first" }), createElement(Probe, { label: "second" }),
    ));
  }

  try {
    await database.workoutSessions.add({
      id: sessionId, workoutName: "Timer", startedAt: timestamp, status: "in_progress", createdAt: timestamp, updatedAt: timestamp,
    });
    await database.sessionExercises.add({
      id: sessionExerciseId, sessionId, exerciseId: "catalog-id", exerciseName: "Timer", exerciseType: "breathing",
      order: 0, restSeconds: 0, scope: { laterality: "none" }, trackingMode: "duration",
      programmed: { source: "unplanned" },
      sets: [{ id: setId, executions: [{ side: "single", sessionTarget: { source: "selected", target }, result: { status: "pending", draft: null } }] }],
    });

    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    vi.spyOn(Date, "now").mockImplementation(() => now);
    vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
    const add = vi.spyOn(document, "addEventListener");
    const remove = vi.spyOn(document, "removeEventListener");
    vi.spyOn(workoutSessionApi, "getTimerState").mockImplementation(api.getTimerState);
    const command = vi.spyOn(workoutSessionApi, "applyTimerCommand").mockImplementation(api.applyTimerCommand);

    await act(async () => mount());
    await expectStatus("idle");
    const listenerCount = () => add.mock.calls.filter(([type]) => type === "visibilitychange").length
      - remove.mock.calls.filter(([type]) => type === "visibilitychange").length;
    expect(listenerCount()).toBe(1);
    await act(async () => { await first().dispatch(0, { kind: "start", address }); });
    await expectStatus("running");
    expect(vi.getTimerCount()).toBe(1);
    expect(first().remainingMs).toBe(30_000);

    const commandsBeforeTick = command.mock.calls.length;
    now += 7000;
    await act(async () => { vi.advanceTimersByTime(250); });
    expect(first().remainingMs).toBe(23_000);
    expect(command.mock.calls.length).toBe(commandsBeforeTick);
    expect(views.get("second")?.remainingMs).toBe(23_000);

    await act(async () => {
      visibility = "hidden";
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(vi.getTimerCount()).toBe(0);
    await act(async () => { root.render(null); });
    expect(listenerCount()).toBe(0);
    now += 23_000;
    visibility = "visible";
    await act(async () => mount());
    await expectStatus("finished");
    expect(first().remainingMs).toBe(0);
    expect(first().finishReason).toBe("expired");
    expect(first().revision).toBe(2);
    expect(vi.getTimerCount()).toBe(0);
    expect((await api.getExerciseRecords(sessionId))[0].sets[0].executions[0].result.status).toBe("pending");

    await act(async () => { await first().dispatch(2, { kind: "start", address }); });
    await expectStatus("running");
    await act(async () => {
      visibility = "hidden";
      document.dispatchEvent(new Event("visibilitychange"));
      now += 31_000;
      visibility = "visible";
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expectStatus("finished");
    expect(first().revision).toBe(4);

    await act(async () => { await api.complete(sessionId); });
    await expectStatus("unavailable");
  } finally {
    await act(async () => { root.unmount(); });
    container.remove();
    vi.restoreAllMocks();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    await deleteTestDatabase(database);
  }
});
