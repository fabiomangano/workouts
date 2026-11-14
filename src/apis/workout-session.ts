import { db } from "../db";
import type { WorkoutSession } from "../db";

type SessionStatus = WorkoutSession["status"];

type StartSessionInput = {
  workoutId: string;
  scheduledDate?: string;
};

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

  async start(input: StartSessionInput): Promise<WorkoutSession> {
    return db.transaction("rw", db.workouts, db.workoutSessions, async () => {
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

      const now = new Date().toISOString();

      const session: WorkoutSession = {
        id: crypto.randomUUID(),
        workoutId: workout.id,
        workoutName: workout.name,
        scheduledDate: input.scheduledDate,
        startedAt: now,
        status: "in_progress",
        completedSets: {},
        createdAt: now,
        updatedAt: now,
      };

      await db.workoutSessions.add(session);

      return session;
    });
  },

  async setLastExercise(id: string, exerciseConfigId: string): Promise<void> {
    await db.transaction(
      "rw",
      db.workoutSessions,
      db.exerciseConfigurations,
      async () => {
        const session = await db.workoutSessions.get(id);

        if (!session || session.status !== "in_progress") {
          throw new Error("No active workout session found");
        }

        const configuration =
          await db.exerciseConfigurations.get(exerciseConfigId);

        if (!configuration || configuration.workoutId !== session.workoutId) {
          throw new Error(
            "Exercise configuration does not belong to this workout",
          );
        }

        await db.workoutSessions.update(id, {
          lastExerciseConfigId: exerciseConfigId,
          updatedAt: new Date().toISOString(),
        });
      },
    );
  },

  async setSetCompleted(
    id: string,
    exerciseConfigId: string,
    setId: string,
    completed: boolean,
  ): Promise<WorkoutSession> {
    return db.transaction(
      "rw",
      db.workoutSessions,
      db.exerciseConfigurations,
      async () => {
        const session = await db.workoutSessions.get(id);

        if (!session || session.status !== "in_progress") {
          throw new Error("No active workout session found");
        }

        const configuration =
          await db.exerciseConfigurations.get(exerciseConfigId);

        if (!configuration || configuration.workoutId !== session.workoutId) {
          throw new Error(
            "Exercise configuration does not belong to this workout",
          );
        }

        if (!configuration.sets.some((set) => set.id === setId)) {
          throw new Error("Set not found");
        }

        const completedSetIds = new Set(
          session.completedSets[exerciseConfigId] ?? [],
        );

        if (completed) {
          completedSetIds.add(setId);
        } else {
          completedSetIds.delete(setId);
        }

        const updated: WorkoutSession = {
          ...session,
          completedSets: {
            ...session.completedSets,
            [exerciseConfigId]: [...completedSetIds],
          },
          updatedAt: new Date().toISOString(),
        };

        await db.workoutSessions.put(updated);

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
    await db.workoutSessions.delete(id);
  },
};
