import { v4 as uuidv4 } from "uuid";

import { db } from "../db";
import { exerciseApi } from "./exercise";
import type {
  Workout,
  WorkoutPlan,
  WorkoutSession,
  SessionExercise,
  SessionSet,
} from "../db";

type SessionStatus = WorkoutSession["status"];

type StartSessionInput = {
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

function createSessionSets(
  sets: Pick<SessionSet, "reps" | "weightKg">[],
): SessionSet[] {
  return sets.map((set) => ({
    id: uuidv4(),
    reps: set.reps,
    weightKg: set.weightKg,
    completed: false,
  }));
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

  const plan = await db.workoutPlans.get(workout.planId);

  if (!plan) {
    throw new Error("Workout plan not found");
  }

  if (!isWithinPlanPeriod(scheduledDate, plan)) {
    throw new Error("Scheduled date is outside the workout plan period");
  }

  const sessions = await db.workoutSessions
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

export const workoutSessionApi = {
  getAll(): Promise<WorkoutSession[]> {
    return db.workoutSessions.orderBy("startedAt").reverse().toArray();
  },

  getById(id: string): Promise<WorkoutSession | undefined> {
    return db.workoutSessions.get(id);
  },

  getByWorkoutId(workoutId: string): Promise<WorkoutSession[]> {
    return db.workoutSessions.where("workoutId").equals(workoutId).toArray();
  },

  getByStatus(status: SessionStatus): Promise<WorkoutSession[]> {
    return db.workoutSessions.where("status").equals(status).toArray();
  },

  async hasCompletedSessions(): Promise<boolean> {
    return (await db.workoutSessions.where("status").equals("completed").count()) > 0;
  },

  getInProgress(): Promise<WorkoutSession | undefined> {
    return db.workoutSessions.where("status").equals("in_progress").first();
  },

  getByScheduledDate(date: string): Promise<WorkoutSession[]> {
    return db.workoutSessions.where("scheduledDate").equals(date).toArray();
  },

  async getScheduledOccurrences(
    workoutId: string,
    referenceDate: string,
  ): Promise<ScheduledOccurrence[]> {
    const reference = parseLocalDate(referenceDate);

    return db.transaction(
      "r",
      db.workouts,
      db.workoutPlans,
      db.workoutSessions,
      async () => {
        const workout = await db.workouts.get(workoutId);

        if (!workout) {
          throw new Error("Workout not found");
        }

        const plan = await db.workoutPlans.get(workout.planId);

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

          const sessions = await db.workoutSessions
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
      await db.sessionExercises.where("sessionId").anyOf(sessionIds).each(({ sessionId }) => {
        counts.set(sessionId, (counts.get(sessionId) ?? 0) + 1);
      });
    }
    return counts;
  },

  getExercises(sessionId: string): Promise<SessionExercise[]> {
    return db.sessionExercises
      .where("[sessionId+order]")
      .between([sessionId, -Infinity], [sessionId, Infinity])
      .toArray();
  },

  async assignScheduledDate(
    sessionId: string,
    scheduledDate: string,
  ): Promise<WorkoutSession> {
    return db.transaction(
      "rw",
      db.workouts,
      db.workoutPlans,
      db.workoutSessions,
      async () => {
        const session = await db.workoutSessions.get(sessionId);

        if (!session || session.status === "cancelled") {
          throw new Error("Session not found or cancelled");
        }

        if (!session.workoutId) {
          throw new Error("Session has no associated workout");
        }

        const workout = await db.workouts.get(session.workoutId);

        if (!workout) {
          throw new Error("Workout not found");
        }

        await validateScheduledOccurrence(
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

        await db.workoutSessions.put(updated);

        return updated;
      },
    );
  },

  async clearScheduledDate(sessionId: string): Promise<WorkoutSession> {
    return db.transaction("rw", db.workoutSessions, async () => {
      const session = await db.workoutSessions.get(sessionId);

      if (!session || session.status === "cancelled") {
        throw new Error("Session not found or cancelled");
      }

      const updated: WorkoutSession = {
        ...session,
        scheduledDate: undefined,
        updatedAt: new Date().toISOString(),
      };

      await db.workoutSessions.put(updated);

      return updated;
    });
  },

  async updateExercise(
    sessionId: string,
    sessionExerciseId: string,
    changes: ExerciseChanges,
  ): Promise<SessionExercise> {
    return db.transaction(
      "rw",
      db.workoutSessions,
      db.sessionExercises,
      async () => {
        const session = await db.workoutSessions.get(sessionId);

        if (!session || session.status !== "in_progress") {
          throw new Error("No active workout session found");
        }

        const exercise = await db.sessionExercises.get(sessionExerciseId);

        if (!exercise || exercise.sessionId !== sessionId) {
          throw new Error("Exercise does not belong to this session");
        }

        if (
          changes.restSeconds !== undefined &&
          (!Number.isInteger(changes.restSeconds) || changes.restSeconds < 0)
        ) {
          throw new Error("Invalid rest seconds");
        }

        if (changes.sets !== undefined) {
          if (changes.sets.length === 0) {
            throw new Error("At least one set is required");
          }

          const ids = changes.sets.map((set) => set.id);

          if (new Set(ids).size !== ids.length) {
            throw new Error("Duplicate set IDs");
          }

          for (const set of changes.sets) {
            if (
              !set.id ||
              !Number.isInteger(set.reps) ||
              set.reps < 0 ||
              (set.weightKg !== null &&
                (!Number.isFinite(set.weightKg) || set.weightKg < 0)) ||
              typeof set.completed !== "boolean"
            ) {
              throw new Error("Invalid exercise set");
            }
          }
        }

        const updated: SessionExercise = {
          ...exercise,
          ...changes,
          sets: (changes.sets ?? exercise.sets).map((set) => ({ ...set })),
        };

        await db.sessionExercises.put(updated);

        return updated;
      },
    );
  },

  async start(input: StartSessionInput): Promise<WorkoutSession> {
    return db.transaction(
      "rw",
      [
        db.workoutPlans,
        db.workouts,
        db.workoutSessions,
        db.exerciseConfigurations,
        db.exercises,
        db.sessionExercises,
      ],
      async () => {
        const existing = await db.workoutSessions
          .where("status")
          .equals("in_progress")
          .first();

        if (existing) {
          throw new Error("A workout session is already in progress");
        }

        const workout = await db.workouts.get(input.workoutId);

        if (!workout) {
          throw new Error("Workout not found");
        }

        if (input.requireActivePlan && !(await db.workoutPlans.get(workout.planId))?.isActive) {
          throw new Error("L’allenamento non appartiene più alla scheda attiva.");
        }

        const now = new Date();

        if (input.scheduledDate !== undefined) {
          await validateScheduledOccurrence(workout, input.scheduledDate, now);
        }

        const configurations = await db.exerciseConfigurations
          .where("[workoutId+order]")
          .between([workout.id, -Infinity], [workout.id, Infinity])
          .toArray();

        if (!configurations.length) {
          throw new Error("Workout has no exercises");
        }

        const completedSessions = await db.workoutSessions
          .where("workoutId")
          .equals(workout.id)
          .filter((session) => session.status === "completed")
          .toArray();

        const lastCompletedSession = completedSessions.sort((a, b) =>
          (b.endedAt ?? b.startedAt).localeCompare(a.endedAt ?? a.startedAt),
        )[0];

        const previousExercises = lastCompletedSession
          ? await db.sessionExercises
              .where("sessionId")
              .equals(lastCompletedSession.id)
              .toArray()
          : [];

        const previousExercisesById = new Map(
          previousExercises.map((exercise) => [exercise.exerciseId, exercise]),
        );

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

        const sessionExercises: SessionExercise[] = [];

        for (const configuration of configurations) {
          const exercise = await exerciseApi.getById(configuration.exerciseId);

          if (!exercise) {
            throw new Error("Exercise not found");
          }

          const previousExercise = previousExercisesById.get(
            configuration.exerciseId,
          );

          const sets = previousExercise
            ? createSessionSets(previousExercise.sets)
            : createSessionSets(configuration.sets);

          sessionExercises.push({
            id: uuidv4(),
            sessionId: session.id,
            exerciseId: exercise.id,
            exerciseName: exercise.name,
            order: configuration.order,
            restSeconds:
              previousExercise?.restSeconds ?? configuration.restSeconds,
            notes: configuration.notes,
            equipment: exercise.equipment,
            sets,
          });
        }

        await db.workoutSessions.add(session);

        await db.sessionExercises.bulkAdd(sessionExercises);

        return session;
      },
    );
  },

  async setLastExercise(id: string, sessionExerciseId: string): Promise<void> {
    await db.transaction(
      "rw",
      db.workoutSessions,
      db.sessionExercises,
      async () => {
        const session = await db.workoutSessions.get(id);

        if (!session || session.status !== "in_progress") {
          throw new Error("No active workout session found");
        }

        const exercise = await db.sessionExercises.get(sessionExerciseId);

        if (!exercise || exercise.sessionId !== session.id) {
          throw new Error("Exercise does not belong to this session");
        }

        await db.workoutSessions.update(id, {
          lastSessionExerciseId: sessionExerciseId,
          updatedAt: new Date().toISOString(),
        });
      },
    );
  },

  async setSetCompleted(
    id: string,
    sessionExerciseId: string,
    setId: string,
    completed: boolean,
  ): Promise<SessionExercise> {
    return db.transaction(
      "rw",
      db.workoutSessions,
      db.sessionExercises,
      async () => {
        const session = await db.workoutSessions.get(id);

        if (!session || session.status !== "in_progress") {
          throw new Error("No active workout session found");
        }

        const exercise = await db.sessionExercises.get(sessionExerciseId);

        if (!exercise || exercise.sessionId !== session.id) {
          throw new Error("Exercise does not belong to this session");
        }

        const set = exercise.sets.find((item) => item.id === setId);

        if (!set) {
          throw new Error("Set not found");
        }

        const updated: SessionExercise = {
          ...exercise,
          sets: exercise.sets.map((item) =>
            item.id === setId ? { ...item, completed } : item,
          ),
        };

        await db.sessionExercises.put(updated);

        return updated;
      },
    );
  },

  async complete(id: string): Promise<WorkoutSession> {
    return db.transaction("rw", db.workoutSessions, db.workouts, db.workoutPlans, async () => {
      const session = await db.workoutSessions.get(id);

      if (!session || session.status !== "in_progress") {
        throw new Error("No active workout session found");
      }

      const now = new Date().toISOString();

      const updated: WorkoutSession = {
        ...session,
        status: "completed",
        endedAt: now,
        updatedAt: now,
      };

      await db.workoutSessions.put(updated);

      const workout = session.workoutId ? await db.workouts.get(session.workoutId) : undefined;
      const plan = workout ? await db.workoutPlans.get(workout.planId) : undefined;
      if (plan && !plan.startDate) {
        await db.workoutPlans.update(plan.id, {
          startDate: toLocalDateKey(new Date(session.startedAt)),
          updatedAt: now,
        });
      }

      return updated;
    });
  },

  async cancel(id: string): Promise<WorkoutSession> {
    return db.transaction("rw", db.workoutSessions, async () => {
      const session = await db.workoutSessions.get(id);

      if (!session || session.status !== "in_progress") {
        throw new Error("No active workout session found");
      }

      const now = new Date().toISOString();

      const updated: WorkoutSession = {
        ...session,
        status: "cancelled",
        endedAt: now,
        updatedAt: now,
      };

      await db.workoutSessions.put(updated);

      return updated;
    });
  },

  async remove(id: string): Promise<void> {
    await db.transaction(
      "rw",
      db.workoutSessions,
      db.sessionExercises,
      async () => {
        await db.sessionExercises.where("sessionId").equals(id).delete();

        await db.workoutSessions.delete(id);
      },
    );
  },
};
