import { db } from "../db";
import { v4 as uuidv4 } from "uuid";
import type { Exercise, ExerciseImage } from "../db";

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
    (!type || exercise.type === type) &&
    (!muscleGroup || exercise.muscleGroup === muscleGroup) &&
    (!equipment || exercise.equipment === equipment) &&
    (!search || exercise.name.toLocaleLowerCase().includes(search) ||
      Boolean(exercise.aliases?.some((alias) => alias.toLocaleLowerCase().includes(search))));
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
  Exercise,
  "id" | "source" | "isArchived" | "imageId" | "createdAt" | "updatedAt"
> & {
  image?: Blob;
};

type ExerciseChanges = Partial<ExerciseInput> & {
  removeImage?: boolean;
};

/**
 * Persists an image in IndexedDB.
 * Must be called within a transaction that includes exerciseImages.
 */
async function saveImage(data: Uint8Array, mimeType: string): Promise<string> {
  const id = uuidv4();

  const image: ExerciseImage = {
    id,
    data,
    mimeType,
  };

  await db.exerciseImages.add(image);

  return id;
}

/**
 * Deletes an image only if no exercise references it.
 * Must be called within a transaction that includes
 * both exercises and exerciseImages.
 */
async function deleteImageIfUnused(id: string): Promise<void> {
  const references = await db.exercises.where("imageId").equals(id).count();

  if (references === 0) {
    await db.exerciseImages.delete(id);
  }
}

export const exerciseApi = {
  getAll: (): Promise<Exercise[]> => db.exercises.toArray(),

  getByIds: (ids: string[]): Promise<(Exercise | undefined)[]> => db.exercises.bulkGet(ids),

  getById: (id: string): Promise<Exercise | undefined> => db.exercises.get(id),

  getByMuscleGroup: (muscleGroup: string): Promise<Exercise[]> =>
    db.exercises.where("muscleGroup").equals(muscleGroup).toArray(),

  getByEquipment: (equipment: string): Promise<Exercise[]> =>
    db.exercises.where("equipment").equals(equipment).toArray(),

  /**
   * Returns a filtered and paginated list of exercises.
   *
   * Filtering is applied before pagination.
   * Results are sorted by name and ID to ensure stable ordering.
   *
   * One additional record is fetched to determine hasMore.
   */
  async getPage({
    filters = {},
    offset = 0,
    limit = 20,
  }: ExercisePageParams = {}): Promise<ExercisePage> {
    if (
      !Number.isInteger(offset) ||
      offset < 0 ||
      !Number.isInteger(limit) ||
      limit < 1
    ) {
      throw new Error("Invalid pagination parameters");
    }

    const { type, muscleGroup, equipment } = filters;

    // Use the most suitable available index as a starting point.
    let collection;

    if (type) {
      collection = db.exercises.where("type").equals(type);
    } else if (muscleGroup) {
      collection = db.exercises.where("muscleGroup").equals(muscleGroup);
    } else if (equipment) {
      collection = db.exercises.where("equipment").equals(equipment);
    } else {
      collection = db.exercises.toCollection();
    }

    // Apply all remaining filters before pagination.
    const filtered = collection.filter((exercise) => !exercise.isArchived).filter(matchesExerciseFilters(filters));

    // Sorting is performed before pagination to ensure
    // consistent results across subsequent pages.
    const exercises = await filtered.sortBy("name");

    exercises.sort((a, b) => {
      const nameComparison = a.name.localeCompare(b.name);

      if (nameComparison !== 0) {
        return nameComparison;
      }

      return a.id.localeCompare(b.id);
    });

    const items = exercises.slice(offset, offset + limit);
    const hasMore = exercises.length > offset + limit;

    return {
      items,
      hasMore,
    };
  },

  async create(input: ExerciseInput): Promise<Exercise> {
    const name = input.name.trim();

    if (!name) {
      throw new Error("Exercise name is required");
    }

    const { image, ...data } = input;
    const now = new Date().toISOString();

    // Convert before opening the IndexedDB transaction.
    const imageBytes = image
      ? new Uint8Array(await image.arrayBuffer())
      : undefined;

    return db.transaction("rw", db.exercises, db.exerciseImages, async () => {
      const imageId = imageBytes
        ? await saveImage(imageBytes, image!.type)
        : undefined;

      const exercise: Exercise = {
        ...data,
        id: uuidv4(),
        name,
        source: "custom",
        imageId,
        createdAt: now,
        updatedAt: now,
      };

      await db.exercises.add(exercise);

      return exercise;
    });
  },

  async duplicateBuiltin(id: string): Promise<Exercise> {
    return db.transaction("rw", db.exercises, async () => {
      const original = await db.exercises.get(id);
      if (original?.source !== "builtin") throw new Error("Esercizio predefinito non trovato.");
      const now = new Date().toISOString();
      const copy: Exercise = {
        ...original,
        id: uuidv4(),
        name: `${original.name} (copia)`,
        source: "custom",
        isArchived: undefined,
        createdAt: now,
        updatedAt: now,
      };
      await db.exercises.add(copy);
      return copy;
    });
  },

  async update(id: string, changes: ExerciseChanges): Promise<Exercise> {
    if (changes.image && changes.removeImage) {
      throw new Error("Cannot replace and remove an image simultaneously");
    }

    const { image, removeImage, ...data } = changes;

    // Convert before opening the IndexedDB transaction.
    const imageBytes = image
      ? new Uint8Array(await image.arrayBuffer())
      : undefined;

    return db.transaction("rw", db.exercises, db.exerciseImages, async () => {
      const current = await db.exercises.get(id);

      if (!current) {
        throw new Error("Exercise not found");
      }

      if (current.source === "builtin") throw new Error("Gli esercizi predefiniti sono di sola lettura.");

      const name = data.name === undefined ? current.name : data.name.trim();

      if (!name) {
        throw new Error("Exercise name is required");
      }

      let imageId = current.imageId;

      if (imageBytes) {
        imageId = await saveImage(imageBytes, image!.type);
      } else if (removeImage) {
        imageId = undefined;
      }

      const updated: Exercise = {
        ...current,
        ...data,
        id,
        name,
        imageId,
        createdAt: current.createdAt,
        updatedAt: new Date().toISOString(),
      };

      await db.exercises.put(updated);

      if (current.imageId && current.imageId !== imageId) {
        await deleteImageIfUnused(current.imageId);
      }

      return updated;
    });
  },

  async remove(id: string): Promise<void> {
    await db.transaction(
      "rw",
      db.exercises,
      db.exerciseConfigurations,
      db.exerciseImages,
      async () => {
        const current = await db.exercises.get(id);

        if (!current) {
          return;
        }

        if (current.source === "builtin") throw new Error("Gli esercizi predefiniti sono di sola lettura.");

        const references = await db.exerciseConfigurations
          .where("exerciseId")
          .equals(id)
          .count();

        if (references > 0) {
          throw new Error("Cannot delete an exercise used in a workout");
        }

        await db.exercises.delete(id);

        if (current.imageId) {
          await deleteImageIfUnused(current.imageId);
        }
      },
    );
  },
};
