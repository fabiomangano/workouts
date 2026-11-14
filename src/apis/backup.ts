import JSZip from "jszip";
import { db } from "../db";
import type { ExerciseImage } from "../db";
import {
  backupDataSchema,
  backupManifestSchema,
  type BackupData,
} from "../schemas/backup";
import {
  assertSafeImageId,
  backupLimits,
  createBackupReader,
  validateImageContent,
  validateZipEntries,
} from "../utils/backup";

const BACKUP_TYPE = "gym-tracker-backup";
const BACKUP_VERSION = 2;

/**
 * Exports the entire local database as a ZIP archive,
 * including exercise images stored as binary files.
 */
async function exportAll(): Promise<Blob> {
  const zip = new JSZip();

  const data = await db.transaction(
    "r",
    [
      db.workoutPlans,
      db.workouts,
      db.exercises,
      db.exerciseConfigurations,
      db.workoutSessions,
      db.appSettings,
      db.exerciseImages,
    ],
    async () => {
      const [
        workoutPlans,
        workouts,
        exercises,
        exerciseConfigurations,
        workoutSessions,
        appSettings,
        exerciseImages,
      ] = await Promise.all([
        db.workoutPlans.toArray(),
        db.workouts.toArray(),
        db.exercises.toArray(),
        db.exerciseConfigurations.toArray(),
        db.workoutSessions.toArray(),
        db.appSettings.toArray(),
        db.exerciseImages.toArray(),
      ]);

      return {
        workoutPlans,
        workouts,
        exercises,
        exerciseConfigurations,
        workoutSessions,
        appSettings,
        exerciseImages,
      };
    },
  );

  const { exerciseImages, ...records } = data;

  zip.file(
    "manifest.json",
    JSON.stringify({
      type: BACKUP_TYPE,
      formatVersion: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
    }),
  );

  zip.file(
    "data.json",
    JSON.stringify({
      ...records,
      exerciseImages: exerciseImages.map(({ id, mimeType }) => ({
        id,
        mimeType,
      })),
    }),
  );

  for (const image of exerciseImages) {
    assertSafeImageId(image.id);
    zip.file(`images/${image.id}`, image.data);
  }

  return zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
    compressionOptions: {
      level: 6,
    },
  });
}

/**
 * Reads and validates a backup archive without
 * modifying the database.
 */
async function readBackup(file: File) {
  if (file.size > backupLimits.archive) {
    throw new Error("Backup file exceeds the 50 MB limit");
  }

  const zip = await JSZip.loadAsync(file);
  const reader = createBackupReader(zip);

  const manifestBytes = await reader.read("manifest.json", backupLimits.json);

  const dataBytes = await reader.read("data.json", backupLimits.json);

  const manifestJson: unknown = JSON.parse(
    new TextDecoder("utf-8", { fatal: true }).decode(manifestBytes),
  );

  const dataJson: unknown = JSON.parse(
    new TextDecoder("utf-8", { fatal: true }).decode(dataBytes),
  );

  backupManifestSchema.parse(manifestJson);
  const data = backupDataSchema.parse(dataJson);

  validateZipEntries(zip, data);

  return {
    data,
    reader,
  };
}

/**
 * Checks for duplicate identifiers.
 */
function assertUniqueIds(ids: string[], collection: string): void {
  if (new Set(ids).size !== ids.length) {
    throw new Error(`Duplicate IDs in ${collection}`);
  }
}

/**
 * Validates references between database entities.
 */
function validateBackupIntegrity(data: BackupData): void {
  const collections = {
    workoutPlans: data.workoutPlans,
    workouts: data.workouts,
    exercises: data.exercises,
    exerciseConfigurations: data.exerciseConfigurations,
    workoutSessions: data.workoutSessions,
    appSettings: data.appSettings,
    exerciseImages: data.exerciseImages,
  };

  for (const [name, records] of Object.entries(collections)) {
    assertUniqueIds(
      records.map((record) => record.id),
      name,
    );
  }

  const planIds = new Set(data.workoutPlans.map((plan) => plan.id));

  const workoutIds = new Set(data.workouts.map((workout) => workout.id));

  const exerciseIds = new Set(data.exercises.map((exercise) => exercise.id));

  const imageIds = new Set(data.exerciseImages.map((image) => image.id));

  for (const workout of data.workouts) {
    if (!planIds.has(workout.planId)) {
      throw new Error(`Workout ${workout.id} references a missing plan`);
    }
  }

  for (const configuration of data.exerciseConfigurations) {
    if (!workoutIds.has(configuration.workoutId)) {
      throw new Error(
        `Configuration ${configuration.id} references a missing workout`,
      );
    }

    if (!exerciseIds.has(configuration.exerciseId)) {
      throw new Error(
        `Configuration ${configuration.id} references a missing exercise`,
      );
    }

    assertUniqueIds(
      configuration.sets.map((set) => set.id),
      `sets of configuration ${configuration.id}`,
    );
  }

  for (const exercise of data.exercises) {
    if (exercise.imageId && !imageIds.has(exercise.imageId)) {
      throw new Error(`Exercise ${exercise.id} references a missing image`);
    }
  }

  // Historical sessions may reference deleted workouts.
}

/**
 * Reads and validates the image files contained in the ZIP.
 */
async function readBackupImages(
  reader: ReturnType<typeof createBackupReader>,
  data: BackupData,
): Promise<ExerciseImage[]> {
  const images: ExerciseImage[] = [];

  for (const metadata of data.exerciseImages) {
    const bytes = await reader.read(
      `images/${metadata.id}`,
      backupLimits.image,
    );

    if (
      bytes.byteLength === 0 ||
      !validateImageContent(bytes, metadata.mimeType)
    ) {
      throw new Error(`Invalid image content: ${metadata.id}`);
    }

    images.push({
      id: metadata.id,
      mimeType: metadata.mimeType,
      data: new Blob([new Uint8Array(bytes)], {
        type: metadata.mimeType,
      }),
    });
  }

  return images;
}

/**
 * Restores the entire database from a ZIP backup.
 * Validation finishes before the write transaction begins.
 */
async function restoreAll(file: File): Promise<void> {
  const { data, reader } = await readBackup(file);

  validateBackupIntegrity(data);

  const exerciseImages = await readBackupImages(reader, data);

  await db.transaction(
    "rw",
    [
      db.workoutPlans,
      db.workouts,
      db.exercises,
      db.exerciseConfigurations,
      db.workoutSessions,
      db.appSettings,
      db.exerciseImages,
    ],
    async () => {
      await Promise.all([
        db.workoutPlans.clear(),
        db.workouts.clear(),
        db.exercises.clear(),
        db.exerciseConfigurations.clear(),
        db.workoutSessions.clear(),
        db.appSettings.clear(),
        db.exerciseImages.clear(),
      ]);

      await db.workoutPlans.bulkAdd(data.workoutPlans);
      await db.workouts.bulkAdd(data.workouts);
      await db.exercises.bulkAdd(data.exercises);
      await db.exerciseConfigurations.bulkAdd(data.exerciseConfigurations);
      await db.workoutSessions.bulkAdd(data.workoutSessions);
      await db.appSettings.bulkAdd(data.appSettings);
      await db.exerciseImages.bulkAdd(exerciseImages);
    },
  );
}

export const backupApi = {
  exportAll,
  restoreAll,
};
