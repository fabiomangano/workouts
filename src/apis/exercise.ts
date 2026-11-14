import { db } from "../db";
import type { Exercise, ExerciseImage } from "../db";

type ExerciseInput = Omit<
  Exercise,
  "id" | "imageId" | "createdAt" | "updatedAt"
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
async function saveImage(data: Blob): Promise<string> {
  const id = crypto.randomUUID();

  const image: ExerciseImage = {
    id,
    data,
    mimeType: data.type,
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

  getById: (id: string): Promise<Exercise | undefined> => db.exercises.get(id),

  getByMuscleGroup: (muscleGroup: string): Promise<Exercise[]> =>
    db.exercises.where("muscleGroup").equals(muscleGroup).toArray(),

  getByEquipment: (equipment: string): Promise<Exercise[]> =>
    db.exercises.where("equipment").equals(equipment).toArray(),

  async create(input: ExerciseInput): Promise<Exercise> {
    const name = input.name.trim();

    if (!name) {
      throw new Error("Exercise name is required");
    }

    const { image, ...data } = input;
    const now = new Date().toISOString();

    return db.transaction("rw", db.exercises, db.exerciseImages, async () => {
      const imageId = image ? await saveImage(image) : undefined;

      const exercise: Exercise = {
        ...data,
        name,
        id: crypto.randomUUID(),
        imageId,
        createdAt: now,
        updatedAt: now,
      };

      await db.exercises.add(exercise);

      return exercise;
    });
  },

  async update(id: string, changes: ExerciseChanges): Promise<Exercise> {
    if (changes.image && changes.removeImage) {
      throw new Error("Cannot replace and remove an image simultaneously");
    }

    const { image, removeImage, ...data } = changes;

    return db.transaction("rw", db.exercises, db.exerciseImages, async () => {
      const current = await db.exercises.get(id);

      if (!current) {
        throw new Error("Exercise not found");
      }

      const name = data.name === undefined ? current.name : data.name.trim();

      if (!name) {
        throw new Error("Exercise name is required");
      }

      let imageId = current.imageId;

      if (image) {
        imageId = await saveImage(image);
      } else if (removeImage) {
        imageId = undefined;
      }

      const updated: Exercise = {
        ...current,
        ...data,
        name,
        imageId,
        id,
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
