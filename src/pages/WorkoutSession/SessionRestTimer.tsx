import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import type { SessionExerciseRecord } from "../../db";
import { Button } from "../../components/shared/Button";
import { ProgressBar } from "../../components/shared/ProgressBar";
import { useSessionTimer } from "../../hooks/useSessionTimer";
import { formatCountdown, type SessionControls } from "./session-controls";

export function SessionRestTimer({ sessionId, exercises, currentId, disabled, command }: {
  sessionId: string;
  exercises: SessionExerciseRecord[];
  currentId: string;
  disabled: boolean;
  command: SessionControls["timer"];
}) {
  const view = useSessionTimer(sessionId);
  const { timer, revision, status } = view;
  if (timer?.kind !== "rest" || revision === undefined) {
    if (view.error) return <p role="alert" className="col-span-3 text-sm text-danger">
      Impossibile ripristinare il timer. <Button variant="ghost" onClick={() => void view.refresh()}>Riprova</Button>
    </p>;
    return null;
  }

  const origin = exercises.find(({ id }) => id === timer.sessionExerciseId);
  const setNumber = (origin?.sets.findIndex(({ id }) => id === timer.setId) ?? -1) + 1;
  if (status === "finished") {
    if (view.finishReason !== "expired" && view.finishReason !== "adjusted_to_zero") return null;
    return <p role="status" className="col-span-3 text-xs text-text-secondary">Recupero terminato</p>;
  }

  const available = !disabled && view.controls.length > 0;
  return (
    <section aria-label="Timer di recupero" className="col-span-3 rounded-control bg-surface px-3 pt-1 pb-0.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 py-1">
          <p className="text-xs text-text-secondary">Recupero{status === "paused" && " in pausa"}</p>
          <span role="timer" aria-live="off" aria-label="Tempo di recupero residuo" className="block break-words text-lg leading-tight font-semibold text-primary tabular-nums">
            {formatCountdown(view.remainingMs)}
          </span>
        </div>
        <div className="flex shrink-0">
          <Button variant="ghost" className="size-11 text-text-primary!" disabled={!available}
            aria-label={status === "paused" ? "Riprendi recupero" : "Metti in pausa recupero"}
            onClick={() => command(revision, { kind: status === "paused" ? "resume" : "pause" })}>
            {status === "paused" ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
          </Button>
          <Button variant="ghost" className="size-11 text-text-primary!" disabled={!available}
            aria-label="Salta recupero" onClick={() => command(revision, { kind: "skip" })}><SkipForward size={18} aria-hidden="true" /></Button>
        </div>
      </div>
      <ProgressBar label="Recupero rimanente" compact value={Math.ceil(view.progress * 100)} total={100} />
      <div className="flex min-w-0 items-center justify-between gap-1">
        <div className="min-w-0 text-xs text-text-secondary">
          {origin && origin.id !== currentId && <p className="line-clamp-2 break-words">{origin.exerciseName}</p>}
          {setNumber > 0 && <p>Serie {setNumber} completata</p>}
        </div>
        <div className="flex shrink-0">
          <Button variant="ghost" className="min-w-11 text-text-secondary!" disabled={!available}
            aria-label="Sottrai 15 secondi" onClick={() => command(revision, { kind: "adjust", direction: -1 })}>−15 s</Button>
          <Button variant="ghost" className="min-w-11 text-text-secondary!" disabled={!available}
            aria-label="Aggiungi 15 secondi" onClick={() => command(revision, { kind: "adjust", direction: 1 })}>+15 s</Button>
          <Button variant="ghost" className="size-11 text-text-secondary!" disabled={!available}
            aria-label="Azzera recupero" onClick={() => command(revision, { kind: "reset" })}><RotateCcw size={16} aria-hidden="true" /></Button>
        </div>
      </div>
      {Boolean(view.error) && <p role="alert" className="text-sm text-danger">
        Impossibile aggiornare il timer. <Button variant="ghost" onClick={() => void view.refresh()}>Riprova</Button>
      </p>}
    </section>
  );
}
