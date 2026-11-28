import { v4 as uuidv4 } from "uuid";
import {
  createDefaultSetTarget, sameSetTarget, setTargetSchema, validateConfigurationProfile, validateSetIds,
  type ExerciseConfigurationProfile, type ExerciseDefaults, type PlannedSet, type SetTarget, type TrackingMode,
} from "./exercises";

type SeriesDefaults = { defaultSets: number; defaultReps: number; defaultRestSeconds: number };

export function createPlannedSet<Mode extends TrackingMode>(target: Readonly<SetTarget<Mode>>): PlannedSet<Mode> {
  setTargetSchema.parse(target);
  return { id: uuidv4(), target: { ...target } };
}

export function createDefaultConfiguration(defaults: ExerciseDefaults, settings: SeriesDefaults): ExerciseConfigurationProfile {
  if (!Number.isSafeInteger(settings.defaultSets) || settings.defaultSets < 1) {
    throw new Error("Numero di serie non valido.");
  }
  const target = createDefaultSetTarget(defaults.defaultTrackingMode, settings.defaultReps);
  const scope = defaults.defaultLaterality === "unilateral"
    ? { laterality: "unilateral", sides: "both" } as const
    : { laterality: defaults.defaultLaterality };
  // Every target comes from the mode used to build the profile.
  const profile = {
    trackingMode: target.mode, scope, restSeconds: settings.defaultRestSeconds,
    sets: Array.from({ length: settings.defaultSets }, () => createPlannedSet(target)),
  } as ExerciseConfigurationProfile;
  validateConfigurationProfile(profile);
  return profile;
}

export function withPlannedSets(profile: ExerciseConfigurationProfile, sets: readonly PlannedSet[]): ExerciseConfigurationProfile {
  const next = { ...profile, sets } as ExerciseConfigurationProfile;
  validateConfigurationProfile(next);
  return next;
}

export function changeTrackingMode(
  profile: ExerciseConfigurationProfile, mode: TrackingMode, defaultReps: number,
) {
  const defaults = createDefaultSetTarget(mode, defaultReps);
  const sets = profile.sets.map(({ id, target }) => {
    const next = { ...defaults };
    if ("reps" in next && "reps" in target) next.reps = target.reps;
    if ("durationSeconds" in next && "durationSeconds" in target) next.durationSeconds = target.durationSeconds;
    if ("weightKg" in next && "weightKg" in target) next.weightKg = target.weightKg;
    return { id, target: next };
  });
  const removed = {
    reps: profile.sets.some(({ target }) => "reps" in target) && !("reps" in defaults),
    durationSeconds: profile.sets.some(({ target }) => "durationSeconds" in target) && !("durationSeconds" in defaults),
    weightKg: !("weightKg" in defaults) && profile.sets.some(({ target }) => "weightKg" in target && target.weightKg !== null),
  };
  return { profile: withPlannedSets({ ...profile, trackingMode: mode } as ExerciseConfigurationProfile, sets), defaults, removed };
}

function setIndex(sets: readonly PlannedSet[], id: string): number {
  const index = sets.findIndex((set) => set.id === id);
  if (index === -1) throw new Error("Serie non trovata.");
  return index;
}

export function appendPlannedSet<Mode extends TrackingMode>(
  sets: readonly PlannedSet<Mode>[], target: SetTarget<NoInfer<Mode>>,
): PlannedSet<Mode>[] {
  if (sets[0] && sets[0].target.mode !== target.mode) throw new Error("La serie usa una modalità differente.");
  return [...sets, createPlannedSet<Mode>(target)];
}

export function duplicatePlannedSet<Mode extends TrackingMode>(sets: readonly PlannedSet<Mode>[], id: string): PlannedSet<Mode>[] {
  const index = setIndex(sets, id);
  return [...sets.slice(0, index + 1), createPlannedSet<Mode>(sets[index].target), ...sets.slice(index + 1)];
}

export function removePlannedSet<Mode extends TrackingMode>(sets: readonly PlannedSet<Mode>[], id: string): PlannedSet<Mode>[] {
  if (sets.length <= 1) throw new Error("Serve almeno una serie.");
  const index = setIndex(sets, id);
  return [...sets.slice(0, index), ...sets.slice(index + 1)];
}

export function updatePlannedTarget<Mode extends TrackingMode>(
  sets: readonly PlannedSet<Mode>[], id: string, target: SetTarget<NoInfer<Mode>>,
): PlannedSet<Mode>[] {
  const index = setIndex(sets, id);
  setTargetSchema.parse(target);
  if (sets[index].target.mode !== target.mode) throw new Error("La serie usa una modalità differente.");
  return sets.map((set, position) => position === index ? { ...set, target: { ...target } } : set);
}

export function areSetsUniform(sets: readonly PlannedSet[]): boolean {
  return sets.length > 0 && sets.every(({ target }) => sameSetTarget(sets[0].target, target));
}

/** Expanding a uniform series editor keeps every target and ID. */
export function copyPlannedSets<Mode extends TrackingMode>(sets: readonly PlannedSet<Mode>[]): PlannedSet<Mode>[] {
  return sets.map((set) => ({ ...set, target: { ...set.target } }));
}

export function makeSetsUniform<Mode extends TrackingMode>(
  sets: readonly PlannedSet<Mode>[], target: SetTarget<NoInfer<Mode>>, confirmReplacement = false,
) {
  validateSetIds(sets);
  setTargetSchema.parse(target);
  if (sets.some((set) => set.target.mode !== target.mode)) throw new Error("Le serie usano una modalità differente.");
  if (!areSetsUniform(sets) && !confirmReplacement) throw new Error("Conferma la sostituzione dei target personalizzati.");
  return { sets: sets.map(({ id }) => ({ id, target: { ...target } })), previousSets: copyPlannedSets(sets) };
}
