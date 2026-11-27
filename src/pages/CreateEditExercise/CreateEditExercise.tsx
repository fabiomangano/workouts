import { FileText, Image as ImageIcon, Info, ListOrdered, RotateCcw, TriangleAlert, Video } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { exerciseApi, type ExerciseChanges } from "../../apis/exercise";
import { Button } from "../../components/shared/Button";
import { planFieldClass } from "../../components/shared/workout-plan-styles";
import { EQUIPMENT_LABELS, EXERCISE_TYPE_OPTIONS, MUSCLE_GROUP_LABELS } from "../../constants";
import type { Exercise } from "../../db";
import { sameExerciseField } from "../../db/exercise-resolution";
import { useCreateExercise } from "../../hooks/useCreateExercise";
import { useUpdateExercise } from "../../hooks/useUpdateExercise";
import { getTikTokVideoId, getYouTubeVideoId, isShortTikTokUrl, isYouTubeShort } from "../../utils/video";
import {
  ExerciseAliasesSheet, ExerciseImageSheet, ExerciseSelectionSheet, ExerciseVideoSheet, SecondaryMusclesSheet, type DraftImage,
} from "./ExerciseFieldSheets";
import { ExerciseChoices, ExerciseFormRow, ExerciseFormSheet } from "./ExerciseFormSheet";
import { ExerciseOverviewEditor, ExerciseTextListEditor } from "./ExerciseFullscreenEditor";
import { useExerciseFormNavigation, type ExercisePanel } from "./useExerciseFormNavigation";

interface ExerciseDraft {
  name: string;
  type: Exercise["type"];
  muscleGroup: string;
  secondaryMuscles: string[];
  equipment: string;
  aliases: string[];
  videoUrl: string;
  image: DraftImage;
  description: string;
  instructions: string[];
  commonMistakes: string[];
}

interface LoadedForm {
  initial: ExerciseDraft;
  draft: ExerciseDraft;
  suggestedName?: string;
  original?: ExerciseDraft;
  hasOverrides?: boolean;
  restoreOriginal?: boolean;
}

const muscleOptions = Object.entries(MUSCLE_GROUP_LABELS).map(([value, label]) => ({ value, label }));
const equipmentOptions = [{ value: "", label: "Nessuna" }, ...Object.entries(EQUIPMENT_LABELS).map(([value, label]) => ({ value, label }))];
const fieldGroupClass = "divide-y divide-border-subtle rounded-card border border-border-subtle bg-surface px-3";

function draftFor(name: string, exercise?: Exercise, image: DraftImage = null): ExerciseDraft {
  return {
    name, image,
    type: exercise?.type ?? "strength",
    muscleGroup: exercise?.muscleGroup ?? "chest",
    secondaryMuscles: exercise?.secondaryMuscles ?? [],
    equipment: exercise?.equipment ?? "",
    aliases: exercise?.aliases ?? [],
    videoUrl: exercise?.videoUrl ?? "",
    description: exercise?.description ?? "",
    instructions: exercise?.instructions ?? [],
    commonMistakes: exercise?.commonMistakes ?? [],
  };
}

function includeStoredChoices(options: typeof muscleOptions, values: string[]) {
  const additional = [...new Set(values)]
    .filter((value) => !options.some((option) => option.value === value))
    .map((value) => ({ value, label: value }));
  return [...options, ...additional];
}

function countLabel(count: number, singular: string, plural: string) {
  return count ? `${count} ${count === 1 ? singular : plural}` : "Aggiungi";
}

function videoLabel(value: string) {
  if (!value) return;
  if (isYouTubeShort(value)) return "YouTube Shorts";
  if (getYouTubeVideoId(value)) return "YouTube";
  if (getTikTokVideoId(value)) return "TikTok";
  return "Link aggiunto";
}

function draftFromExercise(exercise: Exercise): ExerciseDraft {
  return draftFor(exercise.name, exercise, exercise.imageId ? { id: exercise.imageId } : null);
}

function editableFields(draft: ExerciseDraft) {
  return {
    name: draft.name.trim(), type: draft.type, muscleGroup: draft.muscleGroup, equipment: draft.equipment,
    secondaryMuscles: draft.secondaryMuscles.length ? draft.secondaryMuscles : undefined,
    description: draft.description.trim() || undefined,
    instructions: draft.instructions.length ? draft.instructions : undefined,
    commonMistakes: draft.commonMistakes.length ? draft.commonMistakes : undefined,
    aliases: draft.aliases.length ? draft.aliases : undefined,
    videoUrl: draft.videoUrl.trim() || undefined,
  };
}

function builtinChanges(loaded: LoadedForm): ExerciseChanges {
  const { draft, initial, original, restoreOriginal } = loaded;
  const baseline = restoreOriginal && original ? original : initial;
  const before = editableFields(baseline);
  const after = editableFields(draft);
  const patch: ExerciseChanges = { restoreOriginal };
  for (const key of Object.keys(after) as (keyof typeof after)[]) {
    if (!sameExerciseField(before[key], after[key])) Object.assign(patch, { [key]: after[key] });
  }
  if (draft.image && "file" in draft.image) patch.image = draft.image.file;
  if (!draft.image && baseline.image) patch.removeImage = true;
  return patch;
}

async function loadDraft(id?: string, duplicateFrom?: string): Promise<Omit<LoadedForm, "initial">> {
  if (id) {
    const result = await exerciseApi.getForEdit(id);
    if (!result) throw new Error("Esercizio non trovato.");
    return {
      draft: draftFromExercise(result.exercise),
      original: result.original ? draftFromExercise(result.original) : undefined,
      hasOverrides: result.hasOverrides,
    };
  }

  if (duplicateFrom) {
    const { exercise, image } = await exerciseApi.readBuiltinForCopy(duplicateFrom);
    return { draft: draftFor(`${exercise.name} (copia)`, exercise, image ? { file: image } : null) };
  }

  const suggestedName = await exerciseApi.suggestName();
  return { draft: draftFor(suggestedName), suggestedName };
}

export function CreateEditExercise() {
  const { id } = useParams<{ id: string }>();
  const { state } = useLocation();
  const duplicateFrom = !id && typeof state?.duplicateFrom === "string" ? state.duplicateFrom : undefined;
  return <ExerciseForm key={id ? `edit-${id}` : `new-${duplicateFrom ?? ""}`} id={id} duplicateFrom={duplicateFrom} />;
}

function ExerciseForm({ id, duplicateFrom }: { id?: string; duplicateFrom?: string }) {
  const navigate = useNavigate();
  const formRef = useRef<HTMLFormElement>(null);
  const imagePicker = useRef<HTMLInputElement>(null);
  const imageRow = useRef<HTMLButtonElement>(null);
  const videoRow = useRef<HTMLButtonElement>(null);
  const muscleRow = useRef<HTMLButtonElement>(null);
  const savePending = useRef(false);
  const saved = useRef(false);
  const { createExercise, isCreating, error } = useCreateExercise();
  const { updateExercise, isUpdating, error: updateError } = useUpdateExercise();
  const [loaded, setLoaded] = useState<LoadedForm>();
  const [loadError, setLoadError] = useState<string>();
  const [validationError, setValidationError] = useState<string>();
  const draft = loaded?.draft;
  const saving = isCreating || isUpdating;
  const dirty = Boolean(loaded && (loaded.restoreOriginal || loaded.draft.image !== loaded.initial.image
    || JSON.stringify(loaded.draft) !== JSON.stringify(loaded.initial)));
  const { active, openPanel, closePanel, setPanelDirty } = useExerciseFormNavigation({
    form: formRef, dirty, saving: savePending, saved,
  });

  useEffect(() => {
    let subscribed = true;
    void loadDraft(id, duplicateFrom).then((result) => {
      if (subscribed) setLoaded({ ...result, initial: result.draft });
    }).catch((reason: unknown) => {
      if (subscribed) setLoadError(reason instanceof Error ? reason.message : "Impossibile caricare il modulo dell’esercizio.");
    });
    return () => { subscribed = false; };
  }, [id, duplicateFrom]);

  function change<Key extends keyof ExerciseDraft>(key: Key, value: ExerciseDraft[Key]) {
    setLoaded((current) => current && { ...current, draft: { ...current.draft, [key]: value } });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!loaded || !draft || active || savePending.current || saved.current) return;
    setValidationError(undefined);

    const name = draft.name.trim() || loaded.suggestedName;
    if (!name) {
      setValidationError("Inserisci il nome dell’esercizio.");
      return;
    }
    if (!draft.muscleGroup) {
      openPanel("muscleGroup", muscleRow.current);
      return;
    }
    if (isShortTikTokUrl(draft.videoUrl) && (!loaded.original || draft.videoUrl !== loaded.initial.videoUrl)) {
      openPanel("videoUrl", videoRow.current);
      return;
    }

    const image = draft.image && "file" in draft.image ? draft.image.file : undefined;
    const input = { ...editableFields(draft), name, image };
    savePending.current = true;
    try {
      if (id) {
        await updateExercise(id, loaded.original
          ? builtinChanges(loaded)
          : { ...input, removeImage: !draft.image && Boolean(loaded.initial.image) });
      } else {
        await createExercise(input, { useSuggestedName: name === loaded.suggestedName });
      }
      saved.current = true;
      void navigate(id ? `/exercise/${id}` : "/exercises");
    } catch {
      // Il relativo hook mostra l’errore di persistenza.
    } finally {
      savePending.current = false;
    }
  }

  if (loadError) return <p role="alert" className="px-4 py-6 text-danger">{loadError}</p>;
  if (!draft) return id || duplicateFrom ? <p role="status" className="px-4 py-6 text-sm text-text-secondary">Caricamento esercizio…</p> : null;

  function rowAction(panel: ExercisePanel) {
    return {
      "aria-haspopup": "dialog" as const,
      disabled: saving,
      onClick: (event: MouseEvent<HTMLButtonElement>) => openPanel(panel, event.currentTarget),
    };
  }

  function apply<Key extends keyof ExerciseDraft>(key: Key, value: ExerciseDraft[Key]) {
    closePanel(() => change(key, value));
  }

  function renderLayer(current: ExerciseDraft) {
    if (!active) return null;
    const onCancel = () => closePanel();
    switch (active.panel) {
      case "muscleGroup":
        return <ExerciseSelectionSheet title="Gruppo muscolare" description="Seleziona il gruppo muscolare principale."
          options={includeStoredChoices(muscleOptions, current.muscleGroup ? [current.muscleGroup] : [])}
          value={current.muscleGroup} onCancel={onCancel} onApply={(value) => apply("muscleGroup", value)} />;
      case "secondaryMuscles":
        return <SecondaryMusclesSheet options={includeStoredChoices(muscleOptions, current.secondaryMuscles)}
          primary={current.muscleGroup} value={current.secondaryMuscles} onCancel={onCancel} onApply={(value) => apply("secondaryMuscles", value)} />;
      case "equipment":
        return <ExerciseSelectionSheet title="Attrezzatura" description="Seleziona l’attrezzatura necessaria."
          options={includeStoredChoices(equipmentOptions, [current.equipment])}
          value={current.equipment} onCancel={onCancel} onApply={(value) => apply("equipment", value)} />;
      case "aliases":
        return <ExerciseAliasesSheet value={current.aliases} onCancel={onCancel} onApply={(value) => apply("aliases", value)} />;
      case "videoUrl":
        return <ExerciseVideoSheet value={current.videoUrl} onCancel={onCancel} onApply={(value) => apply("videoUrl", value)} />;
      case "image":
        return <ExerciseImageSheet value={active.pickedImage ? { file: active.pickedImage } : current.image}
          onCancel={onCancel} onApply={(value) => apply("image", value)} />;
      case "description":
        return <ExerciseOverviewEditor value={current.description} onCancel={onCancel} onDirtyChange={setPanelDirty}
          onApply={(value) => apply("description", value)} />;
      case "instructions":
      case "commonMistakes": {
        const kind = active.panel;
        return <ExerciseTextListEditor key={kind} kind={kind} values={current[kind]} onCancel={onCancel} onDirtyChange={setPanelDirty}
          onApply={(value) => apply(kind, value)} />;
      }
      case "restore":
        return (
          <ExerciseFormSheet title="Ripristinare l’esercizio?"
            description="Le tue personalizzazioni verranno rimosse e saranno ripristinati i dati originali del catalogo."
            applyLabel="Ripristina" cancelLabel="Annulla" onCancel={onCancel}
            onApply={() => closePanel(() => {
              setLoaded((current) => current?.original && { ...current, draft: current.original, restoreOriginal: true });
            })}>
            <p className="flex items-start gap-2 rounded-control bg-surface-elevated px-3 py-2 text-sm text-text-secondary">
              <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              Le schede, gli allenamenti e lo storico delle sessioni non verranno eliminati.
            </p>
          </ExerciseFormSheet>
        );
    }
  }

  return (
    <>
      <form ref={formRef} onSubmit={handleSubmit} noValidate data-form-footer-space
        className="flex w-full min-w-0 flex-1 flex-col gap-4 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] text-text-primary">
        {/** Non serve !!! */}
        {/* {loaded?.original && (
          <div className="flex items-start gap-2 rounded-control border border-border-subtle bg-surface px-3 py-2">
            <Info size={16} className="mt-0.5 shrink-0 text-text-secondary" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="text-sm font-medium">Esercizio del catalogo</p>
              <p className="text-xs text-text-secondary">Le tue modifiche vengono conservate anche dopo gli aggiornamenti dell’applicazione.</p>
            </div>
          </div>
        )} */}
        <div className="space-y-2">
          <label htmlFor="exercise-name" className="block text-sm font-medium">Nome esercizio</label>
          <input id="exercise-name" type="text" value={draft.name} onChange={(event) => change("name", event.currentTarget.value)}
            placeholder={loaded?.suggestedName || "Nome dell’esercizio"} autoComplete="off" required
            className={`${planFieldClass} placeholder:text-text-secondary`} />
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium">Tipologia</legend>
          <ExerciseChoices label="Tipologie di esercizio" options={EXERCISE_TYPE_OPTIONS}
            isSelected={(value) => value === draft.type} onSelect={(value) => change("type", value)} />
        </fieldset>

        <div className={fieldGroupClass}>
          <ExerciseFormRow ref={muscleRow} label="Gruppo muscolare" summary={MUSCLE_GROUP_LABELS[draft.muscleGroup] ?? (draft.muscleGroup || "Seleziona")}
            {...rowAction("muscleGroup")} />
          <ExerciseFormRow label="Muscoli secondari" summary={countLabel(draft.secondaryMuscles.length, "gruppo", "gruppi")}
            {...rowAction("secondaryMuscles")} />
          <ExerciseFormRow label="Attrezzatura" summary={EQUIPMENT_LABELS[draft.equipment] ?? (draft.equipment || "Nessuna")}
            {...rowAction("equipment")} />
          <ExerciseFormRow label="Nomi alternativi" summary={countLabel(draft.aliases.length, "nome", "nomi")} {...rowAction("aliases")} />
        </div>

        <section className="space-y-2" aria-labelledby="exercise-form-media-heading">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2">
            <h2 id="exercise-form-media-heading" className="text-base font-semibold">Contenuti multimediali</h2>
            <span className="text-xs text-text-secondary">Opzionale</span>
          </div>
          <div className={fieldGroupClass}>
            <ExerciseFormRow ref={videoRow} label="Video dimostrativo" subtitle={videoLabel(draft.videoUrl) ?? "YouTube o TikTok"}
              summary={draft.videoUrl ? undefined : "Aggiungi"} icon={<Video size={17} />} {...rowAction("videoUrl")} />
            <ExerciseFormRow ref={imageRow} label="Immagine" summary={draft.image ? "Immagine caricata" : "Carica"}
              icon={<ImageIcon size={17} />} aria-haspopup={draft.image ? "dialog" : undefined} disabled={saving} onClick={(event) => {
                setValidationError(undefined);
                if (draft.image) openPanel("image", event.currentTarget);
                else imagePicker.current?.click();
              }} />
          </div>
          <input ref={imagePicker} type="file" accept="image/*" hidden aria-label="Seleziona immagine esercizio" onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (!file) return;
            if (!file.type.startsWith("image/")) {
              setValidationError("Seleziona un file immagine valido.");
              return;
            }
            openPanel("image", imageRow.current, file);
          }} />
        </section>

        <section className="space-y-2" aria-labelledby="exercise-form-technique-heading">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2">
            <h2 id="exercise-form-technique-heading" className="text-base font-semibold">Tecnica di esecuzione</h2>
            <span className="text-xs text-text-secondary">Opzionale</span>
          </div>
          <div className={fieldGroupClass}>
            <ExerciseFormRow label="Panoramica" subtitle={draft.description.trim().replace(/\s+/g, " ") || undefined}
              summary={draft.description.trim() ? undefined : "Aggiungi"} icon={<FileText size={17} />} {...rowAction("description")} />
            <ExerciseFormRow label="Istruzioni" summary={countLabel(draft.instructions.length, "passaggio", "passaggi")}
              icon={<ListOrdered size={17} />} {...rowAction("instructions")} />
            <ExerciseFormRow label="Errori comuni" summary={countLabel(draft.commonMistakes.length, "errore", "errori")}
              icon={<TriangleAlert size={17} />} {...rowAction("commonMistakes")} />
          </div>
        </section>

        {(validationError || error || updateError) && (
          <p role="alert" className="rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
            {validationError || error || updateError}
          </p>
        )}

        <footer data-form-footer className="mt-auto space-y-2 pt-2">
          {loaded?.original && loaded.hasOverrides && (
            <Button variant="outline" className="w-full gap-2" {...rowAction("restore")}>
              <RotateCcw size={16} aria-hidden="true" /> Ripristina dati originali
            </Button>
          )}
          <Button variant="primary" type="submit" disabled={saving} className="min-h-13 w-full disabled:opacity-50">
            {saving ? "Salvataggio…" : id ? "Salva modifiche" : "Salva esercizio"}
          </Button>
        </footer>
      </form>
      {renderLayer(draft)}
    </>
  );
}
