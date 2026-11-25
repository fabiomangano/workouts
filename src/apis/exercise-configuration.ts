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

export function validateSets(sets: ExerciseSet[]): void {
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
    throw new Error("Invalid exercise sets");
  }
}

export function validateRestSeconds(restSeconds: number): void {
  if (!Number.isInteger(restSeconds) || restSeconds < 0) {
    throw new Error("Rest seconds must be a non-negative integer");
  }
}

function validateOrder(order: number): void {
  if (!Number.isInteger(order) || order < 0) {
    throw new Error("Exercise order must be a non-negative integer");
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

        if (!exercise || exercise.isArchived) {
          throw new Error("Exercise not found");
        }

        const existing = await db.exerciseConfigurations
          .where("workoutId")
          .equals(input.workoutId)
          .toArray();

        if (
          existing.some(
            (configuration) => configuration.exerciseId === input.exerciseId,
          )
        ) {
          throw new Error("Exercise already exists in this workout");
        }

        const order = existing.length
          ? Math.max(...existing.map((configuration) => configuration.order)) +
            1
          : 0;

        const now = new Date().toISOString();

        const configuration: ExerciseConfiguration = {
          id: uuidv4(),
          workoutId: input.workoutId,
          exerciseId: input.exerciseId,
          order,
          restSeconds: input.restSeconds,
          notes: input.notes,
          sets: cloneSets(input.sets),
          createdAt: now,
          updatedAt: now,
        };

        await db.exerciseConfigurations.add(configuration);

        return configuration;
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

    if (changes.restSeconds !== undefined) {
      validateRestSeconds(changes.restSeconds);
    }

    if (changes.order !== undefined) {
      validateOrder(changes.order);
    }

    return db.transaction("rw", db.exerciseConfigurations, async () => {
      const current = await db.exerciseConfigurations.get(id);

      if (!current) {
        throw new Error("Exercise configuration not found");
      }

      const updated: ExerciseConfiguration = {
        ...current,
        ...changes,
        sets:
          changes.sets !== undefined
            ? cloneSets(changes.sets)
            : cloneSets(current.sets),
        updatedAt: new Date().toISOString(),
      };

      await db.exerciseConfigurations.put(updated);

      return updated;
    });
  },

  async remove(id: string): Promise<void> {
    await db.transaction(
      "rw",
      db.exerciseConfigurations,
      db.workoutSessions,
      async () => {
        const configuration = await db.exerciseConfigurations.get(id);

        if (!configuration) return;

        const activeSessions = await db.workoutSessions
          .where("workoutId")
          .equals(configuration.workoutId)
          .filter((session) => session.status === "in_progress")
          .count();

        if (activeSessions > 0) {
          throw new Error(
            "Cannot remove an exercise during an active workout session",
          );
        }

        await db.exerciseConfigurations.delete(id);
      },
    );
  },

  async saveWorkoutConfiguration(
    workoutId: string,
    configurations: Omit<ConfigurationInput, "workoutId">[],
    baseline: Pick<ExerciseConfiguration, "id" | "updatedAt">[],
  ): Promise<void> {
    const ids = new Set(configurations.map((item) => item.exerciseId));
    if (ids.size !== configurations.length) throw new Error("Un esercizio è presente più volte.");
    for (const item of configurations) {
      validateSets(item.sets);
      validateRestSeconds(item.restSeconds);
    }

    await db.transaction("rw", db.workouts, db.exercises, db.exerciseConfigurations, db.workoutSessions, async () => {
      if (!(await db.workouts.get(workoutId))) throw new Error("Allenamento non trovato.");
      const existing = await db.exerciseConfigurations.where("workoutId").equals(workoutId).toArray();
      const versions = new Map(baseline.map((item) => [item.id, item.updatedAt]));
      if (existing.length !== baseline.length || existing.some((item) => versions.get(item.id) !== item.updatedAt)) {
        throw new Error("La configurazione è cambiata. Riapri l’allenamento per modificarla.");
      }

      const removed = existing.filter((item) => !ids.has(item.exerciseId));
      if (removed.length > 0) {
        const active = await db.workoutSessions.where("workoutId").equals(workoutId)
          .filter((session) => session.status === "in_progress").first();
        if (active) throw new Error("Non puoi rimuovere esercizi durante una sessione in corso.");
      }
      const catalog = await db.exercises.bulkGet([...ids]);
      const previous = new Map(existing.map((item) => [item.exerciseId, item]));
      if (catalog.some((item) => !item || (item.isArchived && !previous.has(item.id)))) {
        throw new Error("Un esercizio non è più disponibile nel catalogo.");
      }
      const now = new Date().toISOString();
      await db.exerciseConfigurations.bulkDelete(removed.map((item) => item.id));
      await db.exerciseConfigurations.bulkPut(configurations.map((item, order) => {
        const current = previous.get(item.exerciseId);
        return {
          ...item, id: current?.id ?? uuidv4(), workoutId, order,
          sets: cloneSets(item.sets), createdAt: current?.createdAt ?? now, updatedAt: now,
        };
      }));
    });
  },

  async reorder(workoutId: string, configurationIds: string[]): Promise<void> {
    await db.transaction("rw", db.exerciseConfigurations, async () => {
      const configurations = await db.exerciseConfigurations
        .where("workoutId")
        .equals(workoutId)
        .toArray();

      if (
        configurations.length !== configurationIds.length ||
        new Set(configurationIds).size !== configurationIds.length
      ) {
        throw new Error("Invalid exercise configuration order");
      }

      const existingIds = new Set(
        configurations.map((configuration) => configuration.id),
      );

      if (configurationIds.some((id) => !existingIds.has(id))) {
        throw new Error(
          "Exercise configurations do not belong to this workout",
        );
      }

      const orderById = new Map(
        configurationIds.map((id, index) => [id, index]),
      );

      const now = new Date().toISOString();

      await db.exerciseConfigurations.bulkPut(
        configurations.map((configuration) => ({
          ...configuration,
          order: orderById.get(configuration.id)!,
          updatedAt: now,
        })),
      );
    });
  },
};
