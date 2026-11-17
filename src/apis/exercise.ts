import { db } from "../db";
import type { Exercise, ExerciseImage } from "../db";

type ExerciseInput = Omit<
  Exercise,
  "id" | "source" | "imageId" | "createdAt" | "updatedAt"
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
  const id = crypto.randomUUID();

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

    // Convert before opening the IndexedDB transaction
    const imageBytes = image
      ? new Uint8Array(await image.arrayBuffer())
      : undefined;

    return db.transaction("rw", db.exercises, db.exerciseImages, async () => {
      const imageId = imageBytes
        ? await saveImage(imageBytes, image!.type)
        : undefined;

      const exercise: Exercise = {
        ...data,
        id: crypto.randomUUID(),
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

  async update(id: string, changes: ExerciseChanges): Promise<Exercise> {
    if (changes.image && changes.removeImage) {
      throw new Error("Cannot replace and remove an image simultaneously");
    }

    const { image, removeImage, ...data } = changes;

    // Convert before opening the IndexedDB transaction
    const imageBytes = image
      ? new Uint8Array(await image.arrayBuffer())
      : undefined;

    return db.transaction("rw", db.exercises, db.exerciseImages, async () => {
      const current = await db.exercises.get(id);

      if (!current) {
        throw new Error("Exercise not found");
      }

      if (current.source === "builtin") {
        throw new Error("Built-in exercises cannot be modified");
      }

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
