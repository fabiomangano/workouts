import { v4 as uuidv4 } from "uuid";
import { db, type AppDatabase, type ExerciseConfiguration, type ExerciseConfigurationRecord } from "../db";
import { readLegacyConfiguration, requireSingleRepsWeight } from "../db/legacy-records";
import { validateConfigurationProfile, type ExerciseConfigurationProfile } from "../domain/exercises";

type ConfigurationFields = { exerciseId: string; notes?: string };
export type ConfigurationDraft = ConfigurationFields & ExerciseConfigurationProfile;
type LegacyDraft = Pick<ExerciseConfiguration, "exerciseId" | "notes" | "restSeconds" | "sets">;
export type WorkoutConfigurationDraft = ConfigurationDraft | LegacyDraft;
export type ConfigurationChanges = { profile?: ExerciseConfigurationProfile; order?: number; notes?: string };
type LegacyChanges = Partial<Pick<ExerciseConfiguration, "order" | "restSeconds" | "notes" | "sets">>;

/** Part of the transaction that creates the destination workout. */
export async function copyWorkoutConfigurations(
  database: AppDatabase, sourceId: string, workoutId: string, timestamp: string,
): Promise<void> {
  const { exerciseConfigurations } = database;
  const source = await exerciseConfigurations.where("workoutId").equals(sourceId).toArray();
  const copies = source.map((record) => ({
    ...record, id: uuidv4(), workoutId, createdAt: timestamp, updatedAt: timestamp,
    sets: record.sets.map((set) => ({ ...set, id: uuidv4() })),
  }) as ExerciseConfigurationRecord);
  await exerciseConfigurations.bulkAdd(copies);
}

export function readConfigurationDraft(input: WorkoutConfigurationDraft, current?: ExerciseConfigurationRecord): ConfigurationDraft {
  const { exerciseId, notes, restSeconds } = input;
  if (typeof exerciseId !== "string" || !exerciseId.trim()) throw new Error("Seleziona un esercizio.");
  if (notes !== undefined && typeof notes !== "string") throw new Error("Note non valide.");
  if ("trackingMode" in input) {
    validateConfigurationProfile(input);
    const { trackingMode, scope, sets } = input;
    // The validator has checked that every target uses the selected mode.
    return {
      exerciseId, notes, trackingMode, restSeconds, scope: { ...scope },
      sets: sets.map(({ id, target }) => ({ id, target: { ...target } })),
    } as ConfigurationDraft;
  }
  const scope = current ? requireSingleRepsWeight(current).scope : { laterality: "none" } as const;
  const draft: ConfigurationDraft = {
    exerciseId, notes, restSeconds, trackingMode: "reps_weight", scope,
    sets: input.sets.map(({ id, reps, weightKg }) => ({
      id, target: { mode: "reps_weight", reps, weightKg },
    })),
  };
  validateConfigurationProfile(draft);
  return draft;
}

function validateOrder(order: number): void {
  if (!Number.isSafeInteger(order) || order < 0) throw new Error("Ordine degli esercizi non valido.");
}

function nextConfigurationTimestamp(now: number, current?: ExerciseConfigurationRecord): string {
  const previous = current && Date.parse(current.updatedAt);
  return new Date(previous !== undefined && Number.isFinite(previous) ? Math.max(now, previous + 1) : now).toISOString();
}

export function createExerciseConfigurationApi(database: AppDatabase) {
  const { workouts, exercises, exerciseConfigurations, workoutSessions } = database;

  function getRecord(id: string) {
    return exerciseConfigurations.get(id);
  }

  function getRecordsForWorkout(workoutId: string) {
    return exerciseConfigurations.where("[workoutId+order]").between([workoutId, -Infinity], [workoutId, Infinity]).toArray();
  }

  async function createRecord(input: ConfigurationDraft & { workoutId: string }): Promise<ExerciseConfigurationRecord> {
    const draft = readConfigurationDraft(input);
    return database.transaction("rw", workouts, exercises, exerciseConfigurations, async () => {
      if (!(await workouts.get(input.workoutId))) throw new Error("Allenamento non trovato.");
      const exercise = await exercises.get(input.exerciseId);
      if (!exercise || exercise.isArchived) throw new Error("Esercizio non trovato.");
      const existing = await getRecordsForWorkout(input.workoutId);
      if (existing.some(({ exerciseId }) => exerciseId === input.exerciseId)) {
        throw new Error("L’esercizio è già presente nell’allenamento.");
      }
      const now = new Date().toISOString();
      const order = existing.length ? Math.max(...existing.map((item) => item.order)) + 1 : 0;
      const record: ExerciseConfigurationRecord = { ...draft, workoutId: input.workoutId, id: uuidv4(), order, createdAt: now, updatedAt: now };
      await exerciseConfigurations.add(record);
      return record;
    });
  }

  function changeRecord(id: string, change: (current: ExerciseConfigurationRecord) => ExerciseConfigurationRecord) {
    return database.transaction("rw", exerciseConfigurations, async () => {
      const current = await getRecord(id);
      if (!current) throw new Error("Configurazione dell’esercizio non trovata.");
      const input = change(current);
      validateOrder(input.order);
      const updated = {
        ...readConfigurationDraft(input), id, workoutId: current.workoutId, order: input.order, createdAt: current.createdAt,
        updatedAt: nextConfigurationTimestamp(Date.now(), current),
      };
      await exerciseConfigurations.put(updated);
      return updated;
    });
  }

  async function checkExerciseRemoval(workoutId: string) {
    const active = await workoutSessions.where("workoutId").equals(workoutId).filter(({ status }) => status === "in_progress").first();
    if (active) throw new Error("Non puoi rimuovere esercizi durante una sessione in corso.");
  }

  return {
    getRecord,
    getRecordsForWorkout,
    createRecord,
    updateRecord(id: string, { profile, ...fields }: ConfigurationChanges) {
      return changeRecord(id, (current) => {
        const { id, workoutId, exerciseId, order, notes, createdAt, updatedAt } = current;
        return {
          ...(profile ?? current), id, workoutId, exerciseId, createdAt, updatedAt,
          order: fields.order ?? order,
          notes: "notes" in fields ? fields.notes : notes,
        };
      });
    },

    async getById(id: string): Promise<ExerciseConfiguration | undefined> {
      const record = await getRecord(id);
      return record && readLegacyConfiguration(record);
    },

    async getByWorkoutId(workoutId: string): Promise<ExerciseConfiguration[]> {
      return (await getRecordsForWorkout(workoutId)).map(readLegacyConfiguration);
    },

    async create(input: LegacyDraft & { workoutId: string }): Promise<ExerciseConfiguration> {
      return readLegacyConfiguration(await createRecord({ ...readConfigurationDraft(input), workoutId: input.workoutId }));
    },

    async update(id: string, changes: LegacyChanges): Promise<ExerciseConfiguration> {
      const updated = await changeRecord(id, (current) => ({
        ...current,
        ...readConfigurationDraft({
          exerciseId: current.exerciseId,
          notes: "notes" in changes ? changes.notes : current.notes,
          restSeconds: changes.restSeconds ?? current.restSeconds,
          sets: changes.sets ?? readLegacyConfiguration(current).sets,
        }, current),
        order: changes.order ?? current.order,
      }));
      return readLegacyConfiguration(updated);
    },

    async remove(id: string): Promise<void> {
      await database.transaction("rw", exerciseConfigurations, workoutSessions, async () => {
        const configuration = await getRecord(id);
        if (!configuration) return;
        await checkExerciseRemoval(configuration.workoutId);
        await exerciseConfigurations.delete(id);
      });
    },

    async saveWorkoutConfiguration(
      workoutId: string,
      configurations: readonly WorkoutConfigurationDraft[],
      baseline: readonly Pick<ExerciseConfigurationRecord, "id" | "updatedAt">[],
    ): Promise<void> {
      const ids = new Set(configurations.map((item) => item.exerciseId));
      if (ids.size !== configurations.length) throw new Error("Un esercizio è presente più volte.");

      await database.transaction("rw", workouts, exercises, exerciseConfigurations, workoutSessions, async () => {
        if (!(await workouts.get(workoutId))) throw new Error("Allenamento non trovato.");
        const existing = await getRecordsForWorkout(workoutId);
        const versions = new Map(baseline.map((item) => [item.id, item.updatedAt]));
        if (existing.length !== baseline.length || existing.some((item) => versions.get(item.id) !== item.updatedAt)) {
          throw new Error("La configurazione è cambiata. Riapri l’allenamento per modificarla.");
        }
        const removed = existing.filter((item) => !ids.has(item.exerciseId));
        if (removed.length) await checkExerciseRemoval(workoutId);
        const catalog = await exercises.bulkGet([...ids]);
        const previous = new Map(existing.map((item) => [item.exerciseId, item]));
        if (catalog.some((item) => !item || (item.isArchived && !previous.has(item.id)))) {
          throw new Error("Un esercizio non è più disponibile nel catalogo.");
        }
        const now = Date.now();
        const records = configurations.map((item, order): ExerciseConfigurationRecord => {
          const current = previous.get(item.exerciseId);
          return {
            ...readConfigurationDraft(item, current), id: current?.id ?? uuidv4(), workoutId, order,
            createdAt: current?.createdAt ?? new Date(now).toISOString(), updatedAt: nextConfigurationTimestamp(now, current),
          };
        });
        await exerciseConfigurations.bulkDelete(removed.map((item) => item.id));
        await exerciseConfigurations.bulkPut(records);
      });
    },

    async reorder(workoutId: string, configurationIds: string[]): Promise<void> {
      await database.transaction("rw", exerciseConfigurations, async () => {
        const configurations = await getRecordsForWorkout(workoutId);
        const orderById = new Map(configurationIds.map((id, index) => [id, index]));
        if (
          configurations.length !== configurationIds.length || orderById.size !== configurationIds.length
          || configurations.some(({ id }) => !orderById.has(id))
        ) {
          throw new Error("Ordine degli esercizi non valido.");
        }
        const now = Date.now();
        await exerciseConfigurations.bulkPut(configurations.map((configuration) => ({
          ...configuration, order: orderById.get(configuration.id)!, updatedAt: nextConfigurationTimestamp(now, configuration),
        })));
      });
    },
  };
}

export const exerciseConfigurationApi = createExerciseConfigurationApi(db);
