import { v4 as uuidv4 } from "uuid";

import { db } from "../db";
import type { WorkoutSession, SessionExercise, SessionSet } from "../db";

type SessionStatus = WorkoutSession["status"];

type StartSessionInput = {
  workoutId: string;
  scheduledDate?: string;
};

type ExerciseChanges = Partial<Pick<SessionExercise, "restSeconds" | "sets">>;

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

  getInProgress(): Promise<WorkoutSession | undefined> {
    return db.workoutSessions.where("status").equals("in_progress").first();
  },

  getByScheduledDate(date: string): Promise<WorkoutSession[]> {
    return db.workoutSessions.where("scheduledDate").equals(date).toArray();
  },

  getExercises(sessionId: string): Promise<SessionExercise[]> {
    return db.sessionExercises
      .where("[sessionId+order]")
      .between([sessionId, -Infinity], [sessionId, Infinity])
      .toArray();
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
          sets: (changes.sets ?? exercise.sets).map((set) => ({
            ...set,
          })),
        };

        await db.sessionExercises.put(updated);

        return updated;
      },
    );
  },

  async start(input: StartSessionInput): Promise<WorkoutSession> {
    return db.transaction(
      "rw",
      db.workouts,
      db.workoutSessions,
      db.exerciseConfigurations,
      db.exercises,
      db.sessionExercises,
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

        const configurations = await db.exerciseConfigurations
          .where("[workoutId+order]")
          .between([workout.id, -Infinity], [workout.id, Infinity])
          .toArray();

        if (!configurations.length) {
          throw new Error("Workout has no exercises");
        }

        // Find the most recent completed session
        // belonging to the same workout.
        const completedSessions = await db.workoutSessions
          .where("workoutId")
          .equals(workout.id)
          .filter((session) => session.status === "completed")
          .toArray();

        const lastCompletedSession = completedSessions.sort((a, b) =>
          (b.endedAt ?? b.startedAt).localeCompare(a.endedAt ?? a.startedAt),
        )[0];

        // Load the exercises performed in the previous session.
        const previousExercises = lastCompletedSession
          ? await db.sessionExercises
              .where("sessionId")
              .equals(lastCompletedSession.id)
              .toArray()
          : [];

        const previousExercisesById = new Map(
          previousExercises.map((exercise) => [exercise.exerciseId, exercise]),
        );

        const now = new Date().toISOString();

        const session: WorkoutSession = {
          id: uuidv4(),
          workoutId: workout.id,
          workoutName: workout.name,
          scheduledDate: input.scheduledDate,
          startedAt: now,
          status: "in_progress",
          createdAt: now,
          updatedAt: now,
        };

        const sessionExercises: SessionExercise[] = [];

        for (const configuration of configurations) {
          const exercise = await db.exercises.get(configuration.exerciseId);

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
    return db.transaction("rw", db.workoutSessions, async () => {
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
