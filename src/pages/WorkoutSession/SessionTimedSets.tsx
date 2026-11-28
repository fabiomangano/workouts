import { useState } from "react";
import { Check, Pause, Play, Plus, RotateCcw, Square, Trash2, X } from "lucide-react";
import type { AppSettings, SessionExerciseRecord } from "../../db";
import type { ExerciseTimerAddress } from "../../apis/session-timing";
import { DEFAULT_DURATION_SECONDS, type DraftPerformance, type SessionSetExecution } from "../../domain/exercises";
import { sameTimerAddress, type TimerCommand } from "../../domain/session-timer";
import { useSessionTimer } from "../../hooks/useSessionTimer";
import { Button } from "../../components/shared/Button";
import { NumericStepper } from "../../components/shared/NumericStepper";
import { formatSetTarget, getTrackingFieldStep } from "../../utils/format-exercise-sets";
import { formatCountdown, ignoreReportedError, type SessionControls } from "./session-controls";
import { SessionSetRemoval } from "./SessionSetRemoval";
import { useSessionSetRemoval } from "./useSessionSetRemoval";

function CountdownRing({ remaining, progress, context, target }: {
  remaining: number; progress: number; context: string; target: string;
}) {
  return (
    <div className="relative mx-auto grid aspect-square w-full max-w-52 place-items-center sm:max-w-58">
      <svg viewBox="0 0 200 200" aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" fill="none" strokeWidth="6">
        <circle cx="100" cy="100" r="94" className="stroke-border-subtle" />
        {progress > 0 && <circle cx="100" cy="100" r="94" pathLength="1" strokeDasharray={1} strokeDashoffset={1 - progress}
          strokeLinecap="round" transform="rotate(-90 100 100)" className="stroke-primary motion-safe:transition-[stroke-dashoffset] motion-safe:duration-200" />}
      </svg>
      <div className="z-0 flex min-w-0 max-w-[78%] flex-col items-center justify-center gap-1 text-center">
        <p role="status" className="text-xs text-text-secondary sm:text-sm">{context}</p>
        <span role="timer" aria-live="off" aria-label="Tempo residuo" className="max-w-full break-all text-3xl leading-none font-bold tabular-nums sm:text-4xl">
          {formatCountdown(remaining)}
        </span>
        <p className="text-xs break-words text-text-secondary">{target}</p>
      </div>
    </div>
  );
}

function timedValues(execution: SessionSetExecution) {
  const { result, sessionTarget } = execution;
  const current = result.status === "completed" ? result.actual : result.draft;
  const target = sessionTarget.source === "selected" && "durationSeconds" in sessionTarget.target ? sessionTarget.target : null;
  const actual = current && "durationMs" in current ? current : null;
  return {
    target,
    durationMs: actual?.durationMs ?? null,
    weightKg: actual?.mode === "duration_weight" ? actual.weightKg : target?.mode === "duration_weight" ? target.weightKg : null,
  };
}

export function SessionTimedSets({ exercise, execution, address, settings, controls, disabled, onConfirmed }: {
  exercise: SessionExerciseRecord;
  execution: SessionSetExecution;
  address: ExerciseTimerAddress;
  settings: AppSettings;
  controls: SessionControls;
  disabled: boolean;
  onConfirmed: (exercise: SessionExerciseRecord) => void;
}) {
  const timer = useSessionTimer(exercise.sessionId);
  const [manual, setManual] = useState(false);
  const removal = useSessionSetRemoval((id) => controls.remove(exercise.id, id));
  const setIndex = exercise.sets.findIndex(({ id }) => id === address.setId);
  const matching = timer.timer && sameTimerAddress(timer.timer, address);
  const ownsSet = timer.timer?.sessionExerciseId === exercise.id && timer.timer.setId === address.setId;
  const status = matching ? timer.status : "idle";
  const measured = status === "finished" ? timer.elapsedMs : null;
  const completed = execution.result.status === "completed";
  const { target, durationMs, weightKg } = timedValues(execution);
  const targetSeconds = target?.durationSeconds;
  const weighted = exercise.trackingMode === "duration_weight";
  const actualDuration = durationMs ?? measured;
  const active = status === "running" || status === "paused";
  const ready = !disabled && timer.revision !== undefined;
  const perSide = address.side !== "single";
  const targetStep = getTrackingFieldStep("durationSeconds", settings);
  const weightStep = getTrackingFieldStep("weightKg", settings);

  function command(next: TimerCommand) {
    if (timer.revision !== undefined) controls.timer(timer.revision, next);
  }

  function updateTarget(seconds: number) {
    const next = target ? { ...target, durationSeconds: seconds }
      : weighted ? { mode: "duration_weight", durationSeconds: seconds, weightKg } as const
        : { mode: "duration", durationSeconds: seconds } as const;
    ignoreReportedError(controls.change(address, { kind: "target", target: next }));
  }

  function updateActual(field: "durationMs" | "weightKg", getValue: (value: number | null) => number | null) {
    ignoreReportedError(controls.change(address, (current) => {
      const values = timedValues(current);
      const actual: DraftPerformance<"duration" | "duration_weight"> = weighted
        ? { mode: "duration_weight", durationMs: values.durationMs, weightKg: values.weightKg }
        : { mode: "duration", durationMs: values.durationMs };
      if (field === "durationMs") actual.durationMs = getValue(actual.durationMs ?? measured);
      if (field === "weightKg" && actual.mode === "duration_weight") actual.weightKg = getValue(actual.weightKg);
      return current.result.status === "completed" && actual.durationMs !== null
        ? { kind: "correct", actual: { ...actual, durationMs: actual.durationMs } }
        : { kind: "draft", draft: actual };
    }));
  }

  const context = completed ? "Prestazione confermata"
    : status === "finished" ? timer.finishReason === "interrupted" ? "Esecuzione interrotta" : "Tempo scaduto"
      : status === "paused" ? "In pausa" : status === "running" ? "Tempo residuo" : `Serie ${setIndex + 1} di ${exercise.sets.length}`;
  const canConfirm = ready && !completed && !active && (actualDuration !== null || manual);
  const canPlay = ready && !completed && (status === "idle" ? target !== null : timer.controls.includes("pause") || timer.controls.includes("resume"));
  const targetLabel = target ? `Target ${formatSetTarget(target)}` : "Target da impostare";

  return (
    <section aria-label="Esecuzione a tempo" className="space-y-3">
      {(completed || status !== "idle") && <p className="text-center text-xs text-text-secondary">Serie {setIndex + 1} di {exercise.sets.length}</p>}
      {!completed && <div className="text-center">
        <CountdownRing context={context}
          remaining={completed || status === "finished" ? 0 : matching ? timer.remainingMs : (targetSeconds ?? 0) * 1000}
          progress={completed || status === "finished" ? 0 : matching ? timer.progress : targetSeconds ? 1 : 0}
          target={targetLabel} />
      </div>}

      {!completed && (
        <div data-session-no-swipe className="flex flex-wrap items-center justify-center gap-2">
          {matching && timer.controls.includes("reset") && <Button variant="ghost" className="size-11 text-text-secondary!"
            aria-label="Azzera countdown" disabled={!ready} onClick={() => command({ kind: "reset" })}>
            <RotateCcw size={20} aria-hidden="true" />
          </Button>}
          {canPlay && <Button variant="primary" className="size-13 rounded-full"
            aria-label={status === "running" ? "Metti in pausa countdown" : status === "paused" ? "Riprendi countdown" : "Avvia countdown"}
            onClick={() => command(status === "running" ? { kind: "pause" } : status === "paused" ? { kind: "resume" } : { kind: "start", address })}>
            {status === "running" ? <Pause size={22} aria-hidden="true" /> : <Play size={22} aria-hidden="true" />}
          </Button>}
          {matching && timer.controls.includes("interrupt") && <Button variant="ghost" className="size-11 text-text-secondary!"
            aria-label="Interrompi esecuzione" disabled={!ready} onClick={() => command({ kind: "interrupt" })}>
            <Square size={18} aria-hidden="true" />
          </Button>}
          {matching && timer.controls.includes("cancel") && <Button variant="ghost" className="size-11 text-text-secondary!"
            aria-label="Annulla tentativo" disabled={!ready} onClick={() => command({ kind: "cancel" })}>
            <X size={19} aria-hidden="true" />
          </Button>}
        </div>
      )}

      <div data-session-no-swipe className="grid gap-2">
        {completed && <p className="text-sm text-text-secondary">{targetLabel}</p>}
        {!matching && !completed && <NumericStepper variant="inline" label="Target durata (s)" minimum={1}
          maximum={Math.floor(Number.MAX_SAFE_INTEGER / 1000)} value={targetSeconds ?? null} disabled={disabled}
          onCommit={(value) => { if (value !== null) updateTarget(value); }}
          onMinus={() => updateTarget(Math.max(1, (targetSeconds ?? 0) - targetStep))}
          onPlus={() => updateTarget(targetSeconds === undefined ? DEFAULT_DURATION_SECONDS : targetSeconds + targetStep)} />}
        {(completed || actualDuration !== null || (manual && !active)) && <NumericStepper variant="inline"
          label="Durata effettiva (s)" decimal allowEmpty={!completed} maximum={Math.floor(Number.MAX_SAFE_INTEGER / 1000)}
          value={actualDuration === null ? null : actualDuration / 1000} disabled={disabled || active}
          onCommit={(value) => updateActual("durationMs", () => value === null ? null : Math.round(value * 1000))}
          onMinus={() => updateActual("durationMs", (value) => Math.max(0, (value ?? 0) - 1000))}
          onPlus={() => updateActual("durationMs", (value) => (value ?? 0) + 1000)} />}
        {weighted && <NumericStepper variant="inline" label="Carico effettivo (kg)" decimal value={weightKg} disabled={disabled}
          onCommit={(value) => updateActual("weightKg", () => value)}
          onMinus={() => updateActual("weightKg", (value) => Math.max(0, Math.round(((value ?? 0) - weightStep) * 100) / 100))}
          onPlus={() => updateActual("weightKg", (value) => Math.round(((value ?? 0) + weightStep) * 100) / 100)} />}
      </div>

      {completed ? (
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1 text-sm text-primary"><Check size={16} aria-hidden="true" /> {perSide ? "Lato confermato" : "Serie confermata"}</p>
          <Button variant="ghost" className="text-text-secondary!" disabled={disabled}
            onClick={() => ignoreReportedError(controls.change(address, { kind: "reopen" }))}>{perSide ? "Riapri lato" : "Riapri serie"}</Button>
        </div>
      ) : !active && (
        actualDuration !== null || manual ? <Button variant="primary" className="w-full disabled:opacity-50" disabled={!canConfirm}
          onClick={() => controls.confirm(address, onConfirmed)}>{perSide ? "Conferma lato" : "Conferma serie"}</Button>
          : <Button variant="ghost" className="w-full text-text-secondary!" disabled={disabled} onClick={() => setManual(true)}>
            Registra durata manualmente
          </Button>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-border-subtle/60">
        <Button variant="ghost" disabled={disabled} onClick={() => controls.add(exercise.id)}>
          <Plus size={16} aria-hidden="true" /> Aggiungi serie
        </Button>
        {exercise.sets.length > 1 && <Button variant="ghost" className="size-11 text-text-secondary!" disabled={disabled}
          aria-label={`Rimuovi serie ${setIndex + 1}`} onClick={() => removal.request({
            id: address.setId, index: setIndex, hasTimer: ownsSet,
            completed: exercise.sets[setIndex].executions.some(({ result }) => result.status === "completed"),
          })}>
          <Trash2 size={18} aria-hidden="true" />
        </Button>}
      </div>
      <SessionSetRemoval removal={removal} />
    </section>
  );
}
