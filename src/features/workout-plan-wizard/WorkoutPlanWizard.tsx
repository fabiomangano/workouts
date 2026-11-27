import { useEffect, useRef, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { Pencil, TriangleAlert } from "lucide-react";
import { Link, useBlocker, useLocation, useNavigate } from "react-router-dom";
import { FormViewport } from "../../components/layout/FormViewport";
import { AppHeader } from "../../components/layout/AppHeader";
import { DEFAULT_SETTINGS, settingsApi } from "../../apis/settings";
import { suggestPlanName, workoutPlanApi } from "../../apis/workout-plan";
import { workoutApi } from "../../apis/workout";
import type { AppSettings, Exercise, WorkoutPlan } from "../../db";
import type { Duration, WorkoutPlanGoal } from "../../constants/workout-plan";
import { ActivationSheet } from "../../components/shared/ActivationSheet";
import { Button } from "../../components/shared/Button";
import { ConfirmationSheet } from "../../components/shared/ConfirmationSheet";
import { planPrimaryClass } from "../../components/shared/workout-plan-styles";
import { PlanDetailsStep, WorkoutDetailsStep } from "./DetailsSteps";
import { ExerciseEditorHeading, ExerciseRemovalNotice } from "./ExerciseEditorControls";
import { ExerciseSelectionStep } from "./ExerciseSelectionStep";
import { ExerciseConfigurationStep } from "./ExerciseConfigurationStep";
import { PlanSummaryStep } from "./PlanSummaryStep";
import { toggleExercise, workoutName, type DraftExercise, type DraftWorkout } from "./draft";

type Step = "plan" | "workout" | "selection" | "configuration" | "summary";

const defaultGoal: WorkoutPlanGoal = "hypertrophy";

const titles: Record<Step, string> = {
  plan: "Nuova scheda",
  workout: "Nuovo allenamento",
  selection: "Seleziona esercizi",
  configuration: "Configura esercizi",
  summary: "Riepilogo scheda",
};

function nextWorkout(workouts: DraftWorkout[]): DraftWorkout {
  const names = new Set(workouts.map((item) => workoutName(item).toLowerCase()));
  let number = workouts.length + 1;
  while (names.has(`allenamento ${number}`)) number++;
  const suggestedName = `Allenamento ${number}`;
  const weekdays = workouts.some((workout) => workout.weekdays.includes(1)) ? [] : [1];
  return { id: uuidv4(), name: suggestedName, suggestedName, weekdays, exercises: [] };
}

export default function WorkoutPlanWizard() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const returnTo: unknown = state?.returnTo;
  const origin = typeof returnTo === "string" && returnTo.startsWith("/") &&
    !returnTo.startsWith("//") && !returnTo.includes("\\") &&
    !/^\/workout-plans\/new(?:[/?#]|$)/i.test(returnTo)
    ? returnTo
    : "/workout-plans";
  const [reordering, setReordering] = useState(false);
  const [removedExercise, setRemovedExercise] = useState<{ item: DraftExercise; index: number }>();
  const [step, setStep] = useState<Step>("plan");
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [suggestedName, setSuggestedName] = useState("");
  const [name, setName] = useState("");
  const [goal, setGoal] = useState<WorkoutPlanGoal | null>(defaultGoal);
  const [duration, setDuration] = useState<Duration>(8);
  const [custom, setCustom] = useState("");
  const [workouts, setWorkouts] = useState<DraftWorkout[]>([]);
  const [working, setWorking] = useState<Record<string, DraftWorkout>>({});
  const [currentId, setCurrentId] = useState<string>();
  const [planFromSummary, setPlanFromSummary] = useState(false);
  const [workoutReturnStep, setWorkoutReturnStep] = useState<"plan" | "summary">("plan");
  const [editingFromSummary, setEditingFromSummary] = useState(false);
  const [selectionReturnStep, setSelectionReturnStep] = useState<"workout" | "configuration">("workout");
  const [savedPlan, setSavedPlan] = useState<WorkoutPlan>();
  const [showActivation, setShowActivation] = useState(false);
  const [activationCheck, setActivationCheck] = useState<{ name?: string; error?: string }>();
  const [activationError, setActivationError] = useState<string | null>(null);
  const [activating, setActivating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const [loadError, setLoadError] = useState<string>();
  const [loadAttempt, setLoadAttempt] = useState(0);
  const savingRef = useRef(false);
  const lastBlock = useRef<ReturnType<typeof useBlocker>>(undefined);
  const content = useRef<HTMLElement>(null);
  const previousStep = useRef<Step>("plan");
  const summaryScrollTop = useRef(0);
  const exerciseCache = useRef(new Map<string, DraftExercise[]>());
  const current = currentId ? working[currentId] : undefined;
  const daysAssigned = workouts.filter((workout) => workout.id !== currentId).flatMap((workout) => workout.weekdays);
  const durationWeeks = duration === "custom" ? Number(custom) : duration;
  const dirty = name !== suggestedName || goal !== defaultGoal || duration !== 8 || workouts.length > 0 ||
    Object.values(working).some((workout) => workout.name !== workout.suggestedName ||
      workout.weekdays.length !== 1 || workout.weekdays[0] !== 1 || workout.exercises.length > 0);

  const blocker = useBlocker(() => savingRef.current || (!savedPlan && dirty));

  useEffect(() => {
    if (blocker.state !== "blocked" || lastBlock.current === blocker) return;
    lastBlock.current = blocker;
    if (savingRef.current) {
      blocker.reset();
    }
  }, [blocker]);

  useEffect(() => {
    let disposed = false;
    void Promise.all([workoutPlanApi.getAll(), settingsApi.get()]).then(([plans, stored]) => {
      if (disposed) return;
      const suggested = suggestPlanName(plans);
      setSuggestedName(suggested);
      setName(suggested);
      setSettings(stored ?? DEFAULT_SETTINGS);
    }).catch(() => {
      if (!disposed) setLoadError("Impossibile caricare i dati per la nuova scheda.");
    });
    return () => { disposed = true; };
  }, [loadAttempt]);

  useEffect(() => {
    const previous = previousStep.current;
    if (previous === step) return;
    const page = content.current;
    const scroller = page?.querySelector<HTMLElement>("[data-form-scroll]") ?? page;
    const nextScroll = step === "summary" && previous === "configuration" && editingFromSummary ? summaryScrollTop.current : 0;
    scroller?.scrollTo(0, nextScroll);
    previousStep.current = step;
    content.current?.focus({ preventScroll: true });
  }, [step, editingFromSummary]);

  useEffect(() => {
    if (!showActivation) return;
    let disposed = false;
    void workoutPlanApi.getActive().then((active) => {
      if (!disposed) setActivationCheck({ name: active?.name });
    }).catch(() => {
      if (!disposed) setActivationCheck({ error: "Impossibile verificare la scheda corrente." });
    });
    return () => { disposed = true; };
  }, [showActivation]);

  function go(next: Step) {
    setReordering(false);
    setRemovedExercise(undefined);
    setError(undefined);
    setStep(next);
  }

  function openWorkout(workout: DraftWorkout, returnStep: "plan" | "summary") {
    setWorking((existing) => existing[workout.id] ? existing : { ...existing, [workout.id]: workout });
    setCurrentId(workout.id);
    setWorkoutReturnStep(returnStep);
    setEditingFromSummary(false);
    setSelectionReturnStep("workout");
    go("workout");
  }

  function openNewWorkout(returnStep: "plan" | "summary") {
    const pending = Object.values(working).find((workout) => !workouts.some(({ id }) => id === workout.id));
    openWorkout(pending ?? nextWorkout(workouts), returnStep);
  }

  async function openWorkoutConfiguration(id: string) {
    const order = workouts.findIndex((item) => item.id === id);
    const workout = workouts[order];
    if (!workout) return;

    if (savedPlan) {
      setError(undefined);
      try {
        const savedWorkouts = await workoutApi.getByPlanId(savedPlan.id);
        const savedWorkout = savedWorkouts.find((item) => item.order === order && item.createdAt === savedPlan.createdAt);
        if (!savedWorkout) throw new Error("Allenamento non trovato.");
        await navigate(`/workout-plans/${savedPlan.id}/workouts/${savedWorkout.id}/configure`);
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : "Impossibile aprire l’allenamento.");
      }
      return;
    }

    if (!working[id]) setWorking((existing) => ({ ...existing, [id]: workout }));
    summaryScrollTop.current = content.current?.scrollTop ?? 0;
    setCurrentId(id);
    setEditingFromSummary(true);
    go("configuration");
  }

  function updateWorkout(changes: Partial<DraftWorkout>) {
    if (!current) return;
    setWorking((existing) => ({ ...existing, [current.id]: { ...existing[current.id], ...changes } }));
  }

  function updateExercises(exercises: DraftExercise[]) {
    if (!current) return;
    const previous = exerciseCache.current.get(current.id) ?? [];
    const latest = new Map([...previous, ...current.exercises, ...exercises].map((item) => [item.exercise.id, item]));
    exerciseCache.current.set(current.id, [...latest.values()]);
    updateWorkout({ exercises });
  }

  function removeExercise(index: number) {
    const item = current?.exercises[index];
    if (!current || !item || reordering) return;
    setRemovedExercise({ item, index });
    updateExercises(current.exercises.filter((_, position) => position !== index));
  }

  function undoRemoveExercise() {
    if (!current || !removedExercise || reordering) return;
    const restored = [...current.exercises];
    restored.splice(removedExercise.index, 0, removedExercise.item);
    updateExercises(restored);
    setRemovedExercise(undefined);
  }

  function selectExercise(exercise: Exercise) {
    if (current) updateExercises(toggleExercise(current.exercises, exercise, settings, exerciseCache.current.get(current.id)));
  }

  function removeWorkout(id: string) {
    setWorkouts((existing) => existing.filter((workout) => workout.id !== id));
    setWorking((existing) => {
      const next = { ...existing };
      delete next[id];
      return next;
    });
    exerciseCache.current.delete(id);
  }

  function back() {
    switch (step) {
      case "workout": go(editingFromSummary ? "configuration" : workoutReturnStep); break;
      case "selection": go(selectionReturnStep); break;
      case "configuration":
        if (!editingFromSummary) setSelectionReturnStep("workout");
        go(editingFromSummary ? "summary" : "selection");
        break;
      case "summary": {
        const last = workouts.at(-1);
        if (last) {
          setCurrentId(last.id);
          setWorkoutReturnStep("plan");
          setEditingFromSummary(false);
          go("configuration");
        } else {
          setPlanFromSummary(false);
          go("plan");
        }
        break;
      }
    }
  }

  async function save() {
    if (savingRef.current || savedPlan) return;
    savingRef.current = true;
    setSaving(true);
    setError(undefined);
    try {
      const plan = await workoutPlanApi.createWithWorkouts({
        name: name.trim() || suggestedName, suggestedName, durationWeeks, goal,
        workouts: workouts.map((workout) => ({
          name: workoutName(workout),
          weekdays: workout.weekdays,
          exercises: workout.exercises.map(({ exercise, notes, restSeconds, sets }) => ({
            exerciseId: exercise.id, notes: notes.trim() || undefined, restSeconds, sets,
          })),
        })),
      });
      setSavedPlan(plan);
      setShowActivation(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Impossibile salvare la scheda.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function activateSavedPlan() {
    if (!savedPlan || savingRef.current) return;
    savingRef.current = true;
    setActivating(true);
    setActivationError(null);
    try {
      await workoutPlanApi.activate(savedPlan.id);
      setSavedPlan({ ...savedPlan, isActive: true });
      setShowActivation(false);
    } catch (reason) {
      setActivationError(reason instanceof Error ? reason.message : "Impossibile attivare la scheda.");
    } finally {
      savingRef.current = false;
      setActivating(false);
    }
  }

  function continueStep() {
    if (step === "plan") {
      if (durationWeeks !== null && (!Number.isSafeInteger(durationWeeks) || durationWeeks <= 0)) {
        setError("Inserisci un numero intero positivo di settimane.");
      } else if (planFromSummary) {
        setPlanFromSummary(false);
        go("summary");
      } else {
        if (current) openWorkout(current, "plan");
        else openNewWorkout("plan");
      }
    } else if (step === "workout") {
      setSelectionReturnStep("workout");
      go(editingFromSummary ? "configuration" : "selection");
    } else if (step === "selection") {
      if (current?.exercises.length) go("configuration");
    } else if (step === "configuration" && !reordering && current?.exercises.length) {
      setWorkouts((items) => items.some(({ id }) => id === current.id)
        ? items.map((item) => item.id === current.id ? current : item)
        : [...items, current]);
      go("summary");
    } else if (step === "summary") {
      void save();
    }
  }

  const selected = current?.exercises.length ?? 0;
  const isSelecting = step === "selection";
  const disabled = !suggestedName || saving || reordering ||
    ((step === "selection" || step === "configuration") && selected === 0) ||
    (step === "summary" && workouts.length === 0);
  const buttonLabel = saving ? "Salvataggio…" : step === "summary" ? "Salva scheda" : step === "configuration" ? "Completa allenamento" : step === "selection" ? "Configura esercizi" : "Continua";

  return (
    <FormViewport className="mx-auto flex h-(--app-viewport-height) w-full max-w-107.5 flex-col bg-app-bg text-text-primary">
      <AppHeader title={step === "workout" && current && workouts.some(({ id }) => id === current.id) ? "Modifica allenamento" : titles[step]}
        closeTo={origin} onBack={step === "plan" || savedPlan ? undefined : back} navigationDisabled={saving} />

      <main ref={content} data-form-scroll={isSelecting ? undefined : ""} inert={saving} tabIndex={-1}
        aria-label={titles[step]}
        className={`min-h-0 flex-1 space-y-3 px-4 pt-2 outline-none ${isSelecting ? "flex flex-col" : "overflow-y-auto overscroll-contain pb-4"}`}>
          {loadError ? (
            <div role="alert" className="space-y-2 text-sm text-danger">
              <p>{loadError}</p>
              <button type="button" className="min-h-11 text-primary" onClick={() => {
                setLoadError(undefined);
                setLoadAttempt((attempt) => attempt + 1);
              }}>Riprova</button>
            </div>
          ) : !suggestedName ? <p role="status" className="text-sm text-text-secondary">Caricamento…</p> : (
            <>
              {step === "plan" && <PlanDetailsStep name={name} suggestedName={suggestedName} duration={duration} custom={custom} goal={goal} onGoal={setGoal}
                onName={setName} onDuration={setDuration} onCustom={setCustom} />}
              {step === "workout" && current && <WorkoutDetailsStep name={current.name} suggestedName={current.suggestedName}
                selected={current.weekdays} assigned={daysAssigned} showFirstWorkoutTip={workouts.length === 0} onName={(name) => updateWorkout({ name })}
                onDay={(day) => updateWorkout({ weekdays: current.weekdays.includes(day) ? current.weekdays.filter((value) => value !== day) : [...current.weekdays, day].sort((a, b) => a - b) })} />}
              {(step === "selection" || step === "configuration") && current && (
                <ExerciseEditorHeading name={workoutName(current)} weekdays={current.weekdays} reordering={reordering}
                  editAction={step === "configuration" && editingFromSummary && !reordering && (
                    <Button variant="header-action" onClick={() => go("workout")} aria-label="Modifica nome e giorni dell’allenamento">
                      <Pencil aria-hidden="true" />
                    </Button>
                  )}
                  onReorder={step === "configuration" && (current.exercises.length > 1 || reordering)
                    ? () => setReordering((value) => !value) : undefined} />
              )}
              {step === "selection" && current && <ExerciseSelectionStep selected={current.exercises.map(({ exercise }) => exercise)} onSelect={selectExercise} />}
              {step === "configuration" && current && <ExerciseConfigurationStep exercises={current.exercises} settings={settings} reordering={reordering} onRemove={removeExercise} onChange={updateExercises} onAdd={() => {
                setSelectionReturnStep("configuration");
                go("selection");
              }} />}
              {step === "summary" && <PlanSummaryStep name={savedPlan?.name ?? (name.trim() || suggestedName)} duration={durationWeeks} goal={goal} workouts={workouts} readOnly={Boolean(savedPlan)} active={savedPlan?.isActive}
                onPlan={() => { setPlanFromSummary(true); go("plan"); }}
                onAdd={() => openNewWorkout("summary")}
                onOpenWorkout={(id) => void openWorkoutConfiguration(id)}
                onRemove={removeWorkout} />}
            </>
          )}
      </main>
      <footer data-form-footer className="shrink-0 bg-app-bg px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom),var(--app-viewport-overhang))]">
        {step === "configuration" && removedExercise && !reordering && (
          <ExerciseRemovalNotice onUndo={undoRemoveExercise} />
        )}
        {error && <p role="alert" className="mb-2 text-sm text-danger">{error}</p>}
        {step === "selection" && <p aria-live="polite" className="mb-2 text-center text-xs text-text-secondary">{selected === 1 ? "1 esercizio selezionato" : `${selected} esercizi selezionati`}</p>}
        {savedPlan ? (
          <Link to="/" replace className={planPrimaryClass}>Torna alla Home</Link>
        ) : <button type="button" disabled={disabled}
          onPointerDown={() => {
            if (step === "configuration" && document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
          }}
          onClick={continueStep}
          className={planPrimaryClass}>
          {buttonLabel}
        </button>}
      </footer>
      {showActivation && savedPlan && (
        <ActivationSheet
          onClose={() => setShowActivation(false)}
          onActivate={() => void activateSavedPlan()}
          busy={activating} activeName={activationCheck?.name}
          canActivate={workouts.some((workout) => workout.weekdays.length > 0)}
          checking={!activationCheck || Boolean(activationCheck.error)}
          error={activationError ?? activationCheck?.error ?? null}
          onFocusReturn={() => content.current?.focus({ preventScroll: true })}
        />
      )}
      <ConfirmationSheet open={blocker.state === "blocked" && !saving} variant="discard" icon={TriangleAlert}
        title="Abbandonare la scheda?"
        description="Hai delle modifiche non salvate. Se esci adesso, perderai la scheda e gli allenamenti che hai configurato."
        safeLabel="Continua a modificare" confirmLabel="Abbandona scheda" cancelLabel="Annulla"
        onCancel={() => { lastBlock.current = undefined; blocker.reset?.(); }}
        onConfirm={() => { lastBlock.current = undefined; blocker.proceed?.(); }} />
    </FormViewport>
  );
}
