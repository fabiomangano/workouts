import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDatabase } from "../../db/__tests__/helpers/database";
import type { AppDatabase } from "../../db";
import { createCompleteWorkoutPlan } from "../workout-plan";
import { isWithinPlanPeriod } from "../workout-session";

const exercise = {
  exerciseId: "exercise", restSeconds: 90, notes: "Controlla il ritmo",
  sets: [{ id: "draft-set", reps: 10, weightKg: null }],
};

const input = {
  name: "Scheda 1", suggestedName: "Scheda 1", durationWeeks: 8,
  workouts: [
    { name: "Prima seduta", weekdays: [3, 1], exercises: [exercise] },
    { name: "Seconda seduta", weekdays: [], exercises: [exercise] },
  ],
};

describe("salvataggio atomico della scheda", () => {
  let db: AppDatabase;

  beforeEach(async () => {
    db = createTestDatabase();
    await db.exercises.add({
      id: "exercise", name: "Squat", type: "strength", source: "custom",
      defaultTrackingMode: "reps_weight", defaultLaterality: "none",
      muscleGroup: "legs", equipment: "barbell", createdAt: "", updatedAt: "",
    });
  });

  afterEach(async () => { await db.delete(); });

  it("salva ordine, serie e relazioni senza attivare la scheda", async () => {
    const plan = await createCompleteWorkoutPlan(input, db);
    const workouts = await db.workouts.orderBy("[planId+order]").toArray();
    const configurations = await db.exerciseConfigurations.toArray();

    expect(plan.isActive).toBe(false);
    expect(plan).not.toHaveProperty("startDate");
    expect(workouts.map((workout) => workout.weekdays)).toEqual([[1, 3], []]);
    expect(workouts.every((workout) => workout.planId === plan.id)).toBe(true);
    expect(configurations.map((item) => item.workoutId).sort()).toEqual(workouts.map((item) => item.id).sort());
    expect(configurations[0].sets[0]).toMatchObject({ target: { mode: "reps_weight", reps: 10, weightKg: null } });
    expect(configurations[0].sets[0].id).not.toBe("draft-set");
  });

  it("salva un obiettivo valido e rifiuta un valore sconosciuto", async () => {
    const plan = await createCompleteWorkoutPlan({ ...input, goal: "strength" }, db);
    expect(await db.workoutPlans.get(plan.id)).toMatchObject({ goal: "strength" });

    const invalid = JSON.parse('{"goal":"invalid"}');
    await expect(createCompleteWorkoutPlan({ ...input, ...invalid }, db)).rejects.toThrow("obiettivo");
    expect(await db.workoutPlans.count()).toBe(1);
  });

  it("rifiuta giorni condivisi dagli allenamenti prima di scrivere", async () => {
    const workouts = [input.workouts[0], { ...input.workouts[1], weekdays: [3] }];
    await expect(createCompleteWorkoutPlan({ ...input, workouts }, db)).rejects.toThrow("assegnato");
    expect(await db.workoutPlans.count()).toBe(0);
  });

  it("esegue il rollback su errore durante l'ultima scrittura e consente un nuovo tentativo", async () => {
    const fail = () => { throw new Error("Scrittura non riuscita"); };
    db.exerciseConfigurations.hook("creating", fail);
    await expect(createCompleteWorkoutPlan(input, db)).rejects.toThrow();
    expect(await db.workoutPlans.count()).toBe(0);
    expect(await db.workouts.count()).toBe(0);
    expect(await db.exerciseConfigurations.count()).toBe(0);

    db.exerciseConfigurations.hook("creating").unsubscribe(fail);
    await expect(createCompleteWorkoutPlan(input, db)).resolves.toMatchObject({ name: "Scheda 1" });
  });
});

describe("periodo della scheda", () => {
  const plan = { id: "plan", name: "Scheda", durationWeeks: 1, isActive: true, createdAt: "", updatedAt: "" };

  it("permette di programmare prima della prima sessione completata", () => {
    expect(isWithinPlanPeriod("2026-03-28", plan)).toBe(true);
  });

  it("conta giorni di calendario, con il limite finale escluso", () => {
    const started = { ...plan, startDate: "2026-03-28" };
    expect(isWithinPlanPeriod("2026-03-27", started)).toBe(false);
    expect(isWithinPlanPeriod("2026-04-03", started)).toBe(true);
    expect(isWithinPlanPeriod("2026-04-04", started)).toBe(false);
    expect(isWithinPlanPeriod("2026-04-04", { ...started, durationWeeks: null })).toBe(true);
  });
});
