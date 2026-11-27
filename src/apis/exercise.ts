import { v4 as uuidv4 } from "uuid";
import { db, type AppDatabase, type Exercise, type ExerciseOverrides, type ExerciseRecord } from "../db";
import {
  applyExerciseOverrides, exerciseImageReferences, resolveExercise, sameExerciseField, type ExerciseFieldChanges,
} from "../db/exercise-resolution";

export interface ExerciseFilters {
  search?: string;
  type?: Exercise["type"];
  muscleGroup?: string;
  equipment?: string;
}

export function matchesExerciseFilters(filters: ExerciseFilters) {
  const { type, muscleGroup, equipment } = filters;
  const search = filters.search?.trim().toLocaleLowerCase();
  return (exercise: Exercise): boolean =>
    (!type || exercise.type === type) && (!muscleGroup || exercise.muscleGroup === muscleGroup)
    && (!equipment || exercise.equipment === equipment)
    && (!search || exercise.name.toLocaleLowerCase().includes(search)
      || Boolean(exercise.aliases?.some((alias) => alias.toLocaleLowerCase().includes(search))));
}

export interface ExercisePageParams {
  filters?: ExerciseFilters;
  offset?: number;
  limit?: number;
}

export interface ExercisePage {
  items: Exercise[];
  hasMore: boolean;
}

type ExerciseInput = Omit<
  Pick<ExerciseRecord, keyof ExerciseOverrides>, "imageId"
> & { image?: Blob };
export type ExerciseChanges = Partial<ExerciseInput> & {
  removeImage?: boolean;
  restoreOriginal?: boolean;
};

function compareExercises(a: Exercise, b: Exercise) {
  return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
}

function sameOverrides(previous: ExerciseOverrides, next: ExerciseOverrides) {
  const keys = Object.keys(previous) as (keyof ExerciseOverrides)[];
  return keys.length === Object.keys(next).length
    && keys.every((key) => Object.hasOwn(next, key) && sameExerciseField(previous[key], next[key]));
}

export function createExerciseApi(database: AppDatabase) {
  const { exercises, exerciseImages, exerciseConfigurations } = database;
  const getAll = async () => (await exercises.toArray()).map((record) => resolveExercise(record));

  async function saveImage(data: Uint8Array, mimeType: string): Promise<string> {
    const id = uuidv4();
    await exerciseImages.add({ id, data, mimeType });
    return id;
  }

  async function deleteImageIfUnused(id: string): Promise<void> {
    const reference = await exercises.filter((record) => exerciseImageReferences(record).includes(id)).first();
    if (!reference) await exerciseImages.delete(id);
  }

  async function suggestExerciseName(): Promise<string> {
    const names = new Set((await getAll()).map(({ name }) => name.trim().toLowerCase()));
    let number = 1;
    while (names.has(`esercizio ${number}`)) number++;
    return `Esercizio ${number}`;
  }

  async function getById(id: string): Promise<Exercise | undefined> {
    const record = await exercises.get(id);
    return record && resolveExercise(record);
  }

  return {
    suggestName: suggestExerciseName,
    getAll: async () => (await getAll()).sort(compareExercises),
    getById,
    getByIds: async (ids: string[]) => (await exercises.bulkGet(ids)).map((record) => record && resolveExercise(record)),
    getByMuscleGroup: async (muscleGroup: string) => (await getAll()).filter((exercise) => exercise.muscleGroup === muscleGroup),
    getByEquipment: async (equipment: string) => (await getAll()).filter((exercise) => exercise.equipment === equipment),

    async getForEdit(id: string) {
      const record = await exercises.get(id);
      if (!record) return;
      return {
        exercise: resolveExercise(record),
        original: record.source === "builtin" ? resolveExercise(record, { original: true }) : undefined,
        hasOverrides: Boolean(record.overrides && Object.keys(record.overrides).length),
      };
    },

    async getPage({ filters = {}, offset = 0, limit = 20 }: ExercisePageParams = {}): Promise<ExercisePage> {
      if (!Number.isInteger(offset) || offset < 0 || !Number.isInteger(limit) || limit < 1) {
        throw new Error("Invalid pagination parameters");
      }
      const matches = matchesExerciseFilters(filters);
      const results = (await getAll()).filter((exercise) => !exercise.isArchived && matches(exercise)).sort(compareExercises);
      return { items: results.slice(offset, offset + limit), hasMore: results.length > offset + limit };
    },

    async create(input: ExerciseInput, { useSuggestedName = false } = {}): Promise<Exercise> {
      const name = input.name.trim();
      if (!name) throw new Error("Exercise name is required");
      const { image, ...data } = input;
      const now = new Date().toISOString();
      const imageBytes = image ? new Uint8Array(await image.arrayBuffer()) : undefined;

      return database.transaction("rw", exercises, exerciseImages, async () => {
        const record: ExerciseRecord = {
          ...data,
          id: uuidv4(),
          name: useSuggestedName ? await suggestExerciseName() : name,
          source: "custom",
          imageId: image && imageBytes ? await saveImage(imageBytes, image.type) : undefined,
          createdAt: now,
          updatedAt: now,
        };
        await exercises.add(record);
        return resolveExercise(record);
      });
    },

    async readBuiltinForCopy(id: string): Promise<{ exercise: Exercise; image?: Blob }> {
      return database.transaction("r", exercises, exerciseImages, async () => {
        const record = await exercises.get(id);
        if (record?.source !== "builtin") throw new Error("Esercizio predefinito non trovato.");
        const exercise = resolveExercise(record);
        if (!exercise.imageId) return { exercise };
        const image = await exerciseImages.get(exercise.imageId);
        if (!image) throw new Error("L’immagine dell’esercizio originale non è disponibile.");
        return { exercise, image: new Blob([new Uint8Array(image.data)], { type: image.mimeType }) };
      });
    },

    async update(id: string, changes: ExerciseChanges): Promise<Exercise> {
      if (changes.image && changes.removeImage) throw new Error("Cannot replace and remove an image simultaneously");
      const { image, removeImage, restoreOriginal = false, ...data } = changes;
      const imageBytes = image ? new Uint8Array(await image.arrayBuffer()) : undefined;

      return database.transaction("rw", exercises, exerciseImages, async () => {
        const current = await exercises.get(id);
        if (!current) throw new Error("Exercise not found");
        if (restoreOriginal && current.source !== "builtin") throw new Error("Esercizio predefinito non trovato.");

        const patch: ExerciseFieldChanges = { ...data };
        if (data.name !== undefined) {
          patch.name = data.name.trim();
          if (!patch.name) throw new Error("Exercise name is required");
        } else {
          delete patch.name;
        }
        if (image && imageBytes) patch.imageId = await saveImage(imageBytes, image.type);
        else if (removeImage) patch.imageId = undefined;

        let updated: ExerciseRecord;
        if (current.source === "builtin") {
          const { overrides: previousOverrides = {}, ...original } = current;
          const overrides = applyExerciseOverrides(current, patch, restoreOriginal);
          if (sameOverrides(previousOverrides, overrides) && !(current.overrides && !Object.keys(overrides).length)) {
            return resolveExercise(current);
          }
          updated = {
            ...original,
            ...(Object.keys(overrides).length ? { overrides } : {}),
            updatedAt: new Date().toISOString(),
          };
        } else {
          updated = { ...current, ...patch, updatedAt: new Date().toISOString() };
        }

        await exercises.put(updated);
        const keptImages = exerciseImageReferences(updated);
        for (const imageId of exerciseImageReferences(current)) {
          if (!keptImages.includes(imageId)) await deleteImageIfUnused(imageId);
        }
        return resolveExercise(updated);
      });
    },

    async remove(id: string): Promise<void> {
      await database.transaction("rw", exercises, exerciseConfigurations, exerciseImages, async () => {
        const current = await exercises.get(id);
        if (!current) return;
        if (current.source === "builtin") throw new Error("Gli esercizi predefiniti non possono essere eliminati.");
        if (await exerciseConfigurations.where("exerciseId").equals(id).count()) {
          throw new Error("L’esercizio è utilizzato in una scheda e non può essere eliminato.");
        }
        await exercises.delete(id);
        for (const imageId of exerciseImageReferences(current)) await deleteImageIfUnused(imageId);
      });
    },
  };
}

export const exerciseApi = createExerciseApi(db);
