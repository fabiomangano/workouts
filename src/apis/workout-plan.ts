import { db, type WorkoutPlan } from "../db";
import { v4 as uuidv4 } from "uuid";

type PlanInput = Omit<
  WorkoutPlan,
  "id" | "isActive" | "createdAt" | "updatedAt"
>;

type PlanChanges = Partial<Pick<WorkoutPlan, "name" | "startDate" | "endDate">>;

function validatePlan(
  plan: Pick<WorkoutPlan, "name" | "startDate" | "endDate">,
): void {
  if (!plan.name.trim()) {
    throw new Error("Inserisci il nome della scheda.");
  }

  const isValidDate = (value: string): boolean => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }

    const date = new Date(`${value}T00:00:00Z`);

    return (
      !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
    );
  };

  if (!isValidDate(plan.startDate)) {
    throw new Error("Inserisci una data di inizio valida.");
  }

  if (plan.endDate) {
    if (!isValidDate(plan.endDate)) {
      throw new Error("Inserisci una data di fine valida.");
    }

    if (plan.endDate < plan.startDate) {
      throw new Error("La data di fine non può precedere quella di inizio.");
    }
  }
}

export const workoutPlanApi = {
  getAll: (): Promise<WorkoutPlan[]> =>
    db.workoutPlans.orderBy("startDate").reverse().toArray(),

  getById: (id: string): Promise<WorkoutPlan | undefined> =>
    db.workoutPlans.get(id),

  getActive: (): Promise<WorkoutPlan | undefined> =>
    db.workoutPlans.filter((plan) => plan.isActive).first(),

  async create(input: PlanInput): Promise<WorkoutPlan> {
    const data = {
      name: input.name.trim(),
      startDate: input.startDate,
      endDate: input.endDate || undefined,
    };

    validatePlan(data);

    const now = new Date().toISOString();

    const plan: WorkoutPlan = {
      ...data,
      id: uuidv4(),
      isActive: false,
      createdAt: now,
      updatedAt: now,
    };

    await db.workoutPlans.add(plan);

    return plan;
  },

  async update(id: string, changes: PlanChanges): Promise<WorkoutPlan> {
    return db.transaction("rw", db.workoutPlans, async () => {
      const current = await db.workoutPlans.get(id);

      if (!current) {
        throw new Error("Workout plan not found");
      }

      const updated: WorkoutPlan = {
        ...current,
        ...changes,
        name: changes.name === undefined ? current.name : changes.name.trim(),
        endDate:
          changes.endDate === undefined
            ? current.endDate
            : changes.endDate || undefined,
        updatedAt: new Date().toISOString(),
      };

      validatePlan(updated);

      await db.workoutPlans.put(updated);

      return updated;
    });
  },

  async activate(id: string): Promise<void> {
    await db.transaction(
      "rw",
      db.workoutPlans,
      db.workouts,
      db.exerciseConfigurations,
      async () => {
        const target = await db.workoutPlans.get(id);

        if (!target) {
          throw new Error("Workout plan not found");
        }

        validatePlan(target);

        const workouts = await db.workouts.where("planId").equals(id).toArray();

        const scheduledWorkouts = workouts.filter(
          (workout) => workout.weekdays.length > 0,
        );

        if (scheduledWorkouts.length === 0) {
          throw new Error(
            "La scheda deve contenere almeno un allenamento programmato.",
          );
        }

        // Each weekday can belong to only one workout in a plan.
        const assignedDays = new Set<number>();

        for (const workout of workouts) {
          for (const day of workout.weekdays) {
            if (!Number.isInteger(day) || day < 1 || day > 7) {
              throw new Error(
                "La scheda contiene un giorno della settimana non valido.",
              );
            }

            if (assignedDays.has(day)) {
              throw new Error(
                "Uno o più giorni sono assegnati a più allenamenti.",
              );
            }

            assignedDays.add(day);
          }
        }

        const workoutIds = scheduledWorkouts.map((workout) => workout.id);

        const configurations = await db.exerciseConfigurations
          .where("workoutId")
          .anyOf(workoutIds)
          .toArray();

        const configuredWorkoutIds = new Set(
          configurations.map((config) => config.workoutId),
        );

        // Every scheduled workout must have at least one exercise.
        const hasIncompleteWorkout = scheduledWorkouts.some(
          (workout) => !configuredWorkoutIds.has(workout.id),
        );

        if (hasIncompleteWorkout) {
          throw new Error(
            "Ogni allenamento programmato deve contenere almeno un esercizio.",
          );
        }

        const now = new Date().toISOString();

        // isActive is not indexed: use a collection scan.
        await db.workoutPlans
          .filter((plan) => plan.isActive && plan.id !== id)
          .modify({
            isActive: false,
            updatedAt: now,
          });

        await db.workoutPlans.update(id, {
          isActive: true,
          updatedAt: now,
        });
      },
    );
  },

  async deactivate(id: string): Promise<void> {
    await db.transaction("rw", db.workoutPlans, async () => {
      const current = await db.workoutPlans.get(id);

      if (!current) {
        throw new Error("Workout plan not found");
      }

      if (!current.isActive) {
        return;
      }

      await db.workoutPlans.update(id, {
        isActive: false,
        updatedAt: new Date().toISOString(),
      });
    });
  },

  async remove(id: string): Promise<void> {
    await db.transaction(
      "rw",
      db.workoutPlans,
      db.workouts,
      db.exerciseConfigurations,
      db.workoutSessions,
      async () => {
        const current = await db.workoutPlans.get(id);

        if (!current) {
          return;
        }

        const workouts = await db.workouts.where("planId").equals(id).toArray();

        const workoutIds = workouts.map((workout) => workout.id);

        const sessions = workoutIds.length
          ? await db.workoutSessions
              .where("workoutId")
              .anyOf(workoutIds)
              .toArray()
          : [];

        if (sessions.some((session) => session.status === "in_progress")) {
          throw new Error(
            "Non puoi eliminare una scheda con una sessione in corso.",
          );
        }

        const now = new Date().toISOString();

        // Preserve historical sessions while removing references
        // to workouts that are about to be deleted.
        for (const session of sessions) {
          await db.workoutSessions.put({
            ...session,
            workoutId: undefined,
            updatedAt: now,
          });
        }

        if (workoutIds.length > 0) {
          const configurations = await db.exerciseConfigurations
            .where("workoutId")
            .anyOf(workoutIds)
            .toArray();

          await db.exerciseConfigurations.bulkDelete(
            configurations.map((config) => config.id),
          );

          await db.workouts.bulkDelete(workoutIds);
        }

        await db.workoutPlans.delete(id);
      },
    );
  },
};
