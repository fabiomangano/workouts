
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Copy, Pencil, Plus, Trash2, Video } from "lucide-react";

import { exerciseApi } from "../../apis/exercise";
import type { Exercise as ExerciseModel } from "../../db";

import { Button } from "../../components/shared/Button";
import { ConfirmationSheet } from "../../components/shared/ConfirmationSheet";
import { ExerciseTechnique } from "../../components/shared/ExerciseTechnique";
import { ExerciseMedia } from "../../components/shared/ExerciseMedia";
import { ExerciseVideoSheet } from "../CreateEditExercise/ExerciseFieldSheets";
import { lateralityLabels, trackingModeLabels } from "../../utils/format-exercise-sets";

import {
  EQUIPMENT_LABELS,
  EXERCISE_TYPE_LABELS,
  MUSCLE_GROUP_LABELS,
} from "../../constants";

const chipClass = "rounded-full px-2.5 py-1 text-xs font-medium wrap-anywhere";

function muscleLabel(value: string) {
  const muscle = value.trim();
  return MUSCLE_GROUP_LABELS[muscle] ?? muscle;
}

export function Exercise() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [exercise, setExercise] = useState<ExerciseModel | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [videoEditorId, setVideoEditorId] = useState<string>();
  const [savingVideo, setSavingVideo] = useState(false);
  const [videoError, setVideoError] = useState<string>();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();

  useEffect(() => {
    let active = true;

    async function loadExercise() {
      if (!id) {
        setExercise(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(false);
      setExercise(null);

      try {
        const result = await exerciseApi.getById(id);

        if (active) {
          setExercise(result ?? null);
        }
      } catch {
        if (active) {
          setError(true);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadExercise();

    return () => {
      active = false;
    };
  }, [id]);

  if (isLoading) {
    return (
      <div
        className="px-4 py-12 text-center text-sm text-text-secondary"
        role="status"
      >
        Caricamento esercizio...
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-4 py-12 text-center">
        <p role="alert" className="text-sm text-danger">
          Impossibile caricare l'esercizio.
        </p>
      </div>
    );
  }

  if (!exercise) {
    return (
      <div className="px-4 py-12 text-center">
        <p className="mb-4 text-sm text-text-secondary">
          Esercizio non trovato.
        </p>

        <Link
          to="/exercises"
          className="text-sm font-semibold text-primary"
        >
          Torna al catalogo
        </Link>
      </div>
    );
  }

  const aliases = exercise.aliases?.map((alias) => alias.trim()).filter(Boolean).join(" · ");
  const primaryMuscle = muscleLabel(exercise.muscleGroup);
  const equipment = EQUIPMENT_LABELS[exercise.equipment] ?? exercise.equipment.trim();
  const muscleGroups = [
    { label: "Principale", value: primaryMuscle },
    { label: "Secondari", value: exercise.secondaryMuscles?.map(muscleLabel).filter(Boolean).join(", ") },
  ].filter(({ value }) => Boolean(value));
  const exerciseId = exercise.id;
  const videoTrigger = `add-exercise-video-${exerciseId}`;

  function closeVideo() {
    setVideoEditorId((current) => current === exerciseId ? undefined : current);
    requestAnimationFrame(() => document.getElementById(videoTrigger)?.focus({ preventScroll: true }));
  }

  async function saveVideo(videoUrl: string) {
    if (savingVideo) return;
    setSavingVideo(true);
    setVideoError(undefined);
    try {
      const updated = await exerciseApi.update(exerciseId, { videoUrl });
      setExercise((current) => current?.id === exerciseId ? updated : current);
      closeVideo();
    } catch (reason) {
      setVideoError(reason instanceof Error ? reason.message : "Impossibile salvare il video.");
    } finally {
      setSavingVideo(false);
    }
  }

  async function deleteCustomExercise(target: ExerciseModel) {
    if (target.source !== "custom" || deleting) return;
    setDeleting(true);
    setDeleteError(undefined);
    try {
      await exerciseApi.remove(target.id);
      navigate("/exercises", { replace: true });
    } catch (reason) {
      setDeleteError(reason instanceof Error ? reason.message : "Impossibile eliminare l’esercizio.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto flex w-full min-w-0 shrink-0 flex-col gap-5 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] text-text-primary">
      <section className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h2 className="wrap-anywhere text-xl leading-tight font-bold tracking-tight">{exercise.name}</h2>
            {aliases && <p className="wrap-anywhere text-sm text-text-secondary">{aliases}</p>}
            {exercise.isArchived && <p className="text-xs text-text-secondary">Non più nel catalogo</p>}
          </div>
          <Button variant="header-action" to={`/exercises/${exerciseId}/edit`} aria-label="Modifica esercizio">
            <Pencil aria-hidden="true" /> Modifica
          </Button>
        </div>
        {(primaryMuscle || equipment) && (
          <div className="flex flex-wrap gap-1.5">
            {primaryMuscle && <span className={`${chipClass} bg-surface-elevated text-text-secondary`}>{primaryMuscle}</span>}
            {equipment && <span className={`${chipClass} bg-surface-elevated text-text-secondary`}>{equipment}</span>}
          </div>
        )}
      </section>

      <dl className="grid grid-cols-3 gap-3 border-y border-border-subtle py-3" aria-label="Default di esecuzione">
        {[
          { label: "Tipologia", value: EXERCISE_TYPE_LABELS[exercise.type] },
          { label: "Misurazione", value: trackingModeLabels[exercise.defaultTrackingMode] },
          { label: "Lateralità", value: lateralityLabels[exercise.defaultLaterality] },
        ].map(({ label, value }) => (
          <div key={label} className="min-w-0 space-y-1">
            <dt className="text-xs text-text-secondary">{label}</dt>
            <dd className="wrap-anywhere text-sm font-medium">{value}</dd>
          </div>
        ))}
      </dl>

      {(exercise.videoUrl?.trim() || exercise.imageId) && <ExerciseMedia exercise={exercise} />}
      {!exercise.videoUrl?.trim() && (
        <section className="space-y-3 rounded-card border border-border-subtle bg-surface p-3" aria-label="Video dimostrativo">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-control bg-surface-elevated text-text-secondary">
              <Video size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold">Video dimostrativo</h2>
              <p className="text-xs text-text-secondary">Nessun video associato</p>
            </div>
          </div>
          <Button id={videoTrigger} variant="outline" aria-haspopup="dialog" className="w-full gap-2"
            onClick={() => { setVideoError(undefined); setVideoEditorId(exerciseId); }}>
            <Plus size={16} aria-hidden="true" /> Aggiungi video
          </Button>
        </section>
      )}
      {videoEditorId === exerciseId && (
        <ExerciseVideoSheet value="" quick builtin={exercise.source === "builtin"} busy={savingVideo} saveError={videoError}
          onCancel={closeVideo} onApply={(value) => void saveVideo(value)} />
      )}

      {muscleGroups.length > 0 && (
        <section className="space-y-2" aria-labelledby="exercise-muscles-heading">
          <h2 id="exercise-muscles-heading" className="text-base font-semibold">Muscoli coinvolti</h2>
          <dl className="flex divide-x divide-border-subtle rounded-card border border-border-subtle bg-surface px-3 py-3">
            {muscleGroups.map(({ label, value }) => (
              <div key={label} className="min-w-0 flex-1 space-y-1 px-3 first:pl-0 last:pr-0">
                <dt className="text-xs text-text-secondary">{label}</dt>
                <dd className="wrap-anywhere text-sm font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <ExerciseTechnique exercise={exercise} layout="detail" />

      {exercise.source === "builtin" && (
        <div className="space-y-2">
          <Button variant="outline" to="/exercises/new" className="w-full gap-2"
            state={{ duplicateFrom: exercise.id, returnTo: `/exercise/${exercise.id}` }}
            aria-describedby="duplicate-exercise-note">
            <Copy size={16} aria-hidden="true" /> Duplica esercizio
          </Button>
          <p id="duplicate-exercise-note" className="text-center text-xs text-text-secondary">
            Crea una copia personalizzabile di questo esercizio.
          </p>
        </div>
      )}
      {exercise.source === "custom" && <Button variant="outline" className="w-full gap-2 text-danger!"
        disabled={deleting} onClick={() => { setDeleteError(undefined); setConfirmDelete(true); }}>
        <Trash2 size={16} aria-hidden="true" /> Elimina esercizio
      </Button>}
      <ConfirmationSheet open={confirmDelete} variant="destructive" icon={Trash2}
        title={`Eliminare l’esercizio «${exercise.name}»?`}
        description="L’esercizio verrà rimosso definitivamente dal catalogo personale."
        information="Non è possibile eliminarlo finché è utilizzato in una scheda."
        confirmLabel="Elimina esercizio" confirmBusyLabel="Eliminazione…" cancelLabel="Annulla"
        busy={deleting} error={deleteError}
        onCancel={() => { if (!deleting) { setConfirmDelete(false); setDeleteError(undefined); } }}
        onConfirm={() => deleteCustomExercise(exercise)} />
    </div>
  );
}
