import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Search, Trash2 } from "lucide-react";
import { ConfirmationSheet } from "../../components/shared/ConfirmationSheet";
import { EmptyState } from "../../components/shared/EmptyState";
import { ExerciseCard } from "../../components/shared/ExerciseCard";
import { planPrimaryClass } from "../../components/shared/workout-plan-styles";
import { exerciseApi, matchesExerciseFilters } from "../../apis/exercise";
import { exerciseConfigurationApi } from "../../apis/exercise-configuration";
import { DEFAULT_SETTINGS, settingsApi } from "../../apis/settings";
import { workoutApi } from "../../apis/workout";
import type { AppSettings, Exercise } from "../../db";
import { ExerciseConfigurationCard } from "../../features/workout-plan-wizard/ExerciseConfigurationCard";
import { configurationDraft, draftExercise, type DraftExercise } from "../../features/workout-plan-wizard/draft";

export function CreateEditWorkoutExercise() {
  const { planId, workoutId, configurationId } = useParams();
  return <WorkoutExerciseForm key={`${planId}/${workoutId}/${configurationId ?? "new"}`}
    planId={planId} workoutId={workoutId} configurationId={configurationId} />;
}

function WorkoutExerciseForm({ planId, workoutId, configurationId }: {
  planId?: string;
  workoutId?: string;
  configurationId?: string;
}) {
  const navigate = useNavigate();
  const workoutUrl = `/workout-plans/${planId}/workouts/${workoutId}`;
  const [loaded, setLoaded] = useState<{ settings: AppSettings; available: Exercise[] }>();
  const [draft, setDraft] = useState<DraftExercise>();
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState<"save" | "delete">();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        if (!planId || !workoutId) throw new Error("Allenamento non valido.");
        const [workout, configurations, savedSettings] = await Promise.all([
          workoutApi.getById(workoutId),
          exerciseConfigurationApi.getRecordsForWorkout(workoutId),
          settingsApi.get(),
        ]);
        if (!workout || workout.planId !== planId) throw new Error("Allenamento non trovato.");
        const settings = savedSettings ?? DEFAULT_SETTINGS;
        if (configurationId) {
          const record = configurations.find(({ id }) => id === configurationId);
          if (!record) throw new Error("Configurazione non trovata.");
          const exercise = await exerciseApi.getById(record.exerciseId);
          if (!exercise) throw new Error("Esercizio non trovato nel catalogo.");
          if (cancelled) return;
          setDraft(draftExercise(exercise, settings, record));
          setLoaded({ settings, available: [] });
        } else {
          const used = new Set(configurations.map(({ exerciseId }) => exerciseId));
          const catalog = await exerciseApi.getAll();
          if (!cancelled) setLoaded({ settings, available: catalog.filter(({ id, isArchived }) => !isArchived && !used.has(id)) });
        }
      } catch (reason) {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "Impossibile caricare i dati.");
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [configurationId, planId, workoutId]);

  async function save() {
    if (!workoutId || !draft || busy) return;
    setBusy("save");
    setError(undefined);
    try {
      const input = configurationDraft(draft);
      if (configurationId) await exerciseConfigurationApi.updateRecord(configurationId, { profile: draft.profile, notes: input.notes });
      else await exerciseConfigurationApi.createRecord({ ...input, workoutId });
      await navigate(workoutUrl, { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Impossibile salvare l’esercizio.");
    } finally {
      setBusy(undefined);
    }
  }

  async function remove() {
    if (!configurationId || busy) return;
    setBusy("delete");
    setError(undefined);
    try {
      await exerciseConfigurationApi.remove(configurationId);
      await navigate(workoutUrl, { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Impossibile rimuovere l’esercizio.");
    } finally {
      setBusy(undefined);
    }
  }

  if (!loaded) return <p role={error ? "alert" : "status"} className={`px-4 py-6 ${error ? "text-danger" : "text-text-secondary"}`}>
    {error ?? "Caricamento…"}
  </p>;

  const results = loaded.available.filter(matchesExerciseFilters({ search }));
  return (
    <div data-form-footer-space className="mx-auto w-full min-w-0 space-y-3 px-4 pb-36 text-text-primary">
      <div inert={Boolean(busy)} className="space-y-3">
        {!configurationId && <section className="space-y-3">
          <label htmlFor="exercise-search" className="block text-sm font-medium">Cerca esercizio</label>
          <div className="flex items-center gap-3 rounded-control border border-border-subtle bg-surface px-3 focus-within:border-primary">
            <Search size={18} aria-hidden="true" className="shrink-0 text-text-secondary" />
            <input id="exercise-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)}
              placeholder="Nome esercizio…" className="min-h-11 min-w-0 flex-1 bg-transparent text-sm outline-none" />
          </div>
          <div className="max-h-64 space-y-2 overflow-y-auto">
            {results.length === 0 ? <EmptyState layout="inline" icon={<Search aria-hidden="true" />} title="Nessun risultato"
              description="Modifica la ricerca o aggiungi un esercizio al catalogo." />
              : results.map((exercise) => <ExerciseCard key={exercise.id} exercise={exercise} selected={draft?.exercise.id === exercise.id}
                onSelect={() => { if (draft?.exercise.id !== exercise.id) setDraft(draftExercise(exercise, loaded.settings)); }} />)}
          </div>
        </section>}
        {draft && <ExerciseConfigurationCard key={draft.exercise.id} item={draft} settings={loaded.settings} onChange={setDraft}
          onRemove={configurationId ? () => { setError(undefined); setConfirmDelete(true); } : undefined} />}
      </div>

      {error && !confirmDelete && <p role="alert" className="text-sm text-danger">{error}</p>}
      {draft && <section data-form-footer>
        <button type="button" className={planPrimaryClass} disabled={Boolean(busy)}
          onPointerDown={() => { if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur(); }}
          onClick={() => void save()}>
          {busy === "save" ? "Salvataggio…" : configurationId ? "Salva modifiche" : "Aggiungi all’allenamento"}
        </button>
      </section>}
      <ConfirmationSheet open={confirmDelete} variant="destructive" icon={Trash2}
        title="Rimuovere l’esercizio dall’allenamento?"
        description="La configurazione di questo esercizio verrà rimossa dall’allenamento."
        confirmLabel="Rimuovi dall’allenamento" confirmBusyLabel="Rimozione…" cancelLabel="Annulla"
        busy={busy === "delete"} error={error} onCancel={() => setConfirmDelete(false)} onConfirm={remove} />
    </div>
  );
}
