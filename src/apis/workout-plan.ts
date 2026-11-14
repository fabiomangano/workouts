import { db, type WorkoutPlan } from "../db";

type PlanInput = Omit<
  WorkoutPlan,
  "id" | "isActive" | "createdAt" | "updatedAt"
>;
type PlanChanges = Partial<Pick<WorkoutPlan, "name" | "startDate" | "endDate">>;

export const workoutPlanApi = {
  getAll: (): Promise<WorkoutPlan[]> => db.workoutPlans.toArray(),
  getById: (id: string): Promise<WorkoutPlan | undefined> =>
    db.workoutPlans.get(id),
  getActive: (): Promise<WorkoutPlan | undefined> =>
    db.workoutPlans.filter((plan) => plan.isActive).first(),

  async create(input: PlanInput): Promise<WorkoutPlan> {
    const now = new Date().toISOString();
    const plan: WorkoutPlan = {
      ...input,
      id: crypto.randomUUID(),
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
      if (!current) throw new Error("Workout plan not found");
      const updated: WorkoutPlan = {
        ...current,
        ...changes,
        updatedAt: new Date().toISOString(),
      };
      await db.workoutPlans.put(updated);
      return updated;
    });
  },

  async activate(id: string): Promise<void> {
    await db.transaction("rw", db.workoutPlans, async () => {
      const target = await db.workoutPlans.get(id);
      if (!target) throw new Error("Workout plan not found");
      const now = new Date().toISOString();
      await db.workoutPlans
        .where("isActive")
        .equals(1)
        .modify({ isActive: false, updatedAt: now });
      await db.workoutPlans.update(id, { isActive: true, updatedAt: now });
    });
  },

  async deactivate(id: string): Promise<void> {
    await db.workoutPlans.update(id, {
      isActive: false,
      updatedAt: new Date().toISOString(),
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
        const workouts = await db.workouts.where("planId").equals(id).toArray();
        const workoutIds = workouts.map((workout) => workout.id);
        const sessions = workoutIds.length
          ? await db.workoutSessions
              .where("workoutId")
              .anyOf(workoutIds)
              .toArray()
          : [];
        if (sessions.some((session) => session.status === "in_progress")) {
          throw new Error("Cannot delete a plan with an active session");
        }
        for (const session of sessions) {
          await db.workoutSessions.put({
            ...session,
            workoutId: undefined,
            updatedAt: new Date().toISOString(),
          });
        }
        if (workoutIds.length) {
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
