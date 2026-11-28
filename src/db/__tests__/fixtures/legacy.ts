import JSZip from "jszip";
import type { ExerciseConfiguration, LegacyExerciseRecord, SessionExercise, WorkoutSession } from "../../entities";
import { createBackupFixture } from "./backup";

export async function createLegacyFixture() {
  const base = await createBackupFixture();
  const timestamp = base.workoutPlans[0].createdAt;
  const dates = { createdAt: timestamp, updatedAt: timestamp };
  const image = base.exerciseImages[0];
  const exercises: LegacyExerciseRecord[] = [
    {
      id: "builtin-plank", type: "strength", source: "builtin", name: "Plank",
      muscleGroup: "core", equipment: "bodyweight", imageId: image.id,
      videoUrl: "https://www.youtube.com/watch?v=original", ...dates,
      overrides: { name: "Plank personale", videoUrl: null, imageId: "override-image" },
    },
    {
      id: "custom-exercise", type: "mobility", source: "custom", name: "Mobilità personalizzata",
      muscleGroup: "back", equipment: "bodyweight", videoUrl: "https://www.youtube.com/watch?v=local", ...dates,
    },
  ];
  const exerciseConfigurations: ExerciseConfiguration[] = [
    {
      ...dates, id: "uniform", workoutId: base.workouts[0].id, exerciseId: exercises[0].id, order: 0,
      restSeconds: 45, notes: "Serie uguali", sets: [
        { id: "u1", reps: 6, weightKg: null }, { id: "u2", reps: 6, weightKg: null },
      ],
    },
    {
      ...dates, id: "customized", workoutId: base.workouts[0].id, exerciseId: exercises[1].id, order: 1,
      restSeconds: 25, notes: "Serie personalizzate", sets: [
        { id: "p1", reps: 12, weightKg: 0 }, { id: "p2", reps: 10, weightKg: null },
      ],
    },
  ];
  const workoutSessions: WorkoutSession[] = [
    { ...base.workoutSessions[0], workoutId: "deleted-workout", lastSessionExerciseId: "history-row" },
    {
      ...dates, id: "active", workoutName: "In corso", workoutId: base.workouts[0].id,
      startedAt: timestamp, status: "in_progress", lastSessionExerciseId: "active-row",
    },
    { ...dates, id: "cancelled", workoutName: "Libero", startedAt: timestamp, endedAt: timestamp, status: "cancelled" },
  ];
  const sessionExercises: SessionExercise[] = [
    {
      id: "history-row", sessionId: workoutSessions[0].id, exerciseId: "deleted-exercise",
      exerciseName: "Storico indipendente", order: 0, restSeconds: 90, sessionNotes: "Prestazioni salvate",
      sets: [{ id: "history1", reps: 9, weightKg: 1.5, completed: true }, { id: "history2", reps: 7, weightKg: null, completed: false }],
    },
    {
      id: "active-row", sessionId: workoutSessions[1].id, exerciseId: exercises[1].id,
      exerciseName: "Nome al momento dell'avvio", order: 0, restSeconds: 15,
      equipment: "bodyweight", notes: "Dalla scheda", sessionNotes: "Dalla sessione",
      sets: [
        { id: "active1", reps: 9, weightKg: 0, completed: true },
        { id: "active2", reps: 11, weightKg: null, completed: false },
      ],
    },
  ];
  return {
    ...base, exercises, exerciseConfigurations, workoutSessions, sessionExercises,
    workoutPlans: [...base.workoutPlans, { ...base.workoutPlans[0], id: "zz-inactive-plan", name: "Scheda archiviata", isActive: false }],
    workouts: [...base.workouts, { ...base.workouts[0], id: "zz-inactive-workout", planId: "zz-inactive-plan", weekdays: [] }],
    exerciseImages: [image, { ...image, id: "override-image" }],
    appSettings: [{ ...base.appSettings[0], builtinCatalogVersion: 3 }],
  };
}

export function withoutLegacyOverrides(record: LegacyExerciseRecord) {
  const base = { ...record };
  delete base.overrides;
  return base;
}

export async function legacyArchive(version: 5 | 6, fixture: Awaited<ReturnType<typeof createLegacyFixture>>) {
  const { exerciseImages, exercises, ...records } = fixture;
  const zip = new JSZip();
  zip.file("manifest.json", JSON.stringify({
    type: "gym-tracker-backup", formatVersion: version, exportedAt: "2026-11-14T10:00:00.000Z",
  }));
  zip.file("data.json", JSON.stringify({
    ...records,
    exercises: version === 5 ? exercises.map(withoutLegacyOverrides) : exercises,
    exerciseImages: exerciseImages.map(({ id, mimeType }) => ({ id, mimeType })),
  }));
  for (const image of exerciseImages) zip.file(`images/${image.id}`, image.data);
  return zip;
}
