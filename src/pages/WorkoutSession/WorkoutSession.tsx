import { useEffect, useLayoutEffect, useMemo, useRef, useState, type TouchEvent } from "react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { CheckCircle2, ChevronLeft, ChevronRight, Dumbbell, EllipsisVertical, ListChecks, Timer, XCircle } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useNavigate, useParams } from "react-router-dom";

import { db, type AppSettings, type SessionExerciseRecord, type WorkoutSession as WorkoutSessionModel } from "../../db";
import { workoutSessionApi } from "../../apis/workout-session";
import { DEFAULT_SETTINGS } from "../../apis/settings";
import { AppHeader } from "../../components/layout/AppHeader";
import { Button } from "../../components/shared/Button";
import { NumericStepper } from "../../components/shared/NumericStepper";
import { EmptyState } from "../../components/shared/EmptyState";
import { SessionPerformance } from "./SessionPerformance";
import { SessionRestTimer } from "./SessionRestTimer";
import { ConfirmationSheet } from "../../components/shared/ConfirmationSheet";
import { createDefaultSetTarget, getSessionProgress, isExerciseComplete } from "../../domain/exercises";
import type { SessionTimer, TimerCommand } from "../../domain/session-timer";
import { timerExecution, type TimedConfirmationResult, type TimerCommandResult } from "../../apis/session-timing";
import { createSessionTimerEngine } from "../../features/session-timer/engine";
import { ignoreReportedError, repetitionValues, sideLabels, type SessionControls, type SessionSelection } from "./session-controls";
import { SessionEndActions, type SessionAction } from "./SessionEndActions";
import { SessionExerciseDetails, SessionNotes } from "./SessionExerciseDetails";
import { SessionOverview } from "./SessionOverview";
import { markSessionCompletion } from "./session-completion";

type ExerciseChanges = Parameters<typeof workoutSessionApi.updateExerciseRecord>[2];
type TimerOperation = {
  run: (revision: number, replace: boolean) => Promise<TimedConfirmationResult | TimerCommandResult>;
  onConfirmed?: (exercise: SessionExerciseRecord) => void;
};
type Replacement = { operation: TimerOperation; label: string; revision: number };

function timerLabel(timer: SessionTimer, exercises: readonly SessionExerciseRecord[]) {
  const exercise = exercises.find(({ id }) => id === timer.sessionExerciseId);
  const index = exercise?.sets.findIndex(({ id }) => id === timer.setId) ?? -1;
  const label = [timer.kind === "rest" ? "Recupero" : "Countdown di esecuzione", exercise?.exerciseName];
  if (index >= 0) label.push(`serie ${index + 1}`);
  if (timer.kind === "exercise" && timer.side !== "single") label.push(sideLabels[timer.side].toLowerCase());
  return label.filter(Boolean).join(" · ");
}

const menuItem = "flex min-h-11 cursor-pointer items-center gap-3 rounded-control px-3 text-sm outline-none data-highlighted:bg-surface-elevated";

export function WorkoutSession() {
  const { sessionId } = useParams();
  return <SessionExecution key={sessionId} sessionId={sessionId} />;
}

function SessionExecution({ sessionId }: { sessionId?: string }) {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const [session, setSession] = useState<WorkoutSessionModel>();
  const [exercises, setExercises] = useState<SessionExerciseRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [position, setPosition] = useState({ index: 0, direction: 0 });
  const [selectedSets, setSelectedSets] = useState<Record<string, SessionSelection>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [overview, setOverview] = useState(false);
  const [action, setAction] = useState<SessionAction | null>(null);
  const [ending, setEnding] = useState(false);
  const endingRef = useRef(false);
  const [replacement, setReplacement] = useState<Replacement>();
  const [replacing, setReplacing] = useState(false);
  const [replaceError, setReplaceError] = useState<string>();
  const [endTimer, setEndTimer] = useState<string>();
  const engine = useMemo(() => sessionId ? createSessionTimerEngine(sessionId) : null, [sessionId]);
  const scroller = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ x: number; y: number; id: number } | null>(null);
  const savedExercises = useRef<SessionExerciseRecord[]>([]);
  const queue = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (!sessionId) throw new Error("Sessione non valida.");
        const [result, rows, preferences] = await Promise.all([
          workoutSessionApi.getById(sessionId),
          workoutSessionApi.getExerciseRecords(sessionId),
          db.appSettings.get("app"),
        ]);
        if (!active) return;
        if (!result) throw new Error("Sessione non trovata.");
        if (result.status === "completed") {
          navigate(`/sessions/${sessionId}/summary`, { replace: true });
          return;
        }
        savedExercises.current = rows;
        setSession(result);
        setExercises(rows);
        setSettings(preferences ?? DEFAULT_SETTINGS);
        setPosition({ index: Math.max(0, rows.findIndex(({ id }) => id === result.lastSessionExerciseId)), direction: 0 });
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : "Impossibile caricare la sessione.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [sessionId, navigate]);

  const { index, direction } = position;
  const current = exercises[index];
  const currentId = current?.id;
  useLayoutEffect(() => {
    if (currentId) scroller.current?.scrollTo({ top: 0, behavior: "instant" });
  }, [currentId]);
  const editable = session?.status === "in_progress";
  const progress = getSessionProgress(exercises);
  const { completedSets: completed, totalSets: total } = progress;

  function enqueue(operation: () => Promise<void>): Promise<void> {
    if (endingRef.current) return Promise.reject(new Error("La sessione sta terminando."));
    setError(null);
    const task = queue.current.then(operation);
    queue.current = task.catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : "Impossibile salvare le modifiche alla sessione. Riprova.");
    });
    return task;
  }

  function applyRecord(record: SessionExerciseRecord) {
    savedExercises.current = savedExercises.current.map((item) => item.id === record.id ? record : item);
    setExercises(savedExercises.current);
  }

  function flushEditor() {
    const field = document.activeElement;
    if (scroller.current?.contains(field) && (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) field.blur();
  }

  function updateExercise(changes: (exercise: SessionExerciseRecord) => ExerciseChanges) {
    if (!sessionId || !current || !editable) return;
    const target = current.id;
    ignoreReportedError(enqueue(async () => {
      const previous = savedExercises.current.find(({ id }) => id === target);
      if (previous) applyRecord(await workoutSessionApi.updateExerciseRecord(sessionId, target, changes(previous)));
    }));
  }

  async function applyTimerOperation(operation: TimerOperation, expectedRevision?: number, replace = false) {
    if (!sessionId || !engine) throw new Error("Sessione non disponibile.");
    const restored = expectedRevision === undefined ? await engine.restore() : undefined;
    const revision = expectedRevision ?? (restored && "state" in restored ? restored.state.revision : undefined);
    if (revision === undefined) throw new Error("Timer non disponibile. Riprova.");
    const outcome = await operation.run(revision, replace);
    if (outcome.type === "conflict") {
      if (!replace && outcome.reason === "replacement" && outcome.state.timer) {
        setReplacement({ operation, revision: outcome.state.revision, label: timerLabel(outcome.state.timer, savedExercises.current) });
        setReplaceError(undefined);
        return;
      }
      throw new Error("Il timer è cambiato. Riprova dal timer attuale.");
    }
    if (outcome.type === "invalid" || outcome.type === "unavailable") throw new Error("Operazione sul timer non disponibile.");
    if ("exercise" in outcome) {
      applyRecord(outcome.exercise);
      if (outcome.type === "confirmed") operation.onConfirmed?.(outcome.exercise);
    } else if (outcome.type === "applied" && (outcome.event === "started" || outcome.event === "reset")) {
      const owner = outcome.state.timer;
      if (owner?.kind === "exercise") {
        const record = await workoutSessionApi.getExerciseRecord(sessionId, owner.sessionExerciseId);
        if (record) applyRecord(record);
      }
    }
  }

  function timerCommand(revision: number, command: TimerCommand) {
    if (!engine) return;
    flushEditor();
    ignoreReportedError(enqueue(() => applyTimerOperation({
      run: (expected, replace) => engine.dispatch(expected, command.kind === "start" ? { ...command, replace } : command),
    }, revision)));
  }

  async function confirmReplacement() {
    if (!replacement || replacing) return;
    setReplacing(true);
    setReplaceError(undefined);
    try {
      await enqueue(() => applyTimerOperation(replacement.operation, replacement.revision, true));
      setReplacement(undefined);
    } catch (reason) {
      setReplaceError(reason instanceof Error ? reason.message : "Impossibile sostituire il timer.");
    } finally {
      setReplacing(false);
    }
  }

  const controls: SessionControls = {
    change: (address, change) => enqueue(async () => {
      if (!sessionId || !editable) return;
      const previous = savedExercises.current.find(({ id }) => id === address.sessionExerciseId);
      const execution = timerExecution(previous, address);
      if (!execution) return;
      const next = typeof change === "function" ? change(execution) : change;
      applyRecord(await workoutSessionApi.updateExecution(sessionId, address.sessionExerciseId, address.setId, address.side, next, {
        allowTimerInvalidation: false,
      }));
    }),
    confirm: (address, onConfirmed) => {
      if (!engine || !editable) return;
      flushEditor();
      ignoreReportedError(enqueue(() => applyTimerOperation({
        run: (revision, replace) => engine.confirm(revision, address, { replace }), onConfirmed,
      })));
    },
    timer: timerCommand,
    add: (exerciseId) => ignoreReportedError(enqueue(async () => {
      if (!sessionId || !editable) return;
      const previous = savedExercises.current.find(({ id }) => id === exerciseId);
      if (!previous) return;
      const execution = previous.sets.at(-1)?.executions[0];
      const reps = previous.trackingMode === "reps" || previous.trackingMode === "reps_weight";
      const target = execution && reps ? repetitionValues(execution)
        : execution?.sessionTarget.source === "selected" ? execution.sessionTarget.target
          : createDefaultSetTarget(previous.trackingMode, settings.defaultReps);
      applyRecord(await workoutSessionApi.addSet(sessionId, exerciseId, target));
    })),
    remove: (exerciseId, setId) => enqueue(async () => {
      if (sessionId && editable) applyRecord(await workoutSessionApi.removeSet(sessionId, exerciseId, setId));
    }),
  };

  function goTo(next: number) {
    if (!sessionId || !editable || endingRef.current || next === index || !exercises[next]) return;
    const target = exercises[next].id;
    flushEditor();
    setPosition({ index: next, direction: next > index ? 1 : -1 });
    ignoreReportedError(enqueue(() => workoutSessionApi.setLastExercise(sessionId, target)));
  }

  function startSwipe(event: TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    const interactive = event.target instanceof Element && event.target.closest("button, input, textarea, a, summary, video, iframe, select, [contenteditable], [data-session-no-swipe]");
    gesture.current = event.touches.length === 1 && touch.clientX > 24 && touch.clientX < window.innerWidth - 24 && !interactive
      ? { x: touch.clientX, y: touch.clientY, id: touch.identifier }
      : null;
  }

  function endSwipe(event: TouchEvent<HTMLDivElement>) {
    const start = gesture.current;
    gesture.current = null;
    if (!start) return;
    const end = Array.from(event.changedTouches).find(({ identifier }) => identifier === start.id);
    if (!end) return;
    const dx = end.clientX - start.x;
    const dy = end.clientY - start.y;
    if (Math.abs(dx) >= 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) goTo(index + (dx < 0 ? 1 : -1));
  }

  async function finish() {
    if (!sessionId || !editable || !action || endingRef.current) return;
    endingRef.current = true;
    setEnding(true);
    setActionError(null);
    try {
      await queue.current;
      if (action === "complete") {
        await workoutSessionApi.complete(sessionId);
        markSessionCompletion(sessionId);
      } else {
        await workoutSessionApi.cancel(sessionId);
      }
      navigate(action === "complete" ? `/sessions/${sessionId}/summary` : "/", { replace: true });
    } catch {
      setActionError(action === "complete" ? "Impossibile terminare l’allenamento. Riprova." : "Impossibile annullare l’allenamento. Riprova.");
    } finally {
      endingRef.current = false;
      setEnding(false);
    }
  }

  function requestEnd(next: SessionAction) {
    flushEditor();
    setOverview(false);
    setActionError(null);
    void queue.current.then(async () => {
      try {
        const state = sessionId ? await workoutSessionApi.getTimerState(sessionId) : undefined;
        const timer = state?.timer;
        setEndTimer(timer && (timer.kind === "exercise" || timer.status !== "finished") ? timerLabel(timer, savedExercises.current) : undefined);
        setAction(next);
      } catch {
        setError("Impossibile verificare il timer della sessione. Riprova.");
      }
    });
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <AppHeader title={session?.workoutName ?? "Allenamento in corso"} backTo="/" actions={editable && (
        <div className="flex items-center">
          <Button variant="ghost" className="size-11" aria-haspopup="dialog" aria-label="Riepilogo esercizi" onClick={() => setOverview(true)}>
            <ListChecks size={21} aria-hidden="true" />
          </Button>
          <Menu.Root>
            <Menu.Trigger asChild>
              <Button variant="ghost" className="size-11 text-text-primary!" aria-label="Azioni allenamento">
                <EllipsisVertical size={21} aria-hidden="true" />
              </Button>
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Content align="end" sideOffset={4} className="z-70 rounded-card border border-border-subtle bg-surface p-1">
                <Menu.Item className={menuItem} onSelect={() => requestEnd("complete")}><CheckCircle2 size={18} /> Termina allenamento</Menu.Item>
                <Menu.Item className={`${menuItem} text-danger`} onSelect={() => requestEnd("cancel")}><XCircle size={18} /> Annulla allenamento</Menu.Item>
              </Menu.Content>
            </Menu.Portal>
          </Menu.Root>
        </div>
      )} />
      {loading && <p role="status" className="m-auto text-sm text-text-secondary">Caricamento…</p>}
      {error && <p role="alert" className="px-4 pb-2 text-sm text-danger">{error}</p>}
      {!loading && !error && !current && <EmptyState icon={<Dumbbell aria-hidden="true" />} title="Nessun esercizio disponibile"
        description="Questa sessione non contiene esercizi da completare." />}
      {current && session && (
        <>
          <div className="shrink-0 space-y-2 px-4 pb-4">
            <div className="flex justify-between gap-2 text-xs text-text-secondary">
              <span>Esercizio {index + 1} di {exercises.length}</span><span>{completed}/{total} serie</span>
            </div>
            <div className="flex gap-1" aria-hidden="true">
              {exercises.map((exercise, i) => (
                <span key={exercise.id} className={`h-1 min-w-0 flex-1 rounded-full ${isExerciseComplete(exercise) ? "bg-primary" : i === index ? "bg-primary/45" : "bg-surface-elevated"} ${i === index ? "ring-1 ring-primary/60" : ""}`} />
              ))}
            </div>
          </div>
          <div ref={scroller} data-form-scroll className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain [touch-action:pan-y_pinch-zoom]"
            onTouchStart={startSwipe} onTouchEnd={endSwipe} onTouchCancel={() => { gesture.current = null; }}>
            <motion.div key={current.id} initial={reducedMotion || !direction ? false : { x: direction > 0 ? "100%" : "-100%" }}
              animate={{ x: 0 }} transition={{ duration: reducedMotion ? 0 : 0.25, ease: "easeOut" }}
              className="min-w-0 space-y-3 px-4 pt-1 pb-4">
              <SessionExerciseDetails exercise={current} />
              <div className="relative pl-6">
                <Timer size={17} aria-hidden="true" className="pointer-events-none absolute bottom-3 left-0 text-text-secondary" />
                <NumericStepper variant="inline" label="Recupero tra serie" unit="s" value={current.restSeconds} disabled={!editable || ending}
                  onCommit={(value) => { if (value !== null) updateExercise(() => ({ restSeconds: value })); }}
                  onMinus={() => updateExercise((exercise) => ({ restSeconds: Math.max(0, exercise.restSeconds - settings.restIncrementSeconds) }))}
                  onPlus={() => updateExercise((exercise) => ({ restSeconds: exercise.restSeconds + settings.restIncrementSeconds }))} />
              </div>
              <SessionPerformance exercise={current} settings={settings} controls={controls} disabled={!editable || ending}
                selection={selectedSets[current.id]} onSelect={(next, previous) => {
                  if (!previous) flushEditor();
                  setSelectedSets((selections) => {
                    const latest = selections[current.id];
                    if (latest && previous && (latest.setId !== previous.setId || latest.side !== previous.side)) return selections;
                    return { ...selections, [current.id]: next };
                  });
                }} />
              <SessionNotes notes={current.sessionNotes} disabled={!editable || ending}
                onSave={(value) => updateExercise(() => ({ sessionNotes: value || undefined }))} />
            </motion.div>
          </div>
          <footer data-form-footer className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-t border-border-subtle/60 bg-app-bg px-4 pt-2 pb-[max(--spacing(3),env(safe-area-inset-bottom),var(--app-viewport-overhang))]">
            {editable && <SessionRestTimer sessionId={session.id} exercises={exercises} currentId={current.id} disabled={ending} command={timerCommand} />}
            <Button variant="ghost" className="size-11 justify-self-start border! border-border-subtle! bg-surface! text-text-primary! disabled:opacity-40" aria-label="Precedente"
              disabled={!editable || ending || index === 0} onClick={() => goTo(index - 1)}><ChevronLeft size={20} /></Button>
            <div data-session-position className="text-center text-xs text-text-secondary" aria-label={`Esercizio ${index + 1} di ${exercises.length}`}>
              {index + 1} di {exercises.length}
            </div>
            <Button variant="primary" className="size-11 justify-self-end p-0! disabled:opacity-40" disabled={!editable || ending}
              aria-label={index === exercises.length - 1 ? "Riepilogo" : "Successivo"}
              onClick={() => index === exercises.length - 1 ? setOverview(true) : goTo(index + 1)}>
              <ChevronRight size={20} aria-hidden="true" />
            </Button>
          </footer>
        </>
      )}
      {session && <SessionOverview open={overview} onClose={() => setOverview(false)} name={session.workoutName}
        exercises={exercises} currentIndex={index} progress={progress}
        onSelect={(next) => { setOverview(false); goTo(next); }} onFinish={() => requestEnd("complete")} />}
      <SessionEndActions action={action} remaining={total - completed} totalSets={total} busy={ending} error={actionError} timer={endTimer}
        onClose={() => setAction(null)} onConfirm={() => void finish()} />
      <ConfirmationSheet open={Boolean(replacement)} variant="warning" icon={Timer}
        title="Sostituire il timer?" description={`Interromperai questo timer. ${replacement?.label ?? ""}`}
        confirmLabel="Sostituisci timer" cancelLabel="Mantieni timer" busy={replacing} error={replaceError}
        onCancel={() => setReplacement(undefined)} onConfirm={confirmReplacement} />
    </section>
  );
}
