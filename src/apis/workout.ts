import { v4 as uuidv4 } from "uuid";

import { db } from "../db";
import type { AppDatabase, Workout } from "../db";
import { copyWorkoutConfigurations } from "./exercise-configuration";

type WorkoutInput = Pick<Workout, "planId" | "name" | "weekdays">;

type WorkoutChanges = Partial<Pick<Workout, "name" | "order" | "weekdays">>;

function suggestWorkoutName(workouts: readonly Workout[]): string {
  const names = new Set(workouts.map(({ name }) => name.trim().toLowerCase()));
  let number = workouts.length + 1;
  while (names.has(`allenamento ${number}`)) number++;
  return `Allenamento ${number}`;
}

function validateWeekdays(weekdays: number[]): void {
  if (weekdays.some((day) => !Number.isInteger(day) || day < 1 || day > 7)) {
    throw new Error("Weekdays must be between 1 and 7");
  }

  if (new Set(weekdays).size !== weekdays.length) {
    throw new Error("Duplicate weekdays are not allowed");
  }
}

export function normalizeWeekdays(weekdays: number[]): number[] {
  validateWeekdays(weekdays);

  return [...weekdays].sort((a, b) => a - b);
}

export function validateWorkoutName(name: string): string {
  const normalized = name.trim();

  if (!normalized) {
    throw new Error("Workout name is required");
  }

  return normalized;
}

export function duplicateWorkout(id: string, database: AppDatabase = db): Promise<Workout> {
  const { workouts, exerciseConfigurations } = database;
  return database.transaction("rw", workouts, exerciseConfigurations, async () => {
    const source = await workouts.get(id);
    if (!source) throw new Error("Allenamento non trovato.");
    const siblings = await workouts.where("planId").equals(source.planId).toArray();
    const now = new Date().toISOString();
    const copy: Workout = {
      ...source, id: uuidv4(), name: `${source.name} (copia)`, weekdays: [],
      order: Math.max(...siblings.map(({ order }) => order)) + 1, createdAt: now, updatedAt: now,
    };
    await workouts.add(copy);
    await copyWorkoutConfigurations(database, id, copy.id, now);
    return copy;
  });
}

function validateOrder(order: number): void {
  if (!Number.isInteger(order) || order < 0) {
    throw new Error("Workout order must be a non-negative integer");
  }
}

export const workoutApi = {
  suggestName: suggestWorkoutName,
  duplicate: duplicateWorkout,

  getAll(): Promise<Workout[]> {
    return db.workouts.toArray();
  },

  getById(id: string): Promise<Workout | undefined> {
    return db.workouts.get(id);
  },

  getByPlanId(planId: string): Promise<Workout[]> {
    return db.workouts
      .where("[planId+order]")
      .between([planId, -Infinity], [planId, Infinity])
      .toArray();
  },

  getByWeekday(planId: string, weekday: number): Promise<Workout[]> {
    if (!Number.isInteger(weekday) || weekday < 1 || weekday > 7) {
      throw new Error("Weekday must be between 1 and 7");
    }

    return db.workouts
      .where("planId")
      .equals(planId)
      .filter((workout) => workout.weekdays.includes(weekday))
      .toArray();
  },

  async create(input: WorkoutInput, { useSuggestedName = false } = {}): Promise<Workout> {
    const name = validateWorkoutName(input.name);
    const weekdays = normalizeWeekdays(input.weekdays);

    return db.transaction("rw", db.workoutPlans, db.workouts, async () => {
      const plan = await db.workoutPlans.get(input.planId);

      if (!plan) {
        throw new Error("Workout plan not found");
      }

      const existing = await db.workouts
        .where("planId")
        .equals(input.planId)
        .toArray();

      const order = existing.length
        ? Math.max(...existing.map((workout) => workout.order)) + 1
        : 0;

      const now = new Date().toISOString();

      const workout: Workout = {
        id: uuidv4(),
        planId: input.planId,
        name: useSuggestedName && existing.some(
          (workout) => workout.name.trim().toLowerCase() === name.toLowerCase(),
        )
          ? suggestWorkoutName(existing)
          : name,
        weekdays,
        order,
        createdAt: now,
        updatedAt: now,
      };

      await db.workouts.add(workout);

      return workout;
    });
  },

  async update(id: string, changes: WorkoutChanges): Promise<Workout> {
    return db.transaction("rw", db.workouts, async () => {
      const current = await db.workouts.get(id);

      if (!current) {
        throw new Error("Workout not found");
      }

      const name =
        changes.name !== undefined ? validateWorkoutName(changes.name) : current.name;

      const weekdays =
        changes.weekdays !== undefined
          ? normalizeWeekdays(changes.weekdays)
          : current.weekdays;

      const order = changes.order ?? current.order;

      validateOrder(order);

      const updated: Workout = {
        ...current,
        name,
        weekdays,
        order,
        updatedAt: new Date().toISOString(),
      };

      await db.workouts.put(updated);

      return updated;
    });
  },

  async remove(id: string): Promise<void> {
    await db.transaction(
      "rw",
      db.workouts,
      db.exerciseConfigurations,
      db.workoutSessions,
      async () => {
        const workout = await db.workouts.get(id);

        if (!workout) return;

        const active = await db.workoutSessions
          .where("workoutId")
          .equals(id)
          .filter((session) => session.status === "in_progress")
          .count();

        if (active > 0) {
          throw new Error("Cannot delete a workout with an active session");
        }

        // Preserve session history without referencing
        // a workout that no longer exists.
        await db.workoutSessions
          .where("workoutId")
          .equals(id)
          .modify((session) => {
            delete session.workoutId;
          });

        // Remove exercise configurations.
        await db.exerciseConfigurations.where("workoutId").equals(id).delete();

        // Remove the workout.
        await db.workouts.delete(id);
      },
    );
  },
};
