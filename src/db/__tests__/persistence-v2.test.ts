import Dexie from "dexie";
import JSZip from "jszip";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createBackupApi } from "../../apis/backup";
import { createWorkoutSessionApi } from "../../apis/workout-session";
import { v5 } from "../../data/exercises/versions/v5";
import { backupDataSchema } from "../../schemas/backup";
import { createDatabase, type AppDatabase, v1Stores } from "../database";
import type { SessionTimer } from "../entities";
import { initializeDatabase } from "../initialize";
import { readLegacyConfiguration, readLegacySessionExercise, writeLegacySessionSets } from "../legacy-records";
import { createLegacyFixture, legacyArchive, withoutLegacyOverrides } from "./fixtures/legacy";

type LegacyFixture = Awaited<ReturnType<typeof createLegacyFixture>>;

function openV1(name: string) {
  const database = new Dexie(name);
  database.version(1).stores(v1Stores);
  return database;
}

async function seedV1(database: Dexie, fixture: LegacyFixture) {
  await database.transaction("rw", database.tables, async () => {
    for (const [name, rows] of Object.entries(fixture)) await database.table(name).bulkAdd(rows);
  });
}

function schema(database: Dexie) {
  return database.tables.map(({ name, schema }) => [name, schema.primKey.src, schema.indexes.map(({ src }) => src)]);
}

async function snapshot(database: Dexie) {
  const rows = await Promise.all(database.tables.map(async (table) => [table.name, await table.toArray()] as const));
  return Object.fromEntries<{ id: string }[]>(rows);
}

async function expectLegacyData(database: AppDatabase, original: LegacyFixture, hasOverrides = true) {
  const ordered = <T extends { id: string }>(items: readonly T[]) => [...items].sort((a, b) => a.id.localeCompare(b.id));
  const actual = {
    workoutPlans: await database.workoutPlans.toArray(),
    workouts: await database.workouts.toArray(),
    exercises: (await database.exercises.toArray()).filter(({ id }) => original.exercises.some((row) => row.id === id)).map((record) => {
      const legacy: Partial<typeof record> = { ...record };
      delete legacy.defaultTrackingMode;
      delete legacy.defaultLaterality;
      return legacy;
    }),
    exerciseConfigurations: (await database.exerciseConfigurations.toArray()).map(readLegacyConfiguration),
    workoutSessions: await database.workoutSessions.toArray(),
    sessionExercises: (await database.sessionExercises.toArray()).map(readLegacySessionExercise),
    exerciseImages: await database.exerciseImages.toArray(),
    appSettings: (await database.appSettings.toArray()).map((settings) => ({ ...settings, builtinCatalogVersion: 3 })),
  };
  const exercises = (hasOverrides ? original.exercises : original.exercises.map(withoutLegacyOverrides)).map((row) => {
    const changes = v5.update.find(({ id }) => id === row.id)?.changes;
    if (!changes) return row;
    const { defaultTrackingMode, defaultLaterality, ...legacyFields } = changes;
    expect(defaultTrackingMode).toBe("duration");
    expect(defaultLaterality).toBe("none");
    return { ...row, ...legacyFields };
  });
  expect(actual).toEqual({
    ...original, exercises,
    exerciseConfigurations: ordered(original.exerciseConfigurations), sessionExercises: ordered(original.sessionExercises),
    workoutSessions: ordered(original.workoutSessions), exerciseImages: ordered(original.exerciseImages),
  });
  expect(await database.appSettings.get("app")).toMatchObject({ builtinCatalogVersion: 5 });
  expect(await database.exercises.count()).toBe(original.exercises.length + 121);
  expect(await database.exercises.get("builtin-plank")).toMatchObject({ defaultTrackingMode: "duration", defaultLaterality: "none" });
  expect(await database.exercises.get("custom-exercise")).toMatchObject({
    type: "mobility", defaultTrackingMode: "reps_weight", defaultLaterality: "none",
  });
  expect(await database.exerciseConfigurations.get("uniform")).toMatchObject({
    trackingMode: "reps_weight", scope: { laterality: "none" },
    sets: [{ id: "u1", target: { mode: "reps_weight", reps: 6, weightKg: null } }, { id: "u2", target: { mode: "reps_weight", reps: 6, weightKg: null } }],
  });
  expect(await database.sessionExercises.get("active-row")).toMatchObject({
    exerciseType: null, programmed: { source: "legacy_unknown" }, scope: { laterality: "none" },
    sets: [
      { id: "active1", executions: [{ side: "single", sessionTarget: { source: "legacy_unknown" },
        result: { status: "completed", actual: { mode: "reps_weight", reps: 9, weightKg: 0 } } }] },
      { id: "active2", executions: [{ side: "single", sessionTarget: { source: "legacy_unknown" },
        result: { status: "pending", draft: { mode: "reps_weight", reps: 11, weightKg: null } } }] },
    ],
  });
  expect((await database.workoutSessions.toArray()).every((session) => !Object.hasOwn(session, "timer"))).toBe(true);
}

describe("Dexie v2 and ZIP v7", () => {
  let database: AppDatabase;
  let v1: Dexie;

  beforeEach(() => {
    database = createDatabase(`WorkoutsV2Test-${crypto.randomUUID()}`);
    v1 = openV1(database.name);
  });

  afterEach(async () => {
    v1.close();
    await database.delete();
  });

  it("initializes a clean v2 database and installs catalog defaults by stable ID", async () => {
    await initializeDatabase(database);
    expect(database.verno).toBe(2);
    expect(schema(database)).toEqual(schema(v1));
    expect(await database.exercises.get("builtin-cat-cow")).toMatchObject({ defaultTrackingMode: "reps" });
    expect(await database.exercises.get("builtin-hip-flexor-stretch")).toMatchObject({
      defaultTrackingMode: "duration", defaultLaterality: "unilateral",
    });
    expect(await database.appSettings.get("app")).toMatchObject({ builtinCatalogVersion: 5 });
  });

  it("round-trips an initialized backup without user data and rejects empty or unsupported archives without writing", async () => {
    await initializeDatabase(database);
    const api = createBackupApi(database);
    const empty = await api.exportAll();
    const before = await snapshot(database);
    expect(before.workoutPlans).toEqual([]);
    expect(before.workoutSessions).toEqual([]);
    expect(before.exercises.length).toBeGreaterThan(0);
    await api.restoreAll(new File([empty], "clean-v7.zip"));
    expect(await snapshot(database)).toEqual(before);

    const zip = await JSZip.loadAsync(empty);
    for (const version of [4, 8]) {
      zip.file("manifest.json", JSON.stringify({ type: "gym-tracker-backup", formatVersion: version, exportedAt: "2026-11-28T17:00:00Z" }));
      await expect(api.restoreAll(new File([await zip.generateAsync({ type: "blob" })], `unsupported-v${version}.zip`)))
        .rejects.toThrow(version < 5 ? "non è compatibile" : "richiede una versione più recente");
      expect(await snapshot(database)).toEqual(before);
    }
    for (const archive of [new JSZip(), zip.remove("data.json")]) {
      await expect(api.restoreAll(new File([await archive.generateAsync({ type: "blob" })], "incomplete.zip"))).rejects.toThrow();
      expect(await snapshot(database)).toEqual(before);
    }
  });

  it("upgrades a real v1 database without changing relationships, media or timestamps", async () => {
    const fixture = await createLegacyFixture();
    await seedV1(v1, fixture);
    const before = await snapshot(v1);
    const previousSchema = schema(v1);
    v1.close();

    await initializeDatabase(database);
    expect(database.verno).toBe(2);
    expect(schema(database)).toEqual(previousSchema);
    const actual = await snapshot(database);
    for (const [name, rows] of Object.entries(before)) {
      const expectedIds = rows.map(({ id }) => id);
      if (name === "exercises") expectedIds.push(...v5.add.map(({ id }) => id));
      expect(actual[name].map(({ id }) => id).sort()).toEqual(expectedIds.sort());
    }
    await expectLegacyData(database, fixture);

    database.close();
    await initializeDatabase(database);
    expect(await snapshot(database)).toEqual(actual);
  });

  it("rolls back the entire upgrade when a legacy series cannot be normalized", async () => {
    const fixture = await createLegacyFixture();
    fixture.sessionExercises[1].sets[0].weightKg = -1;
    await seedV1(v1, fixture);
    const before = await snapshot(v1);
    v1.close();
    await expect(initializeDatabase(database)).rejects.toThrow();
    await v1.open();
    expect(v1.verno).toBe(1);
    expect(await snapshot(v1)).toEqual(before);
  });

  it.each([5, 6] as const)("validates and restores a representative legacy ZIP v%s", async (version) => {
    const fixture = await createLegacyFixture();
    const zip = await legacyArchive(version, fixture);
    await createBackupApi(database).restoreAll(new File([await zip.generateAsync({ type: "blob" })], "legacy.zip"));
    await expectLegacyData(database, fixture, version === 6);
  });

  it("rolls back all stores when an import fails after clearing the previous data", async () => {
    const fixture = await createLegacyFixture();
    const api = createBackupApi(database);
    const zip = await legacyArchive(6, fixture);
    const file = new File([await zip.generateAsync({ type: "blob" })], "incoming.zip");
    await initializeDatabase(database);
    const before = await snapshot(database);
    const fail = () => { throw new Error("simulated session write failure"); };
    database.sessionExercises.hook("creating", fail);
    try {
      await expect(api.restoreAll(file)).rejects.toThrow("simulated session write failure");
      expect(await snapshot(database)).toEqual(before);
    } finally {
      database.sessionExercises.hook("creating").unsubscribe(fail);
    }
  });

  it("resumes a migrated active session, then starts from the program until a compatible snapshot exists", async () => {
    const fixture = await createLegacyFixture();
    await seedV1(v1, fixture);
    v1.close();
    await initializeDatabase(database);
    const sessions = createWorkoutSessionApi(database);
    expect(await sessions.getProgress("session-1")).toMatchObject({ ended: true, completedSets: 1, totalSets: 2, fullyCompleted: false });
    const [migrated] = await sessions.getExerciseRecords("active");
    expect(migrated.programmed.source).toBe("legacy_unknown");
    await sessions.complete("active");
    await database.workoutSessions.update("active", { endedAt: "2026-11-14T12:00:00.000Z" });
    const fresh = await sessions.start({ workoutId: fixture.workouts[0].id });
    const [, current] = await sessions.getExerciseRecords(fresh.id);
    expect(current.sets[0].executions[0].sessionTarget).toEqual({ source: "selected", target: { mode: "reps_weight", reps: 12, weightKg: 0 } });
    await sessions.updateExecution(fresh.id, current.id, current.sets[0].id, "single", {
      kind: "complete", actual: { mode: "reps_weight", reps: 14, weightKg: 2 },
    });
    await sessions.complete(fresh.id);
    const next = await sessions.start({ workoutId: fixture.workouts[0].id });
    const [, carried] = await sessions.getExerciseRecords(next.id);
    expect(carried.sets.map(({ executions }) => executions[0].sessionTarget)).toEqual([
      { source: "selected", target: { mode: "reps_weight", reps: 14, weightKg: 2 } },
      { source: "selected", target: { mode: "reps_weight", reps: 10, weightKg: null } },
    ]);
    expect(await database.sessionExercises.get(migrated.id)).toEqual(migrated);
  });

  it("keeps targets and planned links when the current editor rewrites session sets", () => {
    const record = {
      id: "row", sessionId: "session", exerciseId: "exercise", exerciseName: "Squat", order: 0,
      exerciseType: "strength" as const, trackingMode: "reps_weight" as const, scope: { laterality: "none" as const },
      programmed: {
        source: "plan" as const, configurationId: "configuration", configurationUpdatedAt: "2026-11-14T10:00:00.000Z",
        restSeconds: 90, sets: [{ id: "planned", target: { mode: "reps_weight" as const, reps: 12, weightKg: 5 } }],
      },
      restSeconds: 40, sets: [],
    };
    const [first] = writeLegacySessionSets(record, [{ id: "set", reps: 10, weightKg: null, completed: false }]).sets;
    const updated = writeLegacySessionSets({ ...record, sets: [{ ...first, plannedSetId: "planned" }] },
      [{ id: "set", reps: 11, weightKg: 0, completed: true }]);
    expect(updated.programmed).toEqual(record.programmed);
    expect(updated.sets[0].plannedSetId).toBe("planned");
    expect(updated.sets[0].executions[0]).toEqual({
      side: "single", sessionTarget: { source: "selected", target: { mode: "reps_weight", reps: 10, weightKg: null } },
      result: { status: "completed", actual: { mode: "reps_weight", reps: 11, weightKg: 0 } },
    });
  });

  it.each([
    { kind: "exercise", side: "right", status: "running", endsAt: 1_800_000_030_000 },
    { kind: "exercise", side: "right", status: "paused", remainingMs: 11_250 },
    { kind: "rest", status: "finished", endsAt: 1_800_000_030_000 },
    { kind: "exercise", side: "right", status: "finished", endsAt: 1_800_000_017_000,
      finish: { reason: "interrupted", remainingMs: 28_000 } },
    { kind: "rest", status: "paused", adjustedDurationMs: 60_000, remainingMs: 50_000 },
  ] as const)("round-trips mixed modes, both sides and a $status $kind timer in v7", async (state) => {
    const fixture = await createLegacyFixture();
    const zip = await legacyArchive(6, fixture);
    const api = createBackupApi(database);
    await api.restoreAll(new File([await zip.generateAsync({ type: "blob" })], "v6.zip"));

    const configuration = (await database.exerciseConfigurations.get("customized"))!;
    const scope = { laterality: "unilateral", sides: "both" } as const;
    const target = { mode: "duration_weight", durationSeconds: 30, weightKg: 0 } as const;
    const timer: SessionTimer = {
      ...state, sessionExerciseId: "active-row", setId: "timed", revision: 3, initialDurationMs: 45_000,
    };
    await database.exercises.update("custom-exercise", { type: "breathing", defaultTrackingMode: "duration" });
    await database.exercises.update("builtin-plank", { overrides: {
      ...fixture.exercises[0].overrides, defaultTrackingMode: "duration_weight", defaultLaterality: "unilateral",
    } });
    await database.exerciseConfigurations.put({ ...configuration, trackingMode: "duration_weight", scope,
      sets: [{ id: "p1", target }] });
    await database.exerciseConfigurations.put({ ...configuration, id: "mobility", order: 2,
      trackingMode: "reps", scope: { laterality: "bilateral" }, sets: [{ id: "r1", target: { mode: "reps", reps: 10 } }] });
    await database.exerciseConfigurations.put({ ...configuration, id: "breathing", order: 3,
      trackingMode: "duration", scope: { laterality: "none" }, sets: [{ id: "d1", target: { mode: "duration", durationSeconds: 30 } }] });
    await database.sessionExercises.put({
      ...(await database.sessionExercises.get("active-row"))!,
      trackingMode: "duration_weight", exerciseType: "stretching", scope,
      programmed: { source: "plan", configurationId: configuration.id, configurationUpdatedAt: configuration.updatedAt,
        restSeconds: configuration.restSeconds, sets: [{ id: "p1", target }] },
      sets: [{
        id: "timed", plannedSetId: "p1", executions: [
          { side: "left", sessionTarget: { source: "selected", target: { ...target, durationSeconds: 45 } },
            result: { status: "completed", actual: { mode: "duration_weight", durationMs: 17_000, weightKg: 0 } } },
          { side: "right", sessionTarget: { source: "selected", target: { ...target, durationSeconds: 45 } },
            result: state.kind === "rest" ? { status: "completed", actual: { mode: "duration_weight", durationMs: 23_000, weightKg: null } }
              : { status: "pending", draft: null } },
        ],
      }],
    });
    await database.workoutSessions.update("active", { timer });

    const before = await snapshot(database);
    const v7 = await api.exportAll();
    await api.restoreAll(new File([v7], "v7.zip"));
    expect(await snapshot(database)).toEqual(before);
    expect((await database.workoutSessions.get("active"))?.timer).toEqual(timer);

    const importedZip = await JSZip.loadAsync(v7);
    const data = JSON.parse(await importedZip.file("data.json")!.async("string"));
    const active = data.sessionExercises.find(({ id }: { id: string }) => id === "active-row");
    const executions = active.sets[0].executions;
    expect(backupDataSchema.safeParse(data).success).toBe(true);
    executions[1].side = "left";
    expect(backupDataSchema.safeParse(data).success).toBe(false);
    executions[1].side = "right";
    const actual = executions[0].result.actual;
    executions[0].result.actual = { mode: "reps", reps: 17 };
    expect(backupDataSchema.safeParse(data).success).toBe(false);
    executions[0].result.actual = { ...actual, durationMs: null };
    expect(backupDataSchema.safeParse(data).success).toBe(false);
    executions[0].result.actual = actual;
    active.sets[0].plannedSetId = "missing-set";
    expect(backupDataSchema.safeParse(data).success).toBe(false);
    active.sets[0].plannedSetId = "p1";
    const archiveTimer = data.workoutSessions.find(({ id }: { id: string }) => id === "active").timer;
    if (state.kind === "exercise") archiveTimer.initialDurationMs += 1000;
    else executions[1].result = { status: "pending", draft: null };
    importedZip.file("data.json", JSON.stringify(data));
    await expect(api.restoreAll(new File([await importedZip.generateAsync({ type: "blob" })], "incompatible-timer.zip")))
      .rejects.toThrow(`Invalid ${state.kind} timer`);
    expect(await snapshot(database)).toEqual(before);

    archiveTimer.setId = "missing-set";
    importedZip.file("data.json", JSON.stringify(data));
    await expect(api.restoreAll(new File([await importedZip.generateAsync({ type: "blob" })], "invalid.zip")))
      .rejects.toThrow("Invalid timer reference");
    expect(await snapshot(database)).toEqual(before);
  });
});
