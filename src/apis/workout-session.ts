import { v4 as uuidv4 } from "uuid";

import { db } from "../db";
import { resolveExercise } from "../db/exercise-resolution";
import { createSessionSnapshot } from "./session-snapshot";
import { changeExecution, updateSetExecution, validateLegacySessionSets, type SessionExecutionChange } from "./session-performance";
import {
  activeCountdown, getCountdownDuration, getMeasuredPerformance, isTimerAttached, timedDraft, timerExecution, timerSet, timerSurvivesEdit,
  validateSessionTimerReference,
  type ExerciseTimerAddress, type TimedConfirmationResult, type TimerCommandResult,
} from "./session-timing";
import {
  getSessionProgress, isLogicalSetComplete, requiredExecutionSides, setTargetsByMode, validateRestSeconds,
  type ActualPerformance, type ExecutionSide, type SetTarget,
} from "../domain/exercises";
import {
  sameTimerAddress, startCountdown, transitionTimer,
  type SessionTimerState, type SessionTimerUpdate, type TimerAddress, type TimerCommand,
} from "../domain/session-timer";
import { sessionExerciseRecordSchema, sessionTimerSchema } from "../schemas/session";
import type {
  AppDatabase,
  Workout,
  WorkoutPlan,
  WorkoutSession,
  SessionExercise,
  SessionExerciseRecord,
} from "../db";
import {
  readLegacySessionExercise, requireSingleRepsWeight, writeLegacySessionSets,
} from "../db/legacy-records";

type SessionStatus = WorkoutSession["status"];

export type StartSessionInput = {
  workoutId: string;
  scheduledDate?: string;
  requireActivePlan?: boolean;
};

type ExerciseChanges = Partial<Pick<SessionExercise, "restSeconds" | "sets" | "sessionNotes">>;

export interface ScheduledOccurrence {
  workoutId: string;
  scheduledDate: string;
  status: "available" | "assigned";
  sessionId?: string;
}

export type SessionHistoryEntry = WorkoutSession & { progress: ReturnType<typeof getSessionProgress> };

export type { SessionTimerState, SessionTimerUpdate } from "../domain/session-timer";

function timerState(session: WorkoutSession): SessionTimerState {
  return { timer: session.timer ?? null, revision: session.timer?.revision ?? session.timerRevision ?? 0 };
}

function nextTimerRevision(session: WorkoutSession): number {
  const revision = timerState(session).revision + 1;
  if (!Number.isSafeInteger(revision)) throw new Error("Revisione del timer non valida.");
  return revision;
}

function parseLocalDate(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error("Invalid scheduled date");
  }

  const [year, month, day] = value.split("-").map(Number);

  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    throw new Error("Invalid scheduled date");
  }

  return date;
}

function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getIsoWeekday(date: Date): number {
  return ((date.getDay() + 6) % 7) + 1;
}

function getWeekStart(date: Date): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  result.setDate(result.getDate() - (getIsoWeekday(result) - 1));

  return result;
}

function isSameIsoWeek(a: Date, b: Date): boolean {
  return toLocalDateKey(getWeekStart(a)) === toLocalDateKey(getWeekStart(b));
}

export function isWithinPlanPeriod(dateKey: string, plan: WorkoutPlan): boolean {
  if (!plan.startDate) return true;
  if (dateKey < plan.startDate) return false;
  if (plan.durationWeeks == null) return true;

  // Compare calendar days in UTC so daylight saving does not change the duration.
  const day = 86_400_000;
  return (Date.parse(dateKey) - Date.parse(plan.startDate)) / day < plan.durationWeeks * 7;
}

async function validateScheduledOccurrence(
  database: AppDatabase,
  workout: Workout,
  scheduledDate: string,
  executionDate: Date,
  excludeSessionId?: string,
): Promise<void> {
  const scheduled = parseLocalDate(scheduledDate);

  if (!isSameIsoWeek(scheduled, executionDate)) {
    throw new Error("Scheduled date must belong to the execution week");
  }

  if (!workout.weekdays.includes(getIsoWeekday(scheduled))) {
    throw new Error("Workout is not scheduled for the selected date");
  }

  const plan = await database.workoutPlans.get(workout.planId);

  if (!plan) {
    throw new Error("Workout plan not found");
  }

  if (!isWithinPlanPeriod(scheduledDate, plan)) {
    throw new Error("Scheduled date is outside the workout plan period");
  }

  const sessions = await database.workoutSessions
    .where("scheduledDate")
    .equals(scheduledDate)
    .toArray();

  const alreadyAssigned = sessions.some(
    (session) =>
      session.id !== excludeSessionId &&
      session.workoutId === workout.id &&
      session.status !== "cancelled",
  );

  if (alreadyAssigned) {
    throw new Error(
      "This scheduled workout is already assigned to another session",
    );
  }
}

export function createWorkoutSessionApi(database: AppDatabase) {
  function getExerciseRecords(sessionId: string): Promise<SessionExerciseRecord[]> {
    return database.sessionExercises.where("[sessionId+order]").between([sessionId, -Infinity], [sessionId, Infinity]).toArray();
  }

  async function getActiveSession(id: string): Promise<WorkoutSession> {
    const session = await database.workoutSessions.get(id);
    if (session?.status !== "in_progress") throw new Error("No active workout session found");
    return session;
  }

  async function getExerciseRecord(sessionId: string, exerciseId: string) {
    const record = await database.sessionExercises.get(exerciseId);
    return record?.sessionId === sessionId ? record : undefined;
  }

  function timerExercise(sessionId: string, address: TimerAddress) {
    return getExerciseRecord(sessionId, address.sessionExerciseId);
  }

  async function writeTimer(session: WorkoutSession, update: SessionTimerUpdate | null): Promise<SessionTimerState> {
    const revision = nextTimerRevision(session);
    const timer = update === null ? null : sessionTimerSchema.parse({ ...update, revision });
    if (timer) validateSessionTimerReference(session, await timerExercise(session.id, timer), timer);
    await database.workoutSessions.update(session.id, { timer: timer ?? undefined, timerRevision: timer ? undefined : revision });
    return { timer, revision };
  }

  async function resetMeasuredDraft(record: SessionExerciseRecord, address: TimerAddress) {
    if (address.kind !== "exercise") return;
    const draft = timedDraft(record, address);
    if (!draft || draft.durationMs === null) return;
    const updated = updateSetExecution(record, address.setId, address.side, {
      kind: "draft", draft: { ...draft, durationMs: null },
    });
    await database.sessionExercises.put(sessionExerciseRecordSchema.parse(updated));
  }

  async function mutateExercise(
    sessionId: string, exerciseId: string, change: (record: SessionExerciseRecord, session: WorkoutSession) => unknown,
  ): Promise<SessionExerciseRecord> {
    return database.transaction("rw", database.workoutSessions, database.sessionExercises, async () => {
      const session = await getActiveSession(sessionId);
      const record = await database.sessionExercises.get(exerciseId);
      if (!record || record.sessionId !== sessionId) throw new Error("Exercise does not belong to this session");
      const updated = sessionExerciseRecordSchema.parse(change(record, session));
      if (session.timer?.sessionExerciseId === exerciseId && !timerSurvivesEdit(session.timer, record, updated)) {
        await writeTimer(session, null);
      }
      await database.sessionExercises.put(updated);
      return updated;
    });
  }

  return {
    getAll(): Promise<WorkoutSession[]> {
      return database.workoutSessions.orderBy("startedAt").reverse().toArray();
    },

    getById(id: string): Promise<WorkoutSession | undefined> {
      return database.workoutSessions.get(id);
    },

    getByWorkoutId(workoutId: string): Promise<WorkoutSession[]> {
      return database.workoutSessions.where("workoutId").equals(workoutId).toArray();
    },

    getByStatus(status: SessionStatus): Promise<WorkoutSession[]> {
      return database.workoutSessions.where("status").equals(status).toArray();
    },

    async hasCompletedSessions(): Promise<boolean> {
      return (await database.workoutSessions.where("status").equals("completed").count()) > 0;
    },

    getInProgress(): Promise<WorkoutSession | undefined> {
      return database.workoutSessions.where("status").equals("in_progress").first();
    },

    getByScheduledDate(date: string): Promise<WorkoutSession[]> {
      return database.workoutSessions.where("scheduledDate").equals(date).toArray();
    },

    async getScheduledOccurrences(
      workoutId: string,
      referenceDate: string,
    ): Promise<ScheduledOccurrence[]> {
      const reference = parseLocalDate(referenceDate);

      return database.transaction(
        "r",
        database.workouts,
        database.workoutPlans,
        database.workoutSessions,
        async () => {
          const workout = await database.workouts.get(workoutId);

          if (!workout) {
            throw new Error("Workout not found");
          }

          const plan = await database.workoutPlans.get(workout.planId);

          if (!plan) {
            throw new Error("Workout plan not found");
          }

          const weekStart = getWeekStart(reference);

          const occurrences: ScheduledOccurrence[] = [];

          for (let offset = 0; offset < 7; offset++) {
            const date = new Date(
              weekStart.getFullYear(),
              weekStart.getMonth(),
              weekStart.getDate() + offset,
            );

            const weekday = getIsoWeekday(date);
            const dateKey = toLocalDateKey(date);

            if (!workout.weekdays.includes(weekday)) {
              continue;
            }

            const sessions = await database.workoutSessions
              .where("scheduledDate")
              .equals(dateKey)
              .toArray();

            const assignedSession = sessions.find(
              (session) =>
                session.workoutId === workoutId && session.status !== "cancelled",
            );

            if (!assignedSession && !isWithinPlanPeriod(dateKey, plan)) continue;

            occurrences.push({
              workoutId,
              scheduledDate: dateKey,
              status: assignedSession ? "assigned" : "available",
              sessionId: assignedSession?.id,
            });
          }

          return occurrences;
        },
      );
    },

    async countExercisesForSessions(sessionIds: string[]): Promise<Map<string, number>> {
      const counts = new Map<string, number>();
      if (sessionIds.length) {
        await database.sessionExercises.where("sessionId").anyOf(sessionIds).each(({ sessionId }) => {
          counts.set(sessionId, (counts.get(sessionId) ?? 0) + 1);
        });
      }
      return counts;
    },

    getCompletedHistory(): Promise<SessionHistoryEntry[]> {
      return database.transaction("r", database.workoutSessions, database.sessionExercises, async () => {
        const sessions = await database.workoutSessions.where("status").equals("completed").toArray();
        if (!sessions.length) return [];
        const exercises = new Map<string, SessionExerciseRecord[]>();
        await database.sessionExercises.where("sessionId").anyOf(sessions.map(({ id }) => id)).each((record) => {
          const rows = exercises.get(record.sessionId);
          if (rows) rows.push(record);
          else exercises.set(record.sessionId, [record]);
        });
        return sessions.sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt)).map((session) => ({
          ...session, progress: getSessionProgress(exercises.get(session.id) ?? [], true),
        }));
      });
    },

    getSessionDetails(id: string) {
      return database.transaction("r", database.workoutSessions, database.sessionExercises, async () => {
        const session = await database.workoutSessions.get(id);
        return session ? { session, exercises: await getExerciseRecords(id) } : undefined;
      });
    },

    getExerciseRecord,
    getExerciseRecords,

    async getExercises(sessionId: string): Promise<SessionExercise[]> {
      return (await getExerciseRecords(sessionId)).map(readLegacySessionExercise);
    },

    async getProgress(sessionId: string) {
      return database.transaction("r", database.workoutSessions, database.sessionExercises, async () => {
        const session = await database.workoutSessions.get(sessionId);
        if (!session) return undefined;
        return getSessionProgress(await getExerciseRecords(sessionId), session.status !== "in_progress");
      });
    },

    async getTimerState(sessionId: string): Promise<SessionTimerState | undefined> {
      const session = await database.workoutSessions.get(sessionId);
      return session?.status === "in_progress" ? timerState(session) : undefined;
    },

    async setTimer(
      sessionId: string, expectedRevision: number, update: SessionTimerUpdate | null, { allowReplacement = false } = {},
    ): Promise<SessionTimerState> {
      return database.transaction("rw", database.workoutSessions, database.sessionExercises, async () => {
        const session = await getActiveSession(sessionId);
        const current = timerState(session);
        if (current.revision !== expectedRevision) throw new Error("Lo stato del timer è cambiato.");
        if (update && current.timer && current.timer.status !== "finished" && !sameTimerAddress(current.timer, update) && !allowReplacement) {
          throw new Error("Conferma la sostituzione del timer in corso.");
        }
        return writeTimer(session, update);
      });
    },

    applyTimerCommand(sessionId: string, expectedRevision: number, command: TimerCommand, now: number): Promise<TimerCommandResult> {
      return database.transaction("rw", database.workoutSessions, database.sessionExercises, async () => {
        const session = await database.workoutSessions.get(sessionId);
        if (session?.status !== "in_progress") return { type: "unavailable" };
        const state = timerState(session);
        if (state.revision !== expectedRevision) return { type: "conflict", reason: "revision", state };
        const { timer } = state;
        const attachedExercise = timer ? await timerExercise(sessionId, timer) : undefined;
        if (timer && !isTimerAttached(attachedExercise, timer)) {
          return { type: "applied", event: "invalidated", state: await writeTimer(session, null) };
        }
        if (command.kind === "start") {
          const record = await timerExercise(sessionId, command.address);
          const duration = record && getCountdownDuration(record, command.address);
          if (!record || duration === undefined) return { type: "invalid", reason: "association", state };
          if (!Number.isSafeInteger(duration) || !Number.isSafeInteger(now + duration)) {
            return { type: "invalid", reason: "duration", state };
          }
          if (activeCountdown(timer, now)) {
            if (sameTimerAddress(timer, command.address)) return { type: "unchanged", state };
            if (!command.replace) return { type: "conflict", reason: "replacement", state };
          }
          await resetMeasuredDraft(record, command.address);
          return { type: "applied", event: "started", state: await writeTimer(session, startCountdown(command.address, duration, now)) };
        }
        const transition = transitionTimer(timer, command, now);
        if (transition.type !== "changed") return { ...transition, state };
        if (transition.event === "reset" && timer && attachedExercise) await resetMeasuredDraft(attachedExercise, timer);
        return { type: "applied", event: transition.event, state: await writeTimer(session, transition.timer) };
      });
    },

    confirmExecutionWithRest(
      sessionId: string, expectedRevision: number, address: ExerciseTimerAddress,
      { actual, replace = false }: { actual?: ActualPerformance; replace?: boolean }, now: number,
    ): Promise<TimedConfirmationResult> {
      return database.transaction("rw", database.workoutSessions, database.sessionExercises, async () => {
        const session = await database.workoutSessions.get(sessionId);
        if (session?.status !== "in_progress") return { type: "unavailable" };
        const state = timerState(session);
        if (state.revision !== expectedRevision) return { type: "conflict", reason: "revision", state };
        const record = await timerExercise(sessionId, address);
        const set = timerSet(record, address);
        const execution = timerExecution(record, address);
        if (!record || !set || !execution) return { type: "invalid", reason: "association", state };
        if (execution.result.status === "completed") return { type: "unchanged", exercise: record, state, restStarted: false };

        const { timer } = state;
        const attached = timer && isTimerAttached(await timerExercise(sessionId, timer), timer) ? timer : null;
        const matching = attached && sameTimerAddress(attached, address);
        if (matching && activeCountdown(attached, now)) return { type: "invalid", reason: "operation", state };
        const draft = timedDraft(record, address);
        const updated = sessionExerciseRecordSchema.parse(updateSetExecution(record, address.setId, address.side, {
          kind: "complete",
          actual: actual ?? (draft && draft.durationMs !== null ? { ...draft, durationMs: draft.durationMs }
            : getMeasuredPerformance(attached, record, address, now)),
        }));
        const completedSet = timerSet(updated, address)!;
        const startsRest = updated.restSeconds > 0 && isLogicalSetComplete(updated.scope, completedSet)
          && updated.sets.some((other) => other.id !== completedSet.id && !isLogicalSetComplete(updated.scope, other));
        if (startsRest && activeCountdown(attached, now) && !replace) return { type: "conflict", reason: "replacement", state };

        const rest = startsRest ? startCountdown({
          kind: "rest", sessionExerciseId: address.sessionExerciseId, setId: address.setId,
        }, updated.restSeconds * 1000, now) : null;
        await database.sessionExercises.put(updated);
        const next = rest || matching || (timer && !attached) ? await writeTimer(session, rest) : state;
        return { type: "confirmed", exercise: updated, state: next, restStarted: rest !== null };
      });
    },

    async assignScheduledDate(
      sessionId: string,
      scheduledDate: string,
    ): Promise<WorkoutSession> {
      return database.transaction(
        "rw",
        database.workouts,
        database.workoutPlans,
        database.workoutSessions,
        async () => {
          const session = await database.workoutSessions.get(sessionId);

          if (!session || session.status === "cancelled") {
            throw new Error("Session not found or cancelled");
          }

          if (!session.workoutId) {
            throw new Error("Session has no associated workout");
          }

          const workout = await database.workouts.get(session.workoutId);

          if (!workout) {
            throw new Error("Workout not found");
          }

          await validateScheduledOccurrence(
            database,
            workout,
            scheduledDate,
            new Date(session.startedAt),
            session.id,
          );

          const updated: WorkoutSession = {
            ...session,
            scheduledDate,
            updatedAt: new Date().toISOString(),
          };

          await database.workoutSessions.put(updated);

          return updated;
        },
      );
    },

    async clearScheduledDate(sessionId: string): Promise<WorkoutSession> {
      return database.transaction("rw", database.workoutSessions, async () => {
        const session = await database.workoutSessions.get(sessionId);

        if (!session || session.status === "cancelled") {
          throw new Error("Session not found or cancelled");
        }

        const updated: WorkoutSession = {
          ...session,
          scheduledDate: undefined,
          updatedAt: new Date().toISOString(),
        };

        await database.workoutSessions.put(updated);

        return updated;
      });
    },

    async updateExercise(
      sessionId: string, sessionExerciseId: string, { sets, ...fields }: ExerciseChanges,
    ): Promise<SessionExercise> {
      const updated = await mutateExercise(sessionId, sessionExerciseId, (record) => {
        if (!sets) return { ...record, ...fields };
        validateLegacySessionSets(sets);
        return { ...writeLegacySessionSets(requireSingleRepsWeight(record), sets), ...fields };
      });
      return readLegacySessionExercise(updated);
    },

    updateExerciseRecord(sessionId: string, exerciseId: string, fields: Pick<ExerciseChanges, "restSeconds" | "sessionNotes">) {
      return mutateExercise(sessionId, exerciseId, (record) => {
        const restSeconds = fields.restSeconds ?? record.restSeconds;
        validateRestSeconds(restSeconds);
        return { ...record, restSeconds, sessionNotes: "sessionNotes" in fields ? fields.sessionNotes : record.sessionNotes };
      });
    },

    updateExecution(
      sessionId: string, exerciseId: string, setId: string, side: ExecutionSide, change: SessionExecutionChange,
      { allowTimerInvalidation = true } = {},
    ) {
      return mutateExercise(sessionId, exerciseId, (record, { timer }) => {
        if (!allowTimerInvalidation && change.kind === "target" && timer
          && sameTimerAddress(timer, { kind: "exercise", sessionExerciseId: exerciseId, setId, side })) {
          throw new Error("Annulla il tentativo per modificare il target.");
        }
        return updateSetExecution(record, setId, side, change);
      });
    },

    reopenSet(sessionId: string, exerciseId: string, setId: string) {
      return mutateExercise(sessionId, exerciseId, (record) => {
        if (!record.sets.some(({ id }) => id === setId)) throw new Error("Serie non trovata.");
        return { ...record, sets: record.sets.map((set) => set.id !== setId ? set : {
          ...set, executions: set.executions.map((execution) => changeExecution(record.trackingMode, execution, { kind: "reopen" })),
        }) };
      });
    },

    addSet(sessionId: string, exerciseId: string, newTarget: SetTarget) {
      return mutateExercise(sessionId, exerciseId, (record) => {
        const target = setTargetsByMode[record.trackingMode].parse(newTarget);
        return {
          ...record,
          sets: [...record.sets, {
            id: uuidv4(),
            executions: requiredExecutionSides(record.scope).map((side) => ({
              side, sessionTarget: { source: "selected", target }, result: { status: "pending", draft: null },
            })),
          }],
        };
      });
    },

    removeSet(sessionId: string, exerciseId: string, setId: string) {
      return mutateExercise(sessionId, exerciseId, (record) => {
        if (!record.sets.some(({ id }) => id === setId)) throw new Error("Serie non trovata.");
        if (record.sets.length <= 1) throw new Error("Serve almeno una serie.");
        return { ...record, sets: record.sets.filter(({ id }) => id !== setId) };
      });
    },

    async removeExercise(sessionId: string, exerciseId: string): Promise<void> {
      await database.transaction("rw", database.workoutSessions, database.sessionExercises, async () => {
        const session = await getActiveSession(sessionId);
        const record = await database.sessionExercises.get(exerciseId);
        if (record?.sessionId !== sessionId) throw new Error("Exercise does not belong to this session");
        if (session.timer?.sessionExerciseId === exerciseId) await writeTimer(session, null);
        if (session.lastSessionExerciseId === exerciseId) {
          await database.workoutSessions.update(sessionId, { lastSessionExerciseId: undefined });
        }
        await database.sessionExercises.delete(exerciseId);
      });
    },

    async start(input: StartSessionInput): Promise<WorkoutSession> {
      return database.transaction(
        "rw",
        [
          database.workoutPlans,
          database.workouts,
          database.workoutSessions,
          database.exerciseConfigurations,
          database.exercises,
          database.sessionExercises,
        ],
        async () => {
          const existing = await database.workoutSessions
            .where("status")
            .equals("in_progress")
            .first();

          if (existing) {
            throw new Error("A workout session is already in progress");
          }

          const workout = await database.workouts.get(input.workoutId);

          if (!workout) {
            throw new Error("Workout not found");
          }

          if (input.requireActivePlan && !(await database.workoutPlans.get(workout.planId))?.isActive) {
            throw new Error("L’allenamento non appartiene più alla scheda attiva.");
          }

          const now = new Date();

          if (input.scheduledDate !== undefined) {
            await validateScheduledOccurrence(database, workout, input.scheduledDate, now);
          }

          const configurations = await database.exerciseConfigurations
            .where("[workoutId+order]")
            .between([workout.id, -Infinity], [workout.id, Infinity])
            .toArray();

          if (!configurations.length) {
            throw new Error("Workout has no exercises");
          }

          const completedSessions = await database.workoutSessions
            .where("workoutId")
            .equals(workout.id)
            .filter((session) => session.status === "completed")
            .toArray();

          const closedAt = (session: WorkoutSession) => Date.parse(session.endedAt ?? session.startedAt);
          const [latest, other] = completedSessions.sort((a, b) => closedAt(b) - closedAt(a));
          const lastCompletedSession = latest && (!other || closedAt(latest) > closedAt(other)) ? latest : undefined;

          const previousExercises = lastCompletedSession
            ? await database.sessionExercises
                .where("sessionId")
                .equals(lastCompletedSession.id)
                .toArray()
            : [];

          const timestamp = now.toISOString();

          const session: WorkoutSession = {
            id: uuidv4(),
            workoutId: workout.id,
            workoutName: workout.name,
            scheduledDate: input.scheduledDate,
            startedAt: timestamp,
            status: "in_progress",
            createdAt: timestamp,
            updatedAt: timestamp,
          };

          const catalog = await database.exercises.bulkGet(configurations.map(({ exerciseId }) => exerciseId));
          const sessionExercises = configurations.map((configuration, index) => {
            const exercise = catalog[index];
            if (!exercise) throw new Error("Exercise not found");
            return createSessionSnapshot(session.id, configuration, resolveExercise(exercise), previousExercises);
          });

          await database.workoutSessions.add(session);

          await database.sessionExercises.bulkAdd(sessionExercises);

          return session;
        },
      );
    },

    async setLastExercise(id: string, sessionExerciseId: string): Promise<void> {
      await database.transaction(
        "rw",
        database.workoutSessions,
        database.sessionExercises,
        async () => {
          const session = await database.workoutSessions.get(id);

          if (!session || session.status !== "in_progress") {
            throw new Error("No active workout session found");
          }

          const exercise = await database.sessionExercises.get(sessionExerciseId);

          if (!exercise || exercise.sessionId !== session.id) {
            throw new Error("Exercise does not belong to this session");
          }

          await database.workoutSessions.update(id, {
            lastSessionExerciseId: sessionExerciseId,
            updatedAt: new Date().toISOString(),
          });
        },
      );
    },

    async setSetCompleted(
      id: string, sessionExerciseId: string, setId: string, completed: boolean,
    ): Promise<SessionExercise> {
      const updated = await mutateExercise(id, sessionExerciseId, (record) => updateSetExecution(
        requireSingleRepsWeight(record), setId, "single", { kind: completed ? "complete" : "reopen" },
      ));
      return readLegacySessionExercise(updated);
    },

    async complete(id: string): Promise<WorkoutSession> {
      return database.transaction("rw", database.workoutSessions, database.workouts, database.workoutPlans, async () => {
        const session = await database.workoutSessions.get(id);

        if (!session || session.status !== "in_progress") {
          throw new Error("No active workout session found");
        }

        const now = new Date().toISOString();

        const updated: WorkoutSession = {
          ...session,
          timer: undefined,
          timerRevision: session.timer ? nextTimerRevision(session) : session.timerRevision,
          status: "completed",
          endedAt: now,
          updatedAt: now,
        };

        await database.workoutSessions.put(updated);

        const workout = session.workoutId ? await database.workouts.get(session.workoutId) : undefined;
        const plan = workout ? await database.workoutPlans.get(workout.planId) : undefined;
        if (plan && !plan.startDate) {
          await database.workoutPlans.update(plan.id, {
            startDate: toLocalDateKey(new Date(session.startedAt)),
            updatedAt: now,
          });
        }

        return updated;
      });
    },

    async cancel(id: string): Promise<WorkoutSession> {
      return database.transaction("rw", database.workoutSessions, async () => {
        const session = await database.workoutSessions.get(id);

        if (!session || session.status !== "in_progress") {
          throw new Error("No active workout session found");
        }

        const now = new Date().toISOString();

        const updated: WorkoutSession = {
          ...session,
          timer: undefined,
          timerRevision: session.timer ? nextTimerRevision(session) : session.timerRevision,
          status: "cancelled",
          endedAt: now,
          updatedAt: now,
        };

        await database.workoutSessions.put(updated);

        return updated;
      });
    },

    async remove(id: string): Promise<void> {
      await database.transaction(
        "rw",
        database.workoutSessions,
        database.sessionExercises,
        async () => {
          await database.sessionExercises.where("sessionId").equals(id).delete();

          await database.workoutSessions.delete(id);
        },
      );
    },
  };
}

export const workoutSessionApi = createWorkoutSessionApi(db);
