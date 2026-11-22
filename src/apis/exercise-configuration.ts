import { v4 as uuidv4 } from "uuid";

import { db } from "../db";
import type { ExerciseConfiguration, ExerciseSet } from "../db";

type ConfigurationInput = Omit<
  ExerciseConfiguration,
  "id" | "order" | "createdAt" | "updatedAt"
>;

type ConfigurationChanges = Partial<
  Pick<ExerciseConfiguration, "order" | "restSeconds" | "notes" | "sets">
>;

function validateSets(sets: ExerciseSet[]): void {
  if (!sets.length) {
    throw new Error("At least one set is required");
  }

  if (new Set(sets.map((set) => set.id)).size !== sets.length) {
    throw new Error("Duplicate set IDs");
  }

  if (
    sets.some(
      (set) =>
        !set.id ||
        !Number.isInteger(set.reps) ||
        set.reps < 0 ||
        (set.weightKg !== null &&
          (!Number.isFinite(set.weightKg) || set.weightKg < 0)),
    )
  ) {
    throw new Error("Invalid set data");
  }
}

function validateOrder(order: number): void {
  if (!Number.isInteger(order) || order < 0) {
    throw new Error("Order must be a non-negative integer");
  }
}

function validateRestSeconds(restSeconds: number): void {
  if (!Number.isInteger(restSeconds) || restSeconds < 0) {
    throw new Error("Rest seconds must be a non-negative integer");
  }
}

function cloneSets(sets: ExerciseSet[]): ExerciseSet[] {
  return sets.map((set) => ({ ...set }));
}

export const exerciseConfigurationApi = {
  getById(id: string): Promise<ExerciseConfiguration | undefined> {
    return db.exerciseConfigurations.get(id);
  },

  getByWorkoutId(workoutId: string): Promise<ExerciseConfiguration[]> {
    return db.exerciseConfigurations
      .where("[workoutId+order]")
      .between([workoutId, -Infinity], [workoutId, Infinity])
      .toArray();
  },

  async create(input: ConfigurationInput): Promise<ExerciseConfiguration> {
    validateSets(input.sets);
    validateRestSeconds(input.restSeconds);

    return db.transaction(
      "rw",
      db.workouts,
      db.exercises,
      db.exerciseConfigurations,
      async () => {
        const workout = await db.workouts.get(input.workoutId);

        if (!workout) {
          throw new Error("Workout not found");
        }

        const exercise = await db.exercises.get(input.exerciseId);

        if (!exercise) {
          throw new Error("Exercise not found");
        }

        const configurations = await db.exerciseConfigurations
          .where("workoutId")
          .equals(input.workoutId)
          .toArray();

        const alreadyConfigured = configurations.some(
          (config) => config.exerciseId === input.exerciseId,
        );

        if (alreadyConfigured) {
          throw new Error("Exercise already configured in this workout");
        }

        const order = configurations.length
          ? Math.max(...configurations.map((config) => config.order)) + 1
          : 0;

        const now = new Date().toISOString();

        const config: ExerciseConfiguration = {
          ...input,
          id: uuidv4(),
          order,
          sets: cloneSets(input.sets),
          createdAt: now,
          updatedAt: now,
        };

        await db.exerciseConfigurations.add(config);

        return config;
      },
    );
  },

  async update(
    id: string,
    changes: ConfigurationChanges,
  ): Promise<ExerciseConfiguration> {
    if (changes.sets !== undefined) {
      validateSets(changes.sets);
    }

    if (changes.order !== undefined) {
      validateOrder(changes.order);
    }

    if (changes.restSeconds !== undefined) {
      validateRestSeconds(changes.restSeconds);
    }

    return db.transaction(
      "rw",
      db.exerciseConfigurations,
      db.workoutSessions,
      async () => {
        const current = await db.exerciseConfigurations.get(id);

        if (!current) {
          throw new Error("Exercise configuration not found");
        }

        const updated: ExerciseConfiguration = {
          ...current,
          ...changes,
          sets:
            changes.sets !== undefined ? cloneSets(changes.sets) : current.sets,
          updatedAt: new Date().toISOString(),
        };

        await db.exerciseConfigurations.put(updated);

        if (changes.sets !== undefined) {
          const allowed = new Set(changes.sets.map((set) => set.id));

          const sessions = await db.workoutSessions
            .where("workoutId")
            .equals(current.workoutId)
            .filter((session) => session.status === "in_progress")
            .toArray();

          for (const session of sessions) {
            const completed = (session.completedSets[id] ?? []).filter(
              (setId) => allowed.has(setId),
            );

            await db.workoutSessions.put({
              ...session,
              completedSets: {
                ...session.completedSets,
                [id]: completed,
              },
              updatedAt: new Date().toISOString(),
            });
          }
        }

        return updated;
      },
    );
  },

  async remove(id: string): Promise<void> {
    await db.transaction(
      "rw",
      db.exerciseConfigurations,
      db.workoutSessions,
      async () => {
        const current = await db.exerciseConfigurations.get(id);

        if (!current) return;

        const active = await db.workoutSessions
          .where("workoutId")
          .equals(current.workoutId)
          .filter((session) => session.status === "in_progress")
          .count();

        if (active > 0) {
          throw new Error(
            "Cannot remove an exercise configuration during an active session",
          );
        }

        await db.exerciseConfigurations.delete(id);
      },
    );
  },
};
