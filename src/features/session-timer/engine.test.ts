import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDatabase, type AppDatabase } from "../../db";
import { createTestDatabase, deleteTestDatabase } from "../../db/__tests__/helpers/database";
import { createWorkoutSessionApi } from "../../apis/workout-session";
import { createExerciseApi } from "../../apis/exercise";
import { createExerciseConfigurationApi, type ConfigurationDraft } from "../../apis/exercise-configuration";
import type { ExecutionScope, SetTarget } from "../../domain/exercises";
import { getTimerReading } from "../../domain/session-timer";
import { createSessionTimerEngine } from "./engine";

describe("transactional session timer engine", () => {
  let database: AppDatabase;
  let api: ReturnType<typeof createWorkoutSessionApi>;
  let now: number;
  const workoutId = "timed-workout";
  const timestamp = "2026-11-28T09:00:00Z";

  beforeEach(async () => {
    now = Date.parse(timestamp);
    database = createTestDatabase();
    api = createWorkoutSessionApi(database);
    await database.workoutPlans.add({ id: "plan", name: "Piano", durationWeeks: null, isActive: false, createdAt: timestamp, updatedAt: timestamp });
    await database.workouts.add({ id: workoutId, name: "Workout", planId: "plan", order: 0, weekdays: [], createdAt: timestamp, updatedAt: timestamp });
  });
  afterEach(() => deleteTestDatabase(database));

  async function startSession(target: SetTarget, scope: ExecutionScope = { laterality: "bilateral" }, restSeconds = 45) {
    const exercise = await createExerciseApi(database).create({ name: "Timer", type: "strength", muscleGroup: "", equipment: "" });
    const profile = {
      exerciseId: exercise.id, scope, restSeconds, trackingMode: target.mode,
      sets: [{ id: "one", target }, { id: "two", target }],
    } as ConfigurationDraft;
    const configuration = await createExerciseConfigurationApi(database).createRecord({ ...profile, workoutId });
    const session = await api.start({ workoutId });
    const [row] = await api.getExerciseRecords(session.id);
    const address = (index = 0, side = row.sets[index].executions[0].side) => ({
      kind: "exercise", sessionExerciseId: row.id, setId: row.sets[index].id, side,
    }) as const;
    const engine = createSessionTimerEngine(session.id, api, () => now);
    const persisted = () => api.getTimerState(session.id);
    const dispatch = async (command: Parameters<typeof engine.dispatch>[1]) => engine.dispatch((await persisted())!.revision, command);
    return { session, configuration, row, address, engine, persisted, dispatch };
  }

  it("restores deadlines after reload and never completes the exercise when the clock reaches zero", async () => {
    const { engine, address, session, persisted } = await startSession({ mode: "duration", durationSeconds: 30 });
    await api.updateExecution(session.id, address().sessionExerciseId, address().setId, "single", {
      kind: "target", target: { mode: "duration", durationSeconds: 45 },
    });
    const started = await engine.dispatch(0, { kind: "start", address: address() });
    expect(started).toMatchObject({ type: "applied", event: "started", state: { revision: 1, timer: { initialDurationMs: 45_000 } } });
    const previous = await persisted();
    now += 12_000;
    const reloaded = createSessionTimerEngine(session.id, api, () => now);
    expect(await reloaded.restore()).toEqual({ type: "unchanged", state: previous });
    expect(getTimerReading(previous!.timer!, now).remainingMs).toBe(33_000);
    now += 40_000;
    expect(await reloaded.restore()).toMatchObject({ type: "applied", event: "expired", state: { revision: 2 } });
    expect(await reloaded.restore()).toEqual({ type: "unchanged", state: await persisted() });
    expect((await api.getExerciseRecords(session.id))[0].sets[0].executions[0].result.status).toBe("pending");
  });

  it("persists a one-second expiry exactly once when it races with pause and confirmation", async () => {
    const { engine, address, session, persisted } = await startSession({ mode: "duration", durationSeconds: 1 });
    await engine.dispatch(0, { kind: "start", address: address() });
    now += 1_000;
    const transitions = await Promise.all([engine.dispatch(1, { kind: "pause" }), engine.dispatch(1, { kind: "expire" })]);
    expect(transitions).toMatchObject([
      { type: "applied", event: "expired", state: { revision: 2 } },
      { type: "conflict", reason: "revision", state: { revision: 2 } },
    ]);
    expect((await api.getExerciseRecords(session.id))[0].sets[0].executions[0].result.status).toBe("pending");
    const confirmations = await Promise.all([engine.confirm(2, address()), engine.confirm(2, address())]);
    expect(confirmations).toMatchObject([
      { type: "confirmed", restStarted: true, state: { revision: 3 } },
      { type: "conflict", reason: "revision", state: { revision: 3 } },
    ]);
    expect((await api.getExerciseRecords(session.id))[0].sets[0].executions[0].result)
      .toEqual({ status: "completed", actual: { mode: "duration", durationMs: 1_000 } });
    expect(await engine.confirm(3, address())).toMatchObject({ type: "unchanged", restStarted: false });
    expect(await persisted()).toMatchObject({ revision: 3, timer: { kind: "rest", status: "running" } });
  });

  it("restores paused measurements, confirms each side explicitly, then starts rest once for the logical set", async () => {
    const { engine, address, dispatch, persisted, session, configuration } = await startSession(
      { mode: "duration_weight", durationSeconds: 45, weightKg: 0 }, { laterality: "unilateral", sides: "both" },
    );
    await dispatch({ kind: "start", address: address(0, "left") });
    now += 10_000;
    await dispatch({ kind: "pause" });
    now += 20_000;
    expect(await createSessionTimerEngine(session.id, api, () => now).restore())
      .toMatchObject({ type: "unchanged", state: { timer: { status: "paused", remainingMs: 35_000 } } });
    await dispatch({ kind: "resume" });
    now += 7_000;
    expect(await dispatch({ kind: "interrupt" })).toMatchObject({ type: "applied", event: "interrupted" });
    expect(await engine.confirm(4, address(0, "left"))).toMatchObject({ type: "confirmed", restStarted: false, state: { timer: null, revision: 5 } });
    const [left, right] = (await api.getExerciseRecords(session.id))[0].sets[0].executions;
    expect(left.result).toEqual({ status: "completed", actual: { mode: "duration_weight", durationMs: 17_000, weightKg: 0 } });
    expect(right.result.status).toBe("pending");
    await dispatch({ kind: "start", address: address(0, "right") });
    now += 45_000;
    await engine.restore();
    const result = await engine.confirm(7, address(0, "right"));
    expect(result).toMatchObject({ type: "confirmed", restStarted: true, state: { revision: 8, timer: {
      kind: "rest", setId: address().setId, initialDurationMs: 45_000, endsAt: now + 45_000,
    } } });
    expect(await engine.confirm(8, address(0, "right"))).toMatchObject({ type: "unchanged", restStarted: false });
    await dispatch({ kind: "adjust", direction: 1 });
    expect((await persisted())?.timer).toMatchObject({ adjustedDurationMs: 60_000, initialDurationMs: 45_000 });
    expect((await api.getExerciseRecords(session.id))[0].restSeconds).toBe(45);
    expect(await database.exerciseConfigurations.get(configuration.id)).toEqual(configuration);
    expect(await dispatch({ kind: "skip" })).toMatchObject({ type: "applied", event: "skipped" });
    expect((await api.getExerciseRecords(session.id))[0].sets[1].executions.every(({ result }) => result.status === "pending")).toBe(true);
  });

  it.each([{ laterality: "bilateral" }, { laterality: "unilateral", sides: "right" }] as const)(
    "uses ordinary confirmation for %o and skips automatic rest after the last set",
    async (scope) => {
      const { engine, address, dispatch } = await startSession({ mode: "reps", reps: 8 }, scope);
      expect(await dispatch({ kind: "start", address: address() })).toMatchObject({ type: "invalid", reason: "association" });
      expect(await engine.confirm(0, address())).toMatchObject({ type: "confirmed", restStarted: true });
      await dispatch({ kind: "skip" });
      expect(await engine.confirm(2, address(1))).toMatchObject({ type: "confirmed", restStarted: false });
    },
  );

  it("accepts a manual duration and ignores rest programmed at zero", async () => {
    const { engine, address, persisted } = await startSession({ mode: "duration", durationSeconds: 30 }, { laterality: "none" }, 0);
    expect(await engine.confirm(0, address(), { actual: { mode: "duration", durationMs: 17_000 } }))
      .toMatchObject({ type: "confirmed", restStarted: false });
    expect(await persisted()).toEqual({ timer: null, revision: 0 });
  });

  it("keeps target, timed draft and corrected performance separate across sessions", async () => {
    const { engine, address, dispatch, row, session, configuration, persisted } = await startSession(
      { mode: "duration_weight", durationSeconds: 30, weightKg: 12 },
    );
    const { setId, side } = address();
    await api.updateExecution(session.id, row.id, setId, side, {
      kind: "target", target: { mode: "duration_weight", durationSeconds: 45, weightKg: 12 },
    });
    await api.updateExecution(session.id, row.id, setId, side, {
      kind: "draft", draft: { mode: "duration_weight", durationMs: 12_000, weightKg: 0 },
    });
    await dispatch({ kind: "start", address: address() });
    expect((await api.getExerciseRecords(session.id))[0].sets[0].executions[0].result)
      .toEqual({ status: "pending", draft: { mode: "duration_weight", durationMs: null, weightKg: 0 } });
    now += 18_000;
    await dispatch({ kind: "interrupt" });
    const measuredRevision = (await persisted())!.revision;
    await api.updateExecution(session.id, row.id, setId, side, {
      kind: "draft", draft: { mode: "duration_weight", durationMs: 17_000, weightKg: 0 },
    });
    const confirmed = await engine.confirm(measuredRevision, address());
    expect(confirmed).toMatchObject({ type: "confirmed", restStarted: true, exercise: {
      sets: [{ executions: [{ result: { status: "completed", actual: { mode: "duration_weight", durationMs: 17_000, weightKg: 0 } } }] },
        expect.anything()],
    } });
    const rest = await persisted();
    await api.updateExecution(session.id, row.id, setId, side, {
      kind: "correct", actual: { mode: "duration_weight", durationMs: 19_000, weightKg: 0 },
    });
    expect(await persisted()).toEqual(rest);
    await api.complete(session.id);
    const next = await api.start({ workoutId });
    const [exercise] = await api.getExerciseRecords(next.id);
    expect(exercise.sets[0].executions[0]).toMatchObject({
      sessionTarget: { source: "selected", target: { mode: "duration_weight", durationSeconds: 45, weightKg: 0 } },
      result: { status: "pending", draft: null },
    });
    expect(await database.exerciseConfigurations.get(configuration.id)).toEqual(configuration);
  });

  it("uses revisions for competing starts, rejected replacement, stale callbacks and rollback", async () => {
    const { engine, address, session, persisted } = await startSession({ mode: "duration", durationSeconds: 30 });
    const secondConnection = createDatabase(database.name);
    try {
      const other = createSessionTimerEngine(session.id, createWorkoutSessionApi(secondConnection), () => now);
      const starts = await Promise.all([
        engine.dispatch(0, { kind: "start", address: address() }),
        other.dispatch(0, { kind: "start", address: address() }),
      ]);
      expect(starts.map(({ type }) => type).sort()).toEqual(["applied", "conflict"]);
    } finally {
      secondConnection.close();
    }
    expect(await engine.dispatch(1, { kind: "start", address: address() })).toMatchObject({ type: "unchanged" });
    expect(await engine.dispatch(1, { kind: "start", address: address(1) })).toMatchObject({ type: "conflict", reason: "replacement" });
    expect(await engine.confirm(1, address(1), { actual: { mode: "duration", durationMs: 15_000 } }))
      .toMatchObject({ type: "conflict", reason: "replacement" });
    expect((await api.getExerciseRecords(session.id))[0].sets[1].executions[0].result.status).toBe("pending");
    await engine.dispatch(1, { kind: "start", address: address(1), replace: true });
    expect(await engine.dispatch(1, { kind: "expire" })).toMatchObject({ type: "conflict", reason: "revision" });
    const state = await persisted();
    const fail = () => { throw new Error("IndexedDB unavailable"); };
    database.workoutSessions.hook("updating", fail);
    try {
      await expect(engine.dispatch(2, { kind: "pause" })).rejects.toThrow("IndexedDB unavailable");
      now += 31_000;
      await expect(engine.confirm(2, address(1))).rejects.toThrow("IndexedDB unavailable");
      expect((await api.getExerciseRecords(session.id))[0].sets[1].executions[0].result.status).toBe("pending");
      expect(await persisted()).toEqual(state);
    } finally {
      database.workoutSessions.hook("updating").unsubscribe(fail);
    }
  });

  it("invalidates a timer when its target, set or exercise is removed or its session closes", async () => {
    const { engine, address, session, row, persisted, dispatch } = await startSession({ mode: "duration", durationSeconds: 30 });
    const nextExerciseId = "other-row";
    await database.sessionExercises.add({ ...row, id: nextExerciseId, order: 1 });
    await dispatch({ kind: "start", address: address() });
    await api.setLastExercise(session.id, nextExerciseId);
    expect(await persisted()).toMatchObject({ revision: 1, timer: { sessionExerciseId: row.id } });
    await expect(api.updateExecution(session.id, row.id, address().setId, "single", {
      kind: "target", target: { mode: "duration", durationSeconds: 60 },
    }, { allowTimerInvalidation: false })).rejects.toThrow("Annulla il tentativo");
    expect((await persisted())?.revision).toBe(1);
    await api.updateExecution(session.id, row.id, address().setId, "single", { kind: "target", target: { mode: "duration", durationSeconds: 60 } });
    expect(await persisted()).toEqual({ timer: null, revision: 2 });
    await dispatch({ kind: "start", address: address() });
    await api.removeSet(session.id, row.id, address().setId);
    expect(await persisted()).toEqual({ timer: null, revision: 4 });
    await dispatch({ kind: "start", address: address(1) });
    await api.setLastExercise(session.id, row.id);
    await api.removeExercise(session.id, row.id);
    expect((await api.getById(session.id))?.lastSessionExerciseId).toBeUndefined();
    expect(await persisted()).toEqual({ timer: null, revision: 6 });
    await api.complete(session.id);
    expect(await engine.restore()).toEqual({ type: "unavailable" });
    expect(await engine.dispatch(6, { kind: "expire" })).toEqual({ type: "unavailable" });
  });

  it.each(["complete", "cancel", "remove"] as const)("rejects late callbacks after %s of an active session", async (operation) => {
    const { address, engine, dispatch, session } = await startSession({ mode: "duration", durationSeconds: 30 });
    await dispatch({ kind: "start", address: address() });
    await api[operation](session.id);
    expect(await engine.restore()).toEqual({ type: "unavailable" });
    expect(await engine.dispatch(1, { kind: "expire" })).toEqual({ type: "unavailable" });
    expect((await api.getById(session.id))?.timer).toBeUndefined();
  });

  it("invalidates rest on reopening the anchoring set, and reconciles an orphan from storage", async () => {
    const { engine, address, session, row, dispatch, persisted } = await startSession({ mode: "duration", durationSeconds: 30 });
    await engine.confirm(0, address(), { actual: { mode: "duration", durationMs: 10_000 } });
    await api.reopenSet(session.id, row.id, address().setId);
    expect(await persisted()).toEqual({ timer: null, revision: 2 });
    await dispatch({ kind: "start", address: address() });
    await database.sessionExercises.delete(row.id);
    expect(await engine.restore()).toMatchObject({ type: "applied", event: "invalidated", state: { timer: null, revision: 4 } });
    await api.cancel(session.id);
    expect(await engine.restore()).toEqual({ type: "unavailable" });
  });
});
