type SetSummaryValue = {
  reps?: number | null;
  weightKg?: number | null;
};

const numberFormatter = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 2 });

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

  const minimum = Math.min(...repetitions);
  const maximum = Math.max(...repetitions);
  const repetitionLabel = minimum === maximum
    ? numberFormatter.format(minimum)
    : `${numberFormatter.format(minimum)}–${numberFormatter.format(maximum)}`;

  return `${count} × ${repetitionLabel}${variableLoad ? " · Carico var." : ""}`;
}
