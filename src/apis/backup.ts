import JSZip from "jszip";
import { BUILTIN_CATALOG_VERSION } from "../data/exercises";
import { migrateCatalog } from "../db/catalog-migrations";
import { db, type AppDatabase, type ExerciseImage } from "../db";
import { exerciseImageReferences } from "../db/exercise-resolution";
import { validateSessionTimerReference } from "../schemas/session";
import { normalizeLegacyConfiguration, normalizeLegacyExercise, normalizeLegacySessionExercise } from "../db/legacy-records";
import {
  backupDataSchema,
  backupDataV5Schema,
  backupDataV6Schema,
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
const BACKUP_VERSION = 7;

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

  const manifest = backupManifestSchema.parse(manifestJson);
  const version = manifest.formatVersion;
  if (version < 5 || version > BACKUP_VERSION) {
    throw new Error(version < 5
      ? "Questo backup precede la prima versione ufficiale del catalogo e non è compatibile."
      : "Questo backup richiede una versione più recente di Workouts.");
  }
  let payload = dataJson;
  if (version < BACKUP_VERSION) {
    const legacy = (version === 5 ? backupDataV5Schema : backupDataV6Schema).parse(dataJson);
    payload = {
      ...legacy,
      exercises: legacy.exercises.map(normalizeLegacyExercise),
      exerciseConfigurations: legacy.exerciseConfigurations.map(normalizeLegacyConfiguration),
      sessionExercises: legacy.sessionExercises.map(normalizeLegacySessionExercise),
    };
  }
  const data = backupDataSchema.parse(payload);
  validateZipEntries(zip, data);

  return { data, reader };
}

function assertUniqueIds(ids: string[], collection: string): void {
  if (new Set(ids).size !== ids.length) {
    throw new Error(`Duplicate IDs in ${collection}`);
  }
}

function validateBackupIntegrity(data: BackupData): void {
  const collections = {
    workoutPlans: data.workoutPlans,
    workouts: data.workouts,
    exercises: data.exercises,
    exerciseConfigurations: data.exerciseConfigurations,
    workoutSessions: data.workoutSessions,
    sessionExercises: data.sessionExercises,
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
  const sessionIds = new Set(data.workoutSessions.map((session) => session.id));
  const sessionExerciseIds = new Map<string, Set<string>>();
  const sessionExercisesById = new Map(data.sessionExercises.map((exercise) => [exercise.id, exercise]));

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
    if (exercise.source !== "builtin" && exercise.overrides) {
      throw new Error(`Custom exercise ${exercise.id} contains catalog overrides`);
    }
    for (const imageId of exerciseImageReferences(exercise)) {
      assertSafeImageId(imageId);
      if (!imageIds.has(imageId)) throw new Error(`Exercise ${exercise.id} references a missing image`);
    }
  }

  for (const sessionExercise of data.sessionExercises) {
    if (!sessionIds.has(sessionExercise.sessionId)) {
      throw new Error(
        `Session exercise ${sessionExercise.id} references a missing session`,
      );
    }
    assertUniqueIds(
      sessionExercise.sets.map((set) => set.id),
      `sets of session exercise ${sessionExercise.id}`,
    );
    const ids =
      sessionExerciseIds.get(sessionExercise.sessionId) ?? new Set<string>();
    ids.add(sessionExercise.id);
    sessionExerciseIds.set(sessionExercise.sessionId, ids);
  }

  for (const session of data.workoutSessions) {
    if (
      session.lastSessionExerciseId &&
      !sessionExerciseIds.get(session.id)?.has(session.lastSessionExerciseId)
    ) {
      throw new Error(
        `Session ${session.id} references a missing last session exercise`,
      );
    }
    const timer = session.timer;
    if (timer) validateSessionTimerReference(session, sessionExercisesById.get(timer.sessionExerciseId), timer);
  }

  // Historical sessions and session exercises may reference deleted workouts/exercises.
}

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
      data: new Uint8Array(bytes),
    });
  }

  return images;
}

export function createBackupApi(database: AppDatabase) {
  async function exportAll(): Promise<Blob> {
    const zip = new JSZip();

    const data = await database.transaction(
      "r",
      [
        database.workoutPlans,
        database.workouts,
        database.exercises,
        database.exerciseConfigurations,
        database.workoutSessions,
        database.sessionExercises,
        database.appSettings,
        database.exerciseImages,
      ],
      async () => {
        const [
          workoutPlans,
          workouts,
          exercises,
          exerciseConfigurations,
          workoutSessions,
          sessionExercises,
          appSettings,
          exerciseImages,
        ] = await Promise.all([
          database.workoutPlans.toArray(),
          database.workouts.toArray(),
          database.exercises.toArray(),
          database.exerciseConfigurations.toArray(),
          database.workoutSessions.toArray(),
          database.sessionExercises.toArray(),
          database.appSettings.toArray(),
          database.exerciseImages.toArray(),
        ]);

        return {
          workoutPlans,
          workouts,
          exercises,
          exerciseConfigurations,
          workoutSessions,
          sessionExercises,
          appSettings,
          exerciseImages,
        };
      },
    );

    const { exerciseImages, ...records } = data;

    if (
      records.appSettings.length !== 1 ||
      records.appSettings[0].builtinCatalogVersion === undefined
    ) {
      throw new Error("Database not initialized for backup");
    }

    const backupData = backupDataSchema.parse({
      ...records,
      exerciseImages: exerciseImages.map(({ id, mimeType }) => ({
        id,
        mimeType,
      })),
    });

    validateBackupIntegrity(backupData);

    zip.file(
      "manifest.json",
      JSON.stringify({
        type: BACKUP_TYPE,
        formatVersion: BACKUP_VERSION,
        exportedAt: new Date().toISOString(),
      }),
    );
    zip.file("data.json", JSON.stringify(backupData));

    for (const image of exerciseImages) {
      assertSafeImageId(image.id);
      zip.file(`images/${image.id}`, image.data);
    }

    return zip.generateAsync({
      type: "blob",
      compression: "DEFLATE",
      compressionOptions: { level: 6 },
    });
  }

  async function restoreAll(file: File): Promise<void> {
    const { data, reader } = await readBackup(file);
    validateBackupIntegrity(data);
    if (data.appSettings[0].builtinCatalogVersion > BUILTIN_CATALOG_VERSION) {
      throw new Error("Il backup usa un catalogo più recente. Aggiorna Workouts prima di ripristinarlo.");
    }
    const exerciseImages = await readBackupImages(reader, data);

    await database.transaction(
      "rw",
      [
        database.workoutPlans,
        database.workouts,
        database.exercises,
        database.exerciseConfigurations,
        database.workoutSessions,
        database.sessionExercises,
        database.appSettings,
        database.exerciseImages,
      ],
      async () => {
        await Promise.all([
          database.workoutPlans.clear(),
          database.workouts.clear(),
          database.exercises.clear(),
          database.exerciseConfigurations.clear(),
          database.workoutSessions.clear(),
          database.sessionExercises.clear(),
          database.appSettings.clear(),
          database.exerciseImages.clear(),
        ]);

        await database.workoutPlans.bulkAdd(data.workoutPlans);
        await database.workouts.bulkAdd(data.workouts);
        await database.exercises.bulkAdd(data.exercises);
        await database.exerciseConfigurations.bulkAdd(
          data.exerciseConfigurations,
        );
        await database.workoutSessions.bulkAdd(data.workoutSessions);
        await database.sessionExercises.bulkAdd(data.sessionExercises);
        await database.appSettings.bulkAdd(data.appSettings);
        await database.exerciseImages.bulkAdd(exerciseImages);
        await migrateCatalog(database);
      },
    );
  }

  return { exportAll, restoreAll };
}

export const backupApi = createBackupApi(db);
