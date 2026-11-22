import { v4 as uuidv4 } from "uuid";

import { db } from "../db";
import type { Workout } from "../db";

type WorkoutInput = Pick<Workout, "planId" | "name" | "weekdays">;

type WorkoutChanges = Partial<Pick<Workout, "name" | "order" | "weekdays">>;

function validateWeekdays(weekdays: number[]): void {
  if (weekdays.some((day) => !Number.isInteger(day) || day < 1 || day > 7)) {
    throw new Error("Weekdays must be between 1 and 7");
  }

  if (new Set(weekdays).size !== weekdays.length) {
    throw new Error("Duplicate weekdays are not allowed");
  }
}

function normalizeWeekdays(weekdays: number[]): number[] {
  validateWeekdays(weekdays);

  return [...weekdays].sort((a, b) => a - b);
}

function validateName(name: string): string {
  const trimmedName = name.trim();

  if (!trimmedName) {
    throw new Error("Workout name is required");
  }

  return trimmedName;
}

function validateOrder(order: number): void {
  if (!Number.isInteger(order) || order < 0) {
    throw new Error("Workout order must be a non-negative integer");
  }
}

export const workoutApi = {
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

  async create(input: WorkoutInput): Promise<Workout> {
    const name = validateName(input.name);
    const weekdays = normalizeWeekdays(input.weekdays);

    return db.transaction("rw", db.workoutPlans, db.workouts, async () => {
      const plan = await db.workoutPlans.get(input.planId);

      if (!plan) {
        throw new Error("Workout plan not found");
      }

      const existingWorkouts = await db.workouts
        .where("planId")
        .equals(input.planId)
        .toArray();

      const nextOrder =
        existingWorkouts.length > 0
          ? Math.max(...existingWorkouts.map((workout) => workout.order)) + 1
          : 0;

      const now = new Date().toISOString();

      const workout: Workout = {
        id: uuidv4(),
        planId: input.planId,
        name,
        weekdays,
        order: nextOrder,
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
        changes.name !== undefined ? validateName(changes.name) : current.name;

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

        const activeSessions = await db.workoutSessions
          .where("workoutId")
          .equals(id)
          .filter((session) => session.status === "in_progress")
          .count();

        if (activeSessions > 0) {
          throw new Error("Cannot delete a workout with an active session");
        }

        // Preserve historical sessions in the calendar.
        await db.workoutSessions
          .where("workoutId")
          .equals(id)
          .modify((session) => {
            delete session.workoutId;
          });

        // Remove exercise configurations belonging to the workout.
        await db.exerciseConfigurations.where("workoutId").equals(id).delete();

        await db.workouts.delete(id);
      },
    );
  },
};
