import { effectiveExercise, type Exercise, type ExerciseOverrides, type ExerciseRecord } from "./entities";

const listFields = ["secondaryMuscles", "instructions", "commonMistakes", "aliases"] as const;
const optionalFields = ["description", "videoUrl", "imageId"] as const;
const overrideFields = [
  "name", "type", "muscleGroup", "equipment", "defaultTrackingMode", "defaultLaterality", ...listFields, ...optionalFields,
] as const;

export type ExerciseFieldChanges = Partial<Pick<ExerciseRecord, (typeof overrideFields)[number]>>;

export function resolveExercise(record: ExerciseRecord, { original = false } = {}): Exercise {
  const { overrides, ...base } = record;
  const effective = { ...base, ...(record.source === "builtin" && !original ? overrides : undefined) };
  return {
    ...effective,
    description: effective.description ?? undefined,
    videoUrl: effective.videoUrl ?? undefined,
    imageId: effective.imageId ?? undefined,
    secondaryMuscles: effective.secondaryMuscles?.slice(),
    instructions: effective.instructions?.slice(),
    commonMistakes: effective.commonMistakes?.slice(),
    aliases: effective.aliases?.slice(),
    [effectiveExercise]: true,
  };
}

export function sameExerciseField(before: unknown, after: unknown): boolean {
  if (Array.isArray(before) || Array.isArray(after)) {
    const left = before ?? [];
    const right = after ?? [];
    return Array.isArray(left) && Array.isArray(right)
      && left.length === right.length && left.every((value, index) => value === right[index]);
  }
  return before === after || (before == null && after == null);
}

export function applyExerciseOverrides(record: ExerciseRecord, changes: ExerciseFieldChanges, reset: boolean): ExerciseOverrides {
  const overrides: ExerciseOverrides = reset ? {} : { ...record.overrides };
  for (const key of overrideFields) {
    if (!Object.hasOwn(changes, key)) continue;
    const value = changes[key];
    if (sameExerciseField(record[key], value)) {
      delete overrides[key];
    } else if (value !== undefined) {
      Object.assign(overrides, { [key]: value });
    } else if (listFields.some((field) => field === key)) {
      Object.assign(overrides, { [key]: [] });
    } else if (optionalFields.some((field) => field === key)) {
      Object.assign(overrides, { [key]: null });
    }
  }
  return overrides;
}

export function exerciseImageReferences(record: Pick<ExerciseRecord, "imageId" | "overrides">): string[] {
  return [record.imageId, record.overrides?.imageId].filter((id): id is string => typeof id === "string");
}
