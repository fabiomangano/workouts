import type { AppSettings } from "../db/entities";
import {
  DURATION_STEP_SECONDS,
  sameSetTarget,
  type ActualPerformance, type ExecutionScope, type Laterality, type PlannedSet, type SessionExerciseProfile,
  type SessionSetExecution, type SetTarget, type TrackingMode,
} from "../domain/exercises";

type SetSummaryValue = {
  reps?: number | null;
  weightKg?: number | null;
};

const numberFormatter = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 2 });

type TrackingField = "reps" | "weightKg" | "durationSeconds" | "restSeconds";

export const fieldsByTrackingMode = {
  reps_weight: ["reps", "weightKg"],
  reps: ["reps"],
  duration: ["durationSeconds"],
  duration_weight: ["durationSeconds", "weightKg"],
} as const satisfies Record<TrackingMode, readonly TrackingField[]>;

export const trackingModeLabels = {
  reps_weight: "Ripetizioni e carico",
  reps: "Ripetizioni",
  duration: "Durata",
  duration_weight: "Durata e carico",
} as const satisfies Record<TrackingMode, string>;

export const lateralityLabels = {
  none: "Nessuna",
  bilateral: "Bilaterale",
  unilateral: "Unilaterale",
} as const satisfies Record<Laterality, string>;

export const trackingFieldLabels = {
  reps: { label: "Ripetizioni", unit: "rip." },
  weightKg: { label: "Carico", unit: "kg" },
  durationSeconds: { label: "Durata", unit: "s" },
  restSeconds: { label: "Recupero", unit: "s" },
} as const satisfies Record<TrackingField, { label: string; unit: string }>;

export function getTrackingFieldStep(field: TrackingField, settings: Pick<AppSettings,
  "weightIncrementKg" | "repsIncrement" | "restIncrementSeconds"
>): number {
  return {
    reps: settings.repsIncrement,
    weightKg: settings.weightIncrementKg,
    durationSeconds: DURATION_STEP_SECONDS,
    restSeconds: settings.restIncrementSeconds,
  }[field];
}

export function formatExecutionScope(scope: ExecutionScope): string {
  if (scope.laterality !== "unilateral") return lateralityLabels[scope.laterality];
  return { both: "Entrambi i lati", left: "Solo sinistra", right: "Solo destra" }[scope.sides];
}
export function formatExerciseDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "Durata non disponibile";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return [
    hours > 0 ? `${hours} h` : "",
    minutes > 0 ? `${minutes} min` : "",
    remainder > 0 || seconds === 0 ? `${numberFormatter.format(remainder)} s` : "",
  ].filter(Boolean).join(" ");
}

export function formatWorkoutDuration(startedAt: string, endedAt?: string): string {
  if (!endedAt) return "—";
  const elapsed = Date.parse(endedAt) - Date.parse(startedAt);
  if (!Number.isFinite(elapsed)) return "—";
  const minutes = Math.max(0, Math.floor(elapsed / 60_000));
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours} h ${minutes % 60} min` : `${minutes} min`;
}

function range(values: readonly number[]) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  return { min, max, label: min === max ? numberFormatter.format(min) : `${numberFormatter.format(min)}–${numberFormatter.format(max)}` };
}

function summarize(values: readonly (SetTarget | ActualPerformance)[], planned = false): string {
  if (values.length === 0) return "Nessuna serie";
  const { mode } = values[0];
  if (values.some((value) => value.mode !== mode)) throw new Error("Riepiloga una modalità di esecuzione alla volta.");
  const timed = mode === "duration" || mode === "duration_weight";
  const { min, max, label } = range(values.map((value) =>
    "reps" in value ? value.reps : "durationMs" in value ? value.durationMs / 1000 : value.durationSeconds,
  ));
  const weights = new Set(values.map((value) => "weightKg" in value ? value.weightKg : null));
  const [weight] = weights;
  const load = weights.size > 1 ? " · Carico variabile" : weight === null ? "" : ` · ${numberFormatter.format(weight)} kg`;
  const amount = timed
    ? planned && min === max ? formatExerciseDuration(min) : `${label} s`
    : `${label}${min !== max || (planned && mode === "reps") ? " rip." : ""}`;
  return `${values.length} × ${amount}${load}`;
}

export function formatPlannedSets(sets: readonly PlannedSet[], scope: ExecutionScope): string {
  const summary = summarize(sets.map(({ target }) => target), true);
  if (sets.length === 0 || scope.laterality !== "unilateral") return summary;
  return scope.sides === "both" ? `${summary} per lato` : `${summary} · ${formatExecutionScope(scope)}`;
}

export function formatSessionTargets({ scope, sets }: Pick<SessionExerciseProfile, "scope" | "sets">): string {
  if (sets.length === 0) return "Nessuna serie";
  const targets = (side: SessionSetExecution["side"]) => sets.flatMap(({ executions }) =>
    executions.flatMap((execution) => execution.side === side && execution.sessionTarget.source === "selected"
      ? [execution.sessionTarget.target] : []));
  if (scope.laterality !== "unilateral") {
    const selected = targets("single");
    return selected.length ? summarize(selected, true) : "Target storico non disponibile";
  }
  const left = targets("left");
  const right = targets("right");
  if (scope.sides !== "both") {
    const selected = scope.sides === "left" ? left : right;
    return selected.length ? `${summarize(selected, true)} · ${formatExecutionScope(scope)}` : "Target storico non disponibile";
  }
  if (left.length === sets.length && right.length === sets.length
    && left.every((target, index) => sameSetTarget(target, right[index]))) return `${summarize(left, true)} per lato`;
  return [
    left.length > 0 && `${summarize(left, true)} · Sinistra`,
    right.length > 0 && `${summarize(right, true)} · Destra`,
  ].filter(Boolean).join(" / ") || "Target storico non disponibile";
}

export function formatSessionTarget(execution: Pick<SessionSetExecution, "sessionTarget">): string {
  const { sessionTarget } = execution;
  if (sessionTarget.source === "legacy_unknown") return "Target storico non disponibile";
  return formatSetTarget(sessionTarget.target);
}

export function formatSetTarget(target: SetTarget): string {
  const main = "reps" in target ? `${numberFormatter.format(target.reps)} rip.` : formatExerciseDuration(target.durationSeconds);
  return "weightKg" in target && target.weightKg !== null ? `${main} · ${numberFormatter.format(target.weightKg)} kg` : main;
}

export function formatSessionPerformance(exercise: Pick<SessionExerciseProfile, "scope" | "sets">): string {
  const groups = new Map<SessionSetExecution["side"], ActualPerformance[]>();
  for (const set of exercise.sets) {
    for (const { side, result } of set.executions) {
      if (result.status !== "completed") continue;
      const values = groups.get(side);
      if (values) values.push(result.actual);
      else groups.set(side, [result.actual]);
    }
  }
  if (groups.size === 0) return "Nessuna prestazione confermata";
  if (exercise.scope.laterality !== "unilateral") return summarize(groups.get("single") ?? []);
  const labels = { left: "Sinistra", right: "Destra" } as const;
  return (["left", "right"] as const).flatMap((side) => {
    const values = groups.get(side);
    return values ? [`${labels[side]} · ${summarize(values)}`] : [];
  }).join(" / ");
}

export function formatExerciseSets(sets: readonly SetSummaryValue[]): string {
  const count = sets.length;
  const repetitions = sets.flatMap(({ reps }) =>
    typeof reps === "number" && Number.isFinite(reps) ? [reps] : [],
  );
  const weights = sets.map(({ weightKg }) =>
    typeof weightKg === "number" && Number.isFinite(weightKg) ? weightKg : null,
  );
  const variableLoad = new Set(weights).size > 1;

  if (repetitions.length === 0) {
    return `${count} serie${variableLoad ? " · Carico var." : ""}`;
  }

  const { label: repetitionLabel } = range(repetitions);
  return `${count} × ${repetitionLabel}${variableLoad ? " · Carico var." : ""}`;
}
