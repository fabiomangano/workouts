import { db, type AppDatabase, type ExerciseConfigurationRecord, type WorkoutPlan } from "../db";
import { normalizeWeekdays, validateWorkoutName } from "./workout";
import { copyWorkoutConfigurations, readConfigurationDraft, type WorkoutConfigurationDraft } from "./exercise-configuration";
import { v4 as uuidv4 } from "uuid";

import { workoutPlanGoals } from "../constants/workout-plan";

type PlanInput = Pick<WorkoutPlan, "name" | "durationWeeks" | "goal">;
type PlanChanges = Partial<PlanInput>;

function validatePlan(plan: PlanInput): void {
  if (plan.goal != null && !workoutPlanGoals.includes(plan.goal)) {
    throw new Error("Seleziona un obiettivo valido.");
  }
  if (!plan.name.trim()) {
    throw new Error("Inserisci il nome della scheda.");
  }

  if (
    plan.durationWeeks !== null &&
    (!Number.isSafeInteger(plan.durationWeeks) || plan.durationWeeks <= 0)
  ) {
    throw new Error("Inserisci una durata valida in settimane.");
  }
}

export interface CompletePlanInput extends PlanInput {
  suggestedName?: string;
  workouts: { name: string; weekdays: number[]; exercises: WorkoutConfigurationDraft[] }[];
}

export function suggestPlanName(plans: readonly Pick<WorkoutPlan, "name">[]): string {
  const names = new Set(plans.map(({ name }) => name.trim().toLowerCase()));
  let number = plans.length + 1;
  while (names.has(`scheda ${number}`)) number++;
  return `Scheda ${number}`;
}

export async function createCompleteWorkoutPlan(
  input: CompletePlanInput,
  database: AppDatabase = db,
): Promise<WorkoutPlan> {
  validatePlan(input);
  if (!input.workouts.length) throw new Error("Aggiungi almeno un allenamento.");
  const assignedDays = new Set<number>();
  const exerciseIds = new Set<string>();

  const workouts = input.workouts.map((workout) => {
    const name = validateWorkoutName(workout.name);
    const weekdays = normalizeWeekdays(workout.weekdays);
    for (const day of weekdays) {
      if (assignedDays.has(day)) throw new Error("Un giorno è assegnato a più allenamenti.");
      assignedDays.add(day);
    }
    if (!workout.exercises.length) throw new Error("Seleziona almeno un esercizio per allenamento.");
    const selectedIds = new Set<string>();
    const exercises = workout.exercises.map((exercise) => {
      if (selectedIds.has(exercise.exerciseId)) throw new Error("Un esercizio è presente più volte.");
      selectedIds.add(exercise.exerciseId);
      exerciseIds.add(exercise.exerciseId);
      const draft = readConfigurationDraft(exercise);
      if ("trackingMode" in exercise) return draft;
      // Old wizard IDs are only local to the form draft.
      return { ...draft, sets: draft.sets.map((set) => ({ ...set, id: uuidv4() })) } as typeof draft;
    });
    return { ...workout, name, weekdays, exercises };
  });

  return database.transaction(
    "rw",
    database.workoutPlans,
    database.workouts,
    database.exerciseConfigurations,
    database.exercises,
    async () => {
      const now = new Date().toISOString();
      let name = input.name.trim();
      if (name === input.suggestedName) {
        const existing = await database.workoutPlans.toArray();
        if (existing.some((plan) => plan.name.trim().toLowerCase() === name.toLowerCase())) {
          name = suggestPlanName(existing);
        }
      }
      const plan: WorkoutPlan = {
        id: uuidv4(), name, ...(input.goal == null ? {} : { goal: input.goal }), durationWeeks: input.durationWeeks,
        isActive: false, createdAt: now, updatedAt: now,
      };
      const configurations: ExerciseConfigurationRecord[] = [];
      const records = workouts.map(({ name, weekdays, exercises }, order) => {
        const workoutId = uuidv4();
        exercises.forEach((exercise, order) => {
          configurations.push({
            ...exercise, id: uuidv4(), workoutId, order,
            createdAt: now, updatedAt: now,
          });
        });
        return {
          id: workoutId, planId: plan.id, name, weekdays, order,
          createdAt: now, updatedAt: now,
        };
      });

      const catalog = await database.exercises.bulkGet([...exerciseIds]);
      if (catalog.some((exercise) => !exercise || exercise.isArchived)) {
        throw new Error("Un esercizio selezionato non è più disponibile nel catalogo.");
      }
      await database.workoutPlans.add(plan);
      await database.workouts.bulkAdd(records);
      await database.exerciseConfigurations.bulkAdd(configurations);
      return plan;
    },
  );
}

export function duplicateWorkoutPlan(id: string, database: AppDatabase = db): Promise<WorkoutPlan> {
  const { workoutPlans, workouts, exerciseConfigurations } = database;
  return database.transaction("rw", workoutPlans, workouts, exerciseConfigurations, async () => {
    const source = await workoutPlans.get(id);
    if (!source) throw new Error("Scheda non trovata.");
    const now = new Date().toISOString();
    const copy: WorkoutPlan = {
      id: uuidv4(), name: `${source.name} (copia)`, goal: source.goal, durationWeeks: source.durationWeeks,
      isActive: false, createdAt: now, updatedAt: now,
    };
    await workoutPlans.add(copy);
    for (const workout of await workouts.where("planId").equals(id).toArray()) {
      const workoutId = uuidv4();
      await workouts.add({ ...workout, id: workoutId, planId: copy.id, createdAt: now, updatedAt: now });
      await copyWorkoutConfigurations(database, workout.id, workoutId, now);
    }
    return copy;
  });
}

export const workoutPlanApi = {
  duplicate: duplicateWorkoutPlan,
  async hasPlans(): Promise<boolean> {
    return (await db.workoutPlans.count()) > 0;
  },
  createWithWorkouts: createCompleteWorkoutPlan,
  getAll: (): Promise<WorkoutPlan[]> =>
    db.workoutPlans.orderBy("createdAt").reverse().toArray(),

  getById: (id: string): Promise<WorkoutPlan | undefined> =>
    db.workoutPlans.get(id),

  getActive: (): Promise<WorkoutPlan | undefined> =>
    db.workoutPlans.filter((plan) => plan.isActive).first(),

  async update(id: string, changes: PlanChanges): Promise<WorkoutPlan> {
    return db.transaction("rw", db.workoutPlans, async () => {
      const current = await db.workoutPlans.get(id);
      if (!current) throw new Error("Workout plan not found");
      const updated: WorkoutPlan = {
        ...current,
        name: changes.name === undefined ? current.name : changes.name.trim(),
        ...(changes.goal === undefined ? {} : { goal: changes.goal }),
        durationWeeks:
          changes.durationWeeks === undefined
            ? current.durationWeeks
            : changes.durationWeeks,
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
        if (!target) throw new Error("Workout plan not found");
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
        if (
          scheduledWorkouts.some(
            (workout) => !configuredWorkoutIds.has(workout.id),
          )
        ) {
          throw new Error(
            "Ogni allenamento programmato deve contenere almeno un esercizio.",
          );
        }
        const now = new Date().toISOString();
        await db.workoutPlans
          .filter((plan) => plan.isActive && plan.id !== id)
          .modify({ isActive: false, updatedAt: now });
        await db.workoutPlans.update(id, { isActive: true, updatedAt: now });
      },
    );
  },

  async deactivate(id: string): Promise<void> {
    await db.transaction("rw", db.workoutPlans, async () => {
      const current = await db.workoutPlans.get(id);
      if (!current) throw new Error("Workout plan not found");
      if (!current.isActive) return;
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
        if (!current) return;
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
            "Non puoi eliminare una scheda mentre è in corso una sua sessione.",
          );
        }
        const now = new Date().toISOString();
        // Preserve historical sessions while removing deleted workout references.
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
