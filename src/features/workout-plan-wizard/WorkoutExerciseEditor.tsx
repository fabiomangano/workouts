import { useEffect, useRef, useState } from "react";
import { Copy, Pencil, TriangleAlert } from "lucide-react";
import { useBlocker, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AppHeader } from "../../components/layout/AppHeader";
import { FormViewport } from "../../components/layout/FormViewport";
import { Button } from "../../components/shared/Button";
import { planPrimaryClass } from "../../components/shared/workout-plan-styles";
import { ConfirmationSheet } from "../../components/shared/ConfirmationSheet";
import { exerciseApi } from "../../apis/exercise";
import { exerciseConfigurationApi } from "../../apis/exercise-configuration";
import { DEFAULT_SETTINGS, settingsApi } from "../../apis/settings";
import { workoutApi } from "../../apis/workout";
import type { AppSettings, Exercise, ExerciseConfigurationRecord, Workout } from "../../db";
import { ExerciseConfigurationStep } from "./ExerciseConfigurationStep";
import { ExerciseEditorHeading, ExerciseRemovalNotice } from "./ExerciseEditorControls";
import { ExerciseSelectionStep } from "./ExerciseSelectionStep";
import { configurationDraft, draftExercise, toggleExercise, type DraftExercise } from "./draft";

interface LoadedWorkout {
  workout: Workout;
  settings: AppSettings;
  baseline: ExerciseConfigurationRecord[];
  exercises: DraftExercise[];
}

export default function WorkoutExerciseEditorRoute() {
  const { planId, workoutId } = useParams();
  return <WorkoutExerciseEditor key={`${planId}/${workoutId}`} planId={planId} workoutId={workoutId} />;
}

function WorkoutExerciseEditor({ planId, workoutId }: { planId?: string; workoutId?: string }) {
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const fromHome = search.get("da") === "home";
  const planPath = planId ? `/workout-plans/${planId}` : "/workout-plans";
  const workoutPath = `${planPath}/workouts/${workoutId}`;
  const configurationPath = `${workoutPath}/configure${fromHome ? "?da=home" : ""}`;
  const destination = fromHome ? "/" : planPath;
  const [loaded, setLoaded] = useState<LoadedWorkout>();
  const [draft, setDraft] = useState<DraftExercise[]>();
  const [removed, setRemoved] = useState<{ exercise: DraftExercise; index: number }>();
  const [selecting, setSelecting] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copying, setCopying] = useState(false);
  const [error, setError] = useState<string>();
  const cache = useRef(new Map<string, DraftExercise>());
  const pendingSave = useRef(false);
  const saved = useRef(false);
  const lastBlock = useRef<ReturnType<typeof useBlocker>>(undefined);
  const main = useRef<HTMLElement>(null);
  const exercises = draft ?? loaded?.exercises ?? [];

  const blocker = useBlocker(() => !saved.current && (pendingSave.current || draft !== undefined));
  useEffect(() => {
    if (blocker.state !== "blocked" || lastBlock.current === blocker) return;
    lastBlock.current = blocker;
    if (pendingSave.current) blocker.reset();
    else return;
  }, [blocker]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        if (!workoutId || !planId) throw new Error("Allenamento non valido.");
        const [workout, baseline, settings] = await Promise.all([
          workoutApi.getById(workoutId),
          exerciseConfigurationApi.getRecordsForWorkout(workoutId),
          settingsApi.get(),
        ]);
        if (!workout || workout.planId !== planId) throw new Error("Allenamento non trovato.");
        const catalog = await exerciseApi.getByIds(baseline.map((item) => item.exerciseId));
        const exercises = baseline.map((record, index) => {
          const exercise = catalog[index];
          if (!exercise) throw new Error("Un esercizio dell’allenamento non è più disponibile.");
          return draftExercise(exercise, settings ?? DEFAULT_SETTINGS, record);
        });
        if (!cancelled) setLoaded({ workout, settings: settings ?? DEFAULT_SETTINGS, baseline, exercises });
      } catch (reason) {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "Impossibile caricare l’allenamento.");
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [planId, workoutId]);

  useEffect(() => {
    main.current?.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [selecting]);

  function changeExercises(next: DraftExercise[]) {
    for (const exercise of [...exercises, ...next]) cache.current.set(exercise.exercise.id, exercise);
    setDraft(next);
  }

  function removeExercise(index: number) {
    setRemoved({ exercise: exercises[index], index });
    changeExercises(exercises.filter((_, position) => position !== index));
  }

  function undoRemoval() {
    if (!removed) return;
    const next = [...exercises];
    next.splice(removed.index, 0, removed.exercise);
    changeExercises(next);
    setRemoved(undefined);
  }

  function selectExercise(exercise: Exercise) {
    if (loaded) changeExercises(toggleExercise(exercises, exercise, loaded.settings, [...cache.current.values()]));
  }

  async function save() {
    if (!loaded || pendingSave.current) return;
    pendingSave.current = true;
    setSaving(true);
    setError(undefined);
    try {
      if (draft) {
        await exerciseConfigurationApi.saveWorkoutConfiguration(loaded.workout.id, draft.map(configurationDraft), loaded.baseline);
      }
      saved.current = true;
      await navigate(destination, { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Impossibile salvare l’allenamento.");
    } finally {
      setSaving(false);
      pendingSave.current = false;
    }
  }

  async function copyWorkout() {
    if (!loaded || draft || copying) return;
    setCopying(true);
    setError(undefined);
    try {
      const copy = await workoutApi.duplicate(loaded.workout.id);
      await navigate(`${planPath}/workouts/${copy.id}/configure`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Impossibile duplicare l’allenamento.");
    } finally {
      setCopying(false);
    }
  }

  const title = selecting ? "Seleziona esercizi" : "Configura esercizi";
  return (
    <FormViewport className="mx-auto flex h-(--app-viewport-height) w-full max-w-107.5 flex-col bg-app-bg text-text-primary">
      <AppHeader title={title} closeTo={destination} onBack={() => {
        if (selecting) setSelecting(false);
        else void navigate(destination, { replace: true });
      }} navigationDisabled={saving || copying} />
      <main ref={main} tabIndex={-1} data-form-scroll={selecting ? undefined : ""} inert={saving || copying} aria-label={title}
        className={`min-h-0 flex-1 space-y-3 px-4 pt-2 outline-none ${selecting ? "flex flex-col" : "overflow-y-auto overscroll-contain pb-4"}`}>
        {loaded ? (
          <>
            <ExerciseEditorHeading name={loaded.workout.name} weekdays={loaded.workout.weekdays} reordering={reordering}
              editAction={!selecting && !reordering && (
                <Button variant="header-action" to={`${workoutPath}/edit`} replace
                  state={{ returnTo: configurationPath }}
                  aria-label="Modifica nome e giorni dell’allenamento">
                  <Pencil aria-hidden="true" />
                </Button>
              )}
              onReorder={!selecting && (exercises.length > 1 || reordering) ? () => setReordering(!reordering) : undefined} />
            {selecting ? <ExerciseSelectionStep selected={exercises.map(({ exercise }) => exercise)} onSelect={selectExercise} /> : <>
              <ExerciseConfigurationStep exercises={exercises} settings={loaded.settings} reordering={reordering}
                onChange={changeExercises} onRemove={removeExercise} onAdd={() => {
                  setRemoved(undefined);
                  setSelecting(true);
                }} />
              {!reordering && !draft && <Button variant="header-action" className="mx-auto min-h-11" onClick={() => void copyWorkout()}>
                <Copy aria-hidden="true" />{copying ? "Duplicazione…" : "Duplica allenamento"}
              </Button>}
            </>}
          </>
        ) : !error && <p role="status" className="text-sm text-text-secondary">Caricamento…</p>}
      </main>
      <footer data-form-footer className="shrink-0 bg-app-bg px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom),var(--app-viewport-overhang))]">
        {error && <p role="alert" className="mb-2 text-sm text-danger">{error}</p>}
        {removed && !selecting && !reordering && <ExerciseRemovalNotice onUndo={undoRemoval} />}
        {selecting && <p aria-live="polite" className="mb-2 text-center text-xs text-text-secondary">{exercises.length === 1 ? "1 esercizio selezionato" : `${exercises.length} esercizi selezionati`}</p>}
        <button type="button" className={planPrimaryClass} disabled={!loaded || saving || copying || reordering}
          onPointerDown={() => {
            if (!selecting && document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
          }}
          onClick={() => { if (selecting) setSelecting(false); else void save(); }}>
          {saving ? "Salvataggio…" : selecting ? "Configura esercizi" : "Salva modifiche"}
        </button>
      </footer>
      <ConfirmationSheet open={blocker.state === "blocked" && !saving} variant="discard" icon={TriangleAlert}
        title="Scartare le modifiche?"
        description="Le modifiche alla configurazione dell’allenamento non verranno salvate."
        safeLabel="Continua a modificare" confirmLabel="Scarta modifiche" cancelLabel="Annulla"
        onCancel={() => { lastBlock.current = undefined; blocker.reset?.(); }}
        onConfirm={() => { saved.current = true; lastBlock.current = undefined; blocker.proceed?.(); }} />
    </FormViewport>
  );
}
