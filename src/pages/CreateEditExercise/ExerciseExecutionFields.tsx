import { lateralities, trackingModes, type Laterality, type TrackingMode } from "../../domain/exercises";
import { lateralityLabels, trackingModeLabels } from "../../utils/format-exercise-sets";

const measurementHelp = {
  reps_weight: "Registra ripetizioni e peso per ogni serie.",
  reps: "Registra il numero di ripetizioni.",
  duration: "Registra il tempo di esecuzione di ogni serie.",
  duration_weight: "Registra la durata e il carico utilizzato.",
} satisfies Record<TrackingMode, string>;

const lateralityHelp = {
  none: "Non è necessario distinguere i lati del corpo.",
  bilateral: "L’esercizio coinvolge contemporaneamente entrambi i lati.",
  unilateral: "L’esercizio viene eseguito separatamente per ciascun lato.",
} satisfies Record<Laterality, string>;

export function ExerciseExecutionFields({ trackingMode, laterality, configured, disabled, onTrackingMode, onLaterality }: {
  trackingMode: TrackingMode;
  laterality: Laterality;
  configured: boolean;
  disabled: boolean;
  onTrackingMode: (value: TrackingMode) => void;
  onLaterality: (value: Laterality) => void;
}) {
  return (
    <section className="space-y-4 border-t border-border-subtle pt-4" aria-labelledby="exercise-execution-heading">
      <h2 id="exercise-execution-heading" className="text-base font-semibold">Modalità di esecuzione</h2>
      <fieldset disabled={disabled} aria-describedby="exercise-measurement-help" className="min-w-0 space-y-2 disabled:opacity-60">
        <legend className="mb-2 text-sm font-medium">Misurazione</legend>
        <div className="divide-y divide-border-subtle rounded-control border border-border-subtle bg-surface">
          {trackingModes.map((mode) => (
            <label key={mode} className="flex min-h-11 items-center gap-3 px-3 py-1 text-sm">
              <input type="radio" name="exercise-measurement" value={mode} checked={mode === trackingMode}
                onChange={() => onTrackingMode(mode)}
                onClick={() => { if (mode === trackingMode) onTrackingMode(mode); }}
                className="size-4 shrink-0 appearance-none rounded-full border-4 border-surface bg-surface outline outline-1 outline-text-secondary/70
                  checked:bg-primary checked:outline-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" />
              {trackingModeLabels[mode]}
            </label>
          ))}
        </div>
        <p id="exercise-measurement-help" className="text-xs leading-relaxed text-text-secondary">{measurementHelp[trackingMode]}</p>
      </fieldset>
      <fieldset disabled={disabled} aria-describedby="exercise-laterality-help" className="min-w-0 space-y-2 disabled:opacity-60">
        <legend className="mb-2 text-sm font-medium">Lateralità</legend>
        <div className="grid grid-cols-3 gap-1 rounded-control border border-border-subtle bg-app-bg/80 p-1">
          {lateralities.map((value) => (
            <label key={value} className="relative min-w-0">
              <input type="radio" name="exercise-laterality" value={value} checked={value === laterality}
                onChange={() => onLaterality(value)} className="peer sr-only" />
              <span className="flex min-h-11 items-center justify-center rounded-control px-1 text-center text-sm font-medium text-text-secondary
                peer-checked:bg-surface-elevated peer-checked:text-text-primary
                peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-primary">
                {lateralityLabels[value]}
              </span>
            </label>
          ))}
        </div>
        <p id="exercise-laterality-help" className="text-xs leading-relaxed text-text-secondary">{lateralityHelp[laterality]}</p>
      </fieldset>
      {configured && <p className="text-xs leading-relaxed text-text-secondary">
        Le modifiche alla modalità di esecuzione non aggiornano gli allenamenti già configurati.
      </p>}
    </section>
  );
}
