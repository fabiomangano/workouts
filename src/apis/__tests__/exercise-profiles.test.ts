import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { AppDatabase, ExerciseConfigurationRecord, SessionExerciseRecord } from "../../db";
import { createTestDatabase, deleteTestDatabase } from "../../db/__tests__/helpers/database";
import { normalizeLegacySessionExercise } from "../../db/legacy-records";
import { BUILTIN_CATALOG_VERSION } from "../../data/exercises";
import type { ActualPerformance, ExecutionScope, SetTarget } from "../../domain/exercises";
import { createBackupApi } from "../backup";
import { createExerciseApi } from "../exercise";
import { createExerciseConfigurationApi, type ConfigurationDraft } from "../exercise-configuration";
import { createSessionSnapshot } from "../session-snapshot";
import { DEFAULT_SETTINGS } from "../settings";
import { duplicateWorkout } from "../workout";
import { createCompleteWorkoutPlan, duplicateWorkoutPlan } from "../workout-plan";
import { createWorkoutSessionApi, type SessionTimerUpdate } from "../workout-session";

const workoutId = "workout";
const timestamp = "2026-11-27T12:00:00.000Z";
const profileCases = [
  {
    type: "strength", programmed: { mode: "reps_weight", reps: 10, weightKg: 30 },
    actual: { mode: "reps_weight", reps: 11, weightKg: 0 }, carried: { mode: "reps_weight", reps: 11, weightKg: 0 },
  },
  {
    type: "mobility", programmed: { mode: "reps", reps: 12 },
    actual: { mode: "reps", reps: 14 }, carried: { mode: "reps", reps: 14 },
  },
  {
    type: "breathing", programmed: { mode: "duration", durationSeconds: 30 },
    chosen: { mode: "duration", durationSeconds: 45 }, actual: { mode: "duration", durationMs: 17_000 },
    carried: { mode: "duration", durationSeconds: 45 },
  },
  {
    type: "stretching", programmed: { mode: "duration_weight", durationSeconds: 30, weightKg: 10 },
    chosen: { mode: "duration_weight", durationSeconds: 45, weightKg: 10 },
    actual: { mode: "duration_weight", durationMs: 17_000, weightKg: null },
    carried: { mode: "duration_weight", durationSeconds: 45, weightKg: null },
  },
] as const;

function draft(exerciseId: string, target: SetTarget, scope: ExecutionScope = { laterality: "none" }): ConfigurationDraft {
  return {
    exerciseId, scope, trackingMode: target.mode, restSeconds: 25,
    sets: [{ id: "a", target }, { id: "b", target }],
  } as ConfigurationDraft;
}

describe("exercise profiles and session APIs", () => {
  let database: AppDatabase;
  let catalog: ReturnType<typeof createExerciseApi>;
  let configuration: ReturnType<typeof createExerciseConfigurationApi>;
  let sessions: ReturnType<typeof createWorkoutSessionApi>;

  beforeEach(async () => {
    database = createTestDatabase();
    catalog = createExerciseApi(database);
    configuration = createExerciseConfigurationApi(database);
    sessions = createWorkoutSessionApi(database);
    await database.workoutPlans.add({
      id: "plan", name: "Scheda", isActive: true, durationWeeks: null, createdAt: timestamp, updatedAt: timestamp,
    });
    await database.workouts.add({
      id: workoutId, planId: "plan", name: "Allenamento", order: 0, weekdays: [1], createdAt: timestamp, updatedAt: timestamp,
    });
  });

  afterEach(() => deleteTestDatabase(database));

  it.each(profileCases)("validates and persists catalog and configuration CRUD for $type", async ({ type, programmed }) => {
    const input = { name: " Esercizio ", type, equipment: "bodyweight", muscleGroup: "core" };
    const exercise = await catalog.create({ ...input, defaultTrackingMode: programmed.mode, defaultLaterality: "unilateral" });
    expect(await catalog.getById(exercise.id)).toMatchObject({
      name: "Esercizio", type, defaultTrackingMode: programmed.mode, defaultLaterality: "unilateral",
    });
    const plan = await configuration.createRecord({ ...draft(exercise.id, programmed, { laterality: "unilateral", sides: "left" }), workoutId });
    expect(await configuration.getRecordsForWorkout(workoutId)).toEqual([plan]);
    await expect(catalog.remove(exercise.id)).rejects.toThrow("utilizzato in una scheda");
    await catalog.update(exercise.id, { defaultTrackingMode: "duration", defaultLaterality: "none" });
    expect(await configuration.getRecord(plan.id)).toEqual(plan);
    await expect(configuration.updateRecord(plan.id, { profile: {
      ...plan, scope: { laterality: "unilateral", sides: "right" }, restSeconds: 40,
    } })).resolves.toMatchObject({ restSeconds: 40, scope: { sides: "right" } });
    await configuration.remove(plan.id);
    await catalog.remove(exercise.id);
    expect(await catalog.getById(exercise.id)).toBeUndefined();
  });

  it("validates typed drafts before changing workouts and supports mixed plan creation", async () => {
    const exercise = await catalog.create({ name: "Stretch", type: "stretching", equipment: "", muscleGroup: "" });
    const other = await catalog.create({ name: "Respira", type: "breathing", equipment: "", muscleGroup: "" });
    const timed = draft(exercise.id, { mode: "duration", durationSeconds: 30 });
    const plan = await configuration.createRecord({ ...timed, workoutId });
    const bad = { ...timed, sets: [{ id: "a", target: { mode: "reps", reps: 4 } }] } as ConfigurationDraft;
    await expect(configuration.saveWorkoutConfiguration(workoutId, [bad], [plan])).rejects.toThrow();
    await expect(configuration.updateRecord(plan.id, { profile: { ...timed, sets: [] } })).rejects.toThrow("almeno una serie");
    await expect(configuration.updateRecord(plan.id, { profile: { ...timed, restSeconds: -1 } })).rejects.toThrow("recupero");
    await expect(catalog.update(exercise.id, { defaultTrackingMode: "cardio" as never })).rejects.toThrow();
    await expect(catalog.create({ name: " ", type: "breathing", equipment: "", muscleGroup: "" })).rejects.toThrow();
    expect(await configuration.getRecordsForWorkout(workoutId)).toEqual([plan]);
    const created = await createCompleteWorkoutPlan({
      name: "Mista", durationWeeks: null, workouts: [{ name: "Esercizi", weekdays: [2], exercises: [
        timed, draft(other.id, { mode: "reps", reps: 10 }, { laterality: "bilateral" }),
      ] }],
    }, database);
    const workout = await database.workouts.where("planId").equals(created.id).first();
    const records = await configuration.getRecordsForWorkout(workout!.id);
    expect(records.map(({ trackingMode, sets }) => [trackingMode, sets[0].id])).toEqual([["duration", "a"], ["reps", "a"]]);
  });

  it("duplicates the saved profiles with new identities and rolls back a failed copy", async () => {
    const exercise = await catalog.create({ name: "Tenuta", type: "strength", equipment: "", muscleGroup: "" });
    const source = await configuration.createRecord({
      ...draft(exercise.id, { mode: "duration_weight", durationSeconds: 120, weightKg: 0 }, { laterality: "unilateral", sides: "right" }),
      workoutId, restSeconds: 0, notes: "Tenuta lenta",
    });
    const session = await sessions.start({ workoutId });
    const snapshots = await sessions.getExerciseRecords(session.id);
    const fail = () => { throw new Error("test copy failure"); };
    database.exerciseConfigurations.hook("creating", fail);
    await expect(duplicateWorkoutPlan("plan", database)).rejects.toThrow("test copy failure");
    await expect(duplicateWorkout(workoutId, database)).rejects.toThrow("test copy failure");
    database.exerciseConfigurations.hook("creating").unsubscribe(fail);
    expect(await database.workoutPlans.count()).toBe(1);
    expect(await database.workouts.count()).toBe(1);
    expect(await database.exerciseConfigurations.toArray()).toEqual([source]);

    await database.workoutPlans.update("plan", { startDate: "2026-11-24" });
    const planCopy = await duplicateWorkoutPlan("plan", database);
    const [workoutCopy] = await database.workouts.where("planId").equals(planCopy.id).toArray();
    const samePlanCopy = await duplicateWorkout(workoutId, database);
    expect(planCopy).toMatchObject({ isActive: false, name: "Scheda (copia)" });
    expect(planCopy.startDate).toBeUndefined();
    expect(workoutCopy.weekdays).toEqual([1]);
    expect(samePlanCopy.weekdays).toEqual([]);
    expect(samePlanCopy.order).toBe(1);
    for (const workout of [workoutCopy, samePlanCopy]) {
      const [record] = await configuration.getRecordsForWorkout(workout.id);
      const { id, workoutId: copiedWorkoutId, createdAt, updatedAt, sets, ...copiedFields } = record;
      const { sets: originals, ...sourceFields } = source;
      expect(id).not.toBe(source.id);
      expect(copiedWorkoutId).toBe(workout.id);
      expect({ ...copiedFields, id, workoutId: copiedWorkoutId, createdAt, updatedAt }).toEqual({
        ...sourceFields, id, workoutId: copiedWorkoutId, createdAt, updatedAt,
      });
      expect(sets.map(({ target }) => target)).toEqual(originals.map(({ target }) => target));
      expect(sets.map(({ id }) => id)).not.toEqual(originals.map(({ id }) => id));
    }
    expect(await database.workoutSessions.count()).toBe(1);
    expect(await sessions.getExerciseRecords(session.id)).toEqual(snapshots);
  });

  it("keeps profile overrides separate from builtins and existing snapshots", async () => {
    await database.exercises.add({
      id: "builtin", name: "Originale", type: "strength", source: "builtin", equipment: "", muscleGroup: "",
      defaultTrackingMode: "reps_weight", defaultLaterality: "bilateral", createdAt: timestamp, updatedAt: timestamp,
    });
    const plan = await configuration.createRecord({ ...draft("builtin", { mode: "reps_weight", reps: 4, weightKg: 20 }), workoutId });
    const session = await sessions.start({ workoutId });
    const before = await sessions.getExerciseRecords(session.id);
    await catalog.update("builtin", { name: "Locale", type: "breathing", defaultTrackingMode: "duration", defaultLaterality: "none" });
    expect(await database.exercises.get("builtin")).toMatchObject({
      name: "Originale", type: "strength", defaultTrackingMode: "reps_weight", defaultLaterality: "bilateral",
      overrides: { name: "Locale", type: "breathing", defaultTrackingMode: "duration", defaultLaterality: "none" },
    });
    expect(await sessions.getExerciseRecords(session.id)).toEqual(before);
    expect(await configuration.getRecord(plan.id)).toEqual(plan);
    await expect(configuration.remove(plan.id)).rejects.toThrow("sessione in corso");
    await catalog.update("builtin", { restoreOriginal: true });
    expect(await database.exercises.get("builtin")).not.toHaveProperty("overrides");
  });

  it.each(profileCases)("uses confirmed $programmed.mode values with stable set matching and current plan structure", async (profile) => {
    const exercise = await catalog.create({ name: "Esercizio", type: profile.type, equipment: "", muscleGroup: "" });
    const plan = await configuration.createRecord({ ...draft(exercise.id, profile.programmed, { laterality: "bilateral" }), workoutId });
    const first = await sessions.start({ workoutId });
    const [row] = await sessions.getExerciseRecords(first.id);
    const [a, b] = row.sets;
    if ("chosen" in profile) await sessions.updateExecution(first.id, row.id, a.id, "single", { kind: "target", target: profile.chosen });
    await sessions.updateExecution(first.id, row.id, a.id, "single", { kind: "complete", actual: profile.actual });
    await sessions.updateExecution(first.id, row.id, b.id, "single", { kind: "draft", draft: profile.actual });
    const added = await sessions.addSet(first.id, row.id, profile.programmed);
    expect(added.sets[2].plannedSetId).toBeUndefined();
    await sessions.updateExecution(first.id, row.id, added.sets[2].id, "single", { kind: "complete", actual: profile.actual });
    await sessions.removeSet(first.id, row.id, b.id);
    await sessions.updateExerciseRecord(first.id, row.id, { restSeconds: 100, sessionNotes: "Nota della sessione" });
    const closed = await sessions.complete(first.id);
    expect(closed.status).toBe("completed");
    await configuration.updateRecord(plan.id, { notes: "Solo una nota" });

    const second = await sessions.start({ workoutId });
    const [next] = await sessions.getExerciseRecords(second.id);
    expect(next.restSeconds).toBe(25);
    expect(next.notes).toBe("Solo una nota");
    expect(next.sessionNotes).toBeUndefined();
    expect(next.sets.map(({ plannedSetId }) => plannedSetId)).toEqual(["a", "b"]);
    expect(next.sets.map(({ executions }) => executions[0])).toEqual([
      { side: "single", sessionTarget: { source: "selected", target: profile.carried }, result: { status: "pending", draft: null } },
      { side: "single", sessionTarget: { source: "selected", target: profile.programmed }, result: { status: "pending", draft: null } },
    ]);
    expect(next.sets[0].id).not.toBe(a.id);
    expect(next.programmed).toMatchObject({ source: "plan", configurationId: plan.id, sets: plan.sets });
    expect((await sessions.getExerciseRecords(first.id))[0].programmed).toMatchObject({ restSeconds: 25, sets: plan.sets });
    expect(second.timer).toBeUndefined();
  });

  it("confirms and reopens sides independently, measures partial progress and permits ending early", async () => {
    const exercise = await catalog.create({ name: "Laterale", type: "stretching", equipment: "", muscleGroup: "" });
    const target = { mode: "duration", durationSeconds: 30 } as const;
    await configuration.createRecord({ ...draft(exercise.id, target, { laterality: "unilateral", sides: "both" }), workoutId });
    const first = await sessions.start({ workoutId });
    const [row] = await sessions.getExerciseRecords(first.id);
    const [a, b] = row.sets;
    const actual: ActualPerformance = { mode: "duration", durationMs: 17_000 };
    const change = (setId: string, side: "left" | "right", update: Parameters<typeof sessions.updateExecution>[4]) =>
      sessions.updateExecution(first.id, row.id, setId, side, update);
    await expect(change(a.id, "left", { kind: "complete" })).rejects.toThrow("prestazione effettiva");
    await expect(change(a.id, "left", { kind: "target", target: { mode: "reps", reps: 4 } })).rejects.toThrow();
    await change(a.id, "left", { kind: "target", target: { ...target, durationSeconds: 45 } });
    await change(a.id, "left", { kind: "complete", actual });
    await expect(change(a.id, "left", { kind: "target", target })).rejects.toThrow("Riapri");
    expect(await sessions.getProgress(first.id)).toMatchObject({ completedSets: 0, partialExercises: 1, ended: false });
    await change(a.id, "right", { kind: "complete", actual });
    expect(await sessions.getProgress(first.id)).toMatchObject({ completedSets: 1, fullyCompleted: false });
    await change(a.id, "right", { kind: "reopen" });
    expect(await sessions.getProgress(first.id)).toMatchObject({ completedSets: 0, partialExercises: 1 });
    await change(b.id, "right", { kind: "complete", actual });
    await sessions.reopenSet(first.id, row.id, b.id);
    await sessions.complete(first.id);
    expect(await sessions.getProgress(first.id)).toMatchObject({ ended: true, fullyCompleted: false, partialExercises: 1 });
    await expect(change(a.id, "right", { kind: "complete", actual })).rejects.toThrow("No active");
    const next = await sessions.start({ workoutId });
    const [later] = await sessions.getExerciseRecords(next.id);
    expect(later.sets[0].executions.map(({ side, sessionTarget }) => [side, sessionTarget])).toEqual([
      ["left", { source: "selected", target: { mode: "duration", durationSeconds: 45 } }],
      ["right", { source: "selected", target }],
    ]);
    await sessions.complete(next.id);
    expect(await sessions.getProgress(next.id)).toMatchObject({ ended: true, skippedExercises: 1, fullyCompleted: false });
  });

  it("honors edited programmed values and matches unchanged sets after reordering", async () => {
    const exercise = await catalog.create({ name: "Curl", type: "strength", equipment: "", muscleGroup: "" });
    const target = { mode: "reps_weight", reps: 12, weightKg: null } as const;
    const plan = await configuration.createRecord({ ...draft(exercise.id, target), workoutId });
    const first = await sessions.start({ workoutId });
    const [row] = await sessions.getExerciseRecords(first.id);
    for (const set of row.sets) {
      await sessions.updateExecution(first.id, row.id, set.id, "single",
        { kind: "complete", actual: { ...target, reps: 15, weightKg: 0 } });
    }
    await sessions.complete(first.id);
    const amended = { ...target, reps: 4 };
    await configuration.updateRecord(plan.id, { profile: {
      trackingMode: "reps_weight", scope: { laterality: "none" }, restSeconds: 80,
      sets: [{ id: "b", target }, { id: "a", target: amended }, { id: "c", target }],
    } });
    const next = await sessions.start({ workoutId });
    const [later] = await sessions.getExerciseRecords(next.id);
    expect(later.restSeconds).toBe(80);
    expect(later.sets.map(({ plannedSetId, executions }) => [plannedSetId, executions[0].sessionTarget])).toEqual([
      ["b", { source: "selected", target: { ...target, reps: 15, weightKg: 0 } }],
      ["a", { source: "selected", target: amended }],
      ["c", { source: "selected", target }],
    ]);
  });

  it("keeps a programmed and selected 45-second target after a confirmed 17-second execution", async () => {
    const exercise = await catalog.create({ name: "Respirazione", type: "breathing", equipment: "", muscleGroup: "" });
    const target = { mode: "duration", durationSeconds: 45 } as const;
    const plan = await configuration.createRecord({ ...draft(exercise.id, target), workoutId });
    const first = await sessions.start({ workoutId });
    const [row] = await sessions.getExerciseRecords(first.id);
    expect(row.sets[0].executions[0].sessionTarget).toEqual({ source: "selected", target });
    const actual = { mode: "duration", durationMs: 17_000 } as const;
    await sessions.updateExecution(first.id, row.id, row.sets[0].id, "single", { kind: "complete", actual });
    await sessions.complete(first.id);

    const second = await sessions.start({ workoutId });
    const [next] = await sessions.getExerciseRecords(second.id);
    expect(next.programmed).toMatchObject({ configurationId: plan.id, sets: plan.sets });
    expect(next.sets[0].executions[0]).toEqual({ side: "single", sessionTarget: { source: "selected", target },
      result: { status: "pending", draft: null } });
    expect((await sessions.getExerciseRecords(first.id))[0].sets[0].executions[0].result).toEqual({ status: "completed", actual });
  });

  it("falls back for ambiguous, legacy, other configuration, side and mode matches", async () => {
    const exercise = await catalog.create({ name: "Press", type: "strength", equipment: "", muscleGroup: "" });
    const target = { mode: "reps_weight", reps: 8, weightKg: null } as const;
    const plan = await configuration.createRecord({ ...draft(exercise.id, target), workoutId });
    const session = await sessions.start({ workoutId });
    const [row] = await sessions.getExerciseRecords(session.id);
    const confirmed = await sessions.updateExecution(session.id, row.id, row.sets[0].id, "single",
      { kind: "complete", actual: { ...target, reps: 12, weightKg: 0 } });
    const legacy = normalizeLegacySessionExercise({
      id: "legacy", sessionId: "old", exerciseId: exercise.id, exerciseName: exercise.name, order: 0, restSeconds: 100,
      sets: [{ id: "a", reps: 15, weightKg: 0, completed: true }],
    });
    const inspect = (config: ExerciseConfigurationRecord, ...records: SessionExerciseRecord[]) =>
      createSessionSnapshot("new", config, exercise, records).sets[0].executions[0].sessionTarget;
    const expected = { source: "selected", target };
    expect(inspect(plan, confirmed, { ...confirmed, id: "duplicate" })).toEqual(expected);
    expect(inspect(plan, legacy)).toEqual(expected);
    expect(inspect({ ...plan, id: "changed" }, confirmed)).toEqual(expected);
    expect(inspect({ ...plan, scope: { laterality: "unilateral", sides: "right" } }, confirmed)).toEqual(expected);
    const timed: ExerciseConfigurationRecord = { ...plan, ...draft(exercise.id, { mode: "duration", durationSeconds: 30 }) };
    expect(inspect(timed, confirmed)).toEqual({ source: "selected", target: { mode: "duration", durationSeconds: 30 } });
  });

  it("updates timer state by revision and guards references and incompatible replacement", async () => {
    const exercise = await catalog.create({ name: "Timer", type: "breathing", equipment: "", muscleGroup: "" });
    const plan = await configuration.createRecord({
      ...draft(exercise.id, { mode: "duration", durationSeconds: 30 }, { laterality: "unilateral", sides: "right" }), workoutId,
    });
    const session = await sessions.start({ workoutId });
    const [row] = await sessions.getExerciseRecords(session.id);
    const address = { kind: "exercise", side: "right", sessionExerciseId: row.id, setId: row.sets[0].id, initialDurationMs: 30_000 } as const;
    const timer: SessionTimerUpdate = { ...address, status: "running", endsAt: Date.now() + 30_000 };
    expect(await sessions.getTimerState(session.id)).toEqual({ timer: null, revision: 0 });
    await expect(sessions.setTimer(session.id, 0, { ...timer, side: "left" })).rejects.toThrow("Invalid exercise timer");
    await expect(sessions.setTimer(session.id, 0, { ...timer, initialDurationMs: 10_000 })).rejects.toThrow("Invalid exercise timer");
    await expect(sessions.setTimer(session.id, 0, { ...address, status: "paused", remainingMs: 31_000 }))
      .rejects.toThrow("Remaining time exceeds timer duration");
    expect((await sessions.setTimer(session.id, 0, timer)).revision).toBe(1);
    expect((await sessions.getExerciseRecords(session.id))[0].sets[0].executions[0].result.status).toBe("pending");
    await expect(sessions.setTimer(session.id, 1, { ...timer, setId: row.sets[1].id })).rejects.toThrow("sostituzione");
    await sessions.removeSet(session.id, row.id, timer.setId);
    expect(await sessions.getTimerState(session.id)).toEqual({ timer: null, revision: 2 });
    await database.appSettings.add({ ...DEFAULT_SETTINGS, builtinCatalogVersion: BUILTIN_CATALOG_VERSION });
    const backup = createBackupApi(database);
    await backup.restoreAll(new File([await backup.exportAll()], "timer-v7.zip"));
    expect(await sessions.getTimerState(session.id)).toEqual({ timer: null, revision: 2 });
    await expect(sessions.setTimer(session.id, 0, timer)).rejects.toThrow("stato del timer");
    const otherTimer = { ...timer, setId: row.sets[1].id };
    const competing = await Promise.allSettled([sessions.setTimer(session.id, 2, otherTimer), sessions.setTimer(session.id, 2, otherTimer)]);
    expect(competing.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    expect((await sessions.getTimerState(session.id))?.revision).toBe(3);
    await sessions.cancel(session.id);
    expect((await sessions.getById(session.id))?.timer).toBeUndefined();
    expect(await configuration.getRecord(plan.id)).toEqual(plan);
  });
});
