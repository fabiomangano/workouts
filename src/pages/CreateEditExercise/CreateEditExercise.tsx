
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useNavigate, useParams } from "react-router";
import {
  ChevronDown,
  ImagePlus,
  Plus,
  Video,
  X,
} from "lucide-react";

import { useCreateExercise } from "../../hooks/useCreateExercise";
import { useUpdateExercise } from "../../hooks/useUpdateExercise";
import { exerciseApi } from "../../apis/exercise";
import { isShortTikTokUrl } from "../../utils/video";
import {
  EQUIPMENT_LABELS,
  MUSCLE_GROUP_LABELS,
} from "../../constants";

type ExerciseType = "strength" | "mobility" | "stretching";

const EXERCISE_TYPES: {
  label: string;
  value: ExerciseType;
}[] = [
    { label: "Forza", value: "strength" },
    { label: "Mobilità", value: "mobility" },
    { label: "Stretching", value: "stretching" },
  ];

const techniqueFields = [
  { key: "instructions", label: "Istruzioni di esecuzione" },
  { key: "commonMistakes", label: "Errori comuni" },
  { key: "aliases", label: "Nomi alternativi" },
] as const;

const emptyTechnique = { instructions: "", commonMistakes: "", aliases: "" };

function parseLines(text: string): string[] | undefined {
  const lines = [...new Set(text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean))];
  return lines.length > 0 ? lines : undefined;
}

export function CreateEditExercise() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    createExercise,
    isCreating,
    error,
  } = useCreateExercise();

  const { updateExercise, isUpdating, error: updateError } = useUpdateExercise();
  const [isLoading, setIsLoading] = useState(isEditing);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [existingImage, setExistingImage] = useState(false);
  const [removeExistingImage, setRemoveExistingImage] = useState(false);

  const [name, setName] = useState("");
  const [type, setType] = useState<ExerciseType>("strength");
  const [muscleGroup, setMuscleGroup] = useState("");
  const [equipment, setEquipment] = useState("");

  const [videoUrl, setVideoUrl] = useState("");
  const hasShortTikTokUrl = isShortTikTokUrl(videoUrl.trim());
  const [image, setImage] = useState<Blob | undefined>();
  const [imageName, setImageName] = useState("");
  const [description, setDescription] = useState("");
  const [technique, setTechnique] = useState(emptyTechnique);
  const [secondaryMuscles, setSecondaryMuscles] = useState<string[]>([]);

  const [mediaOpen, setMediaOpen] = useState(false);
  const [descriptionOpen, setDescriptionOpen] = useState(false);

  const [validationError, setValidationError] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    exerciseApi.getById(id).then((exercise) => {
      if (cancelled) return;
      if (!exercise) {
        setLoadError("Esercizio non trovato.");
        return;
      }
      if (exercise.source === "builtin") {
        setLoadError("Gli esercizi predefiniti sono di sola lettura. Puoi duplicarli dal dettaglio.");
        return;
      }
      setName(exercise.name);
      setType(exercise.type);
      setMuscleGroup(exercise.muscleGroup);
      setEquipment(exercise.equipment ?? "");
      setVideoUrl(exercise.videoUrl ?? "");
      setDescription(exercise.description ?? "");
      setSecondaryMuscles(exercise.secondaryMuscles ?? []);
      setTechnique({
        instructions: exercise.instructions?.join("\n") ?? "",
        commonMistakes: exercise.commonMistakes?.join("\n") ?? "",
        aliases: exercise.aliases?.join("\n") ?? "",
      });
      setExistingImage(Boolean(exercise.imageId));
      setRemoveExistingImage(false);
      setImage(undefined);
      setImageName("");
      setMediaOpen(Boolean(exercise.videoUrl || exercise.imageId));
      setDescriptionOpen(Boolean(exercise.description || exercise.secondaryMuscles?.length || techniqueFields.some(({ key }) => exercise[key]?.length)));
    }).catch(() => {
      if (!cancelled) setLoadError("Impossibile caricare l’esercizio.");
    }).finally(() => {
      if (!cancelled) setIsLoading(false);
    });
    return () => { cancelled = true; };
  }, [id]);

  const handleImageChange = (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setValidationError("Seleziona un file immagine valido.");
      event.target.value = "";
      return;
    }

    setImage(file);
    setRemoveExistingImage(false);
    setImageName(file.name);
    setValidationError(null);
  };

  const removeImage = () => {
    setImage(undefined);
    setImageName("");
    if (existingImage) setRemoveExistingImage(true);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (isCreating || isUpdating || isLoading || loadError) return;

    setValidationError(null);

    const trimmedName = name.trim();

    if (!trimmedName) {
      setValidationError("Inserisci il nome dell'esercizio.");
      return;
    }

    if (!muscleGroup) {
      setValidationError("Seleziona un gruppo muscolare.");
      return;
    }

    if (hasShortTikTokUrl) {
      setMediaOpen(true);
      setValidationError(
        "Il link TikTok è abbreviato. Inserisci l’URL completo per riprodurre il video nell’app.",
      );
      return;
    }

    try {
      const input = {
        name: trimmedName,
        type,
        muscleGroup,
        equipment: equipment || "",
        description: description.trim() || undefined,
        secondaryMuscles: secondaryMuscles.length > 0 ? secondaryMuscles : undefined,
        instructions: parseLines(technique.instructions),
        commonMistakes: parseLines(technique.commonMistakes),
        aliases: parseLines(technique.aliases),
        videoUrl: videoUrl.trim() || undefined,
        image,
      };

      if (id) {
        await updateExercise(id, { ...input, removeImage: removeExistingImage && !image });
        navigate(`/exercise/${id}`);
      } else {
        await createExercise(input);
        navigate("/exercises");
      }
    } catch {
      // L’errore di persistenza è gestito dal relativo hook.
    }
  };

  if (isLoading) return <p role="status" className="px-4 py-6 text-text-secondary">Caricamento esercizio...</p>;
  if (loadError) return <p role="alert" className="px-4 py-6 text-danger">{loadError}</p>;

  return (
    <div data-form-footer-space className="mx-auto box-border w-full min-w-0 px-4 pb-36 pt-0 text-text-primary">
      <form onSubmit={handleSubmit} noValidate>
        <div className="space-y-6">
          {/* Name */}
          <div className="space-y-2">
            <label
              htmlFor="exercise-name"
              className="block text-sm font-medium text-text-primary"
            >
              Nome esercizio
              <span className="ml-1 text-primary">*</span>
            </label>

            <input
              id="exercise-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Es. Panca inclinata manubri"
              autoComplete="off"
              required
              className="block w-full rounded-control border border-border-subtle bg-surface px-4 py-3 text-base text-text-primary outline-none transition-colors placeholder:text-text-secondary/70 focus:border-primary"
            />
          </div>

          {/* Exercise type */}
          <fieldset className="space-y-3">
            <legend className="text-sm font-medium text-text-primary">
              Tipologia
              <span className="ml-1 text-primary">*</span>
            </legend>

            <div className="flex flex-wrap gap-2">
              {EXERCISE_TYPES.map((option) => {
                const selected = type === option.value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setType(option.value)}
                    aria-pressed={selected}
                    className={`rounded-full px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${selected
                      ? "bg-primary text-app-bg"
                      : "bg-surface text-text-secondary hover:text-text-primary"
                      }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Muscle group */}
          <div className="space-y-2">
            <label
              htmlFor="exercise-muscle-group"
              className="block text-sm font-medium text-text-primary"
            >
              Gruppo muscolare
              <span className="ml-1 text-primary">*</span>
            </label>

            <div className="relative">
              <select
                id="exercise-muscle-group"
                value={muscleGroup}
                onChange={(event) =>
                  setMuscleGroup(event.target.value)
                }
                required
                className="block w-full appearance-none rounded-control border border-border-subtle bg-surface px-4 py-3 pr-10 text-base text-text-primary outline-none focus:border-primary"
              >
                <option value="">Seleziona</option>

                {Object.entries(MUSCLE_GROUP_LABELS).map(
                  ([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ),
                )}
              </select>

              <ChevronDown
                size={18}
                aria-hidden="true"
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-text-secondary"
              />
            </div>
          </div>

          {/* Equipment */}
          <div className="space-y-2">
            <label
              htmlFor="exercise-equipment"
              className="block text-sm font-medium text-text-primary"
            >
              Attrezzatura
            </label>

            <div className="relative">
              <select
                id="exercise-equipment"
                value={equipment}
                onChange={(event) =>
                  setEquipment(event.target.value)
                }
                className="block w-full appearance-none rounded-control border border-border-subtle bg-surface px-4 py-3 pr-10 text-base text-text-primary outline-none focus:border-primary"
              >
                <option value="">Seleziona</option>

                {Object.entries(EQUIPMENT_LABELS).map(
                  ([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ),
                )}
              </select>

              <ChevronDown
                size={18}
                aria-hidden="true"
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-text-secondary"
              />
            </div>
          </div>
        </div>

        {/* Optional sections */}
        <div className="mt-8 border-t border-border-subtle">
          {/* Media */}
          <section className="border-b border-border-subtle">
            <button
              type="button"
              onClick={() => setMediaOpen((current) => !current)}
              aria-expanded={mediaOpen}
              aria-controls="exercise-media-fields"
              className="flex w-full items-center justify-between gap-3 py-5 text-left"
            >
              <span className="text-sm font-semibold">
                Video e immagini
              </span>

              <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
                {mediaOpen ? "Chiudi" : "Aggiungi"}

                {mediaOpen ? (
                  <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className="rotate-180"
                  />
                ) : (
                  <Plus size={16} aria-hidden="true" />
                )}
              </span>
            </button>

            {mediaOpen && (
              <div
                id="exercise-media-fields"
                className="space-y-5 pb-5"
              >
                {/* Video */}
                <div className="space-y-2">
                  <label
                    htmlFor="exercise-video"
                    className="flex items-center gap-2 text-sm text-text-secondary"
                  >
                    <Video size={16} aria-hidden="true" />
                    Video YouTube o TikTok
                  </label>

                  <input
                    id="exercise-video"
                    type="url"
                    value={videoUrl}
                    onChange={(event) =>
                      setVideoUrl(event.target.value)
                    }
                    placeholder="https://www.tiktok.com/@utente/video/..."
                    inputMode="url"
                    aria-invalid={hasShortTikTokUrl}
                    aria-describedby={hasShortTikTokUrl ? "exercise-video-help" : undefined}
                    className="block w-full rounded-control border border-border-subtle bg-surface px-4 py-3 text-base text-text-primary outline-none placeholder:text-text-secondary/70 focus:border-primary"
                  />
                  {hasShortTikTokUrl && (
                    <p
                      id="exercise-video-help"
                      role="alert"
                      className="text-xs leading-relaxed text-danger"
                    >
                      Questo link TikTok è abbreviato. Per riprodurre il video
                      dentro Gym Tracker, inserisci l’URL completo del video
                      (www.tiktok.com/@utente/video/...).
                    </p>
                  )}
                </div>

                {/* Image */}
                <div className="space-y-2">
                  <span className="flex items-center gap-2 text-sm text-text-secondary">
                    <ImagePlus size={16} aria-hidden="true" />
                    Immagine
                  </span>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="sr-only"
                    aria-label="Seleziona immagine esercizio"
                  />

                  {image || (existingImage && !removeExistingImage) ? (
                    <div className="flex items-center justify-between gap-3 rounded-control border border-border-subtle bg-surface px-4 py-3">
                      <span className="min-w-0 truncate text-sm">
                        {image ? imageName : "Immagine attuale"}
                      </span>

                      <button
                        type="button"
                        onClick={removeImage}
                        aria-label="Rimuovi immagine"
                        className="shrink-0 text-text-secondary hover:text-text-primary"
                      >
                        <X size={18} aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        fileInputRef.current?.click()
                      }
                      className="flex w-full items-center justify-center gap-2 rounded-control border border-dashed border-border-subtle bg-surface px-4 py-4 text-sm font-medium text-text-secondary transition-colors hover:text-primary"
                    >
                      <ImagePlus size={18} aria-hidden="true" />
                      Carica immagine
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Description */}
          <section className="border-b border-border-subtle">
            <button
              type="button"
              onClick={() =>
                setDescriptionOpen((current) => !current)
              }
              aria-expanded={descriptionOpen}
              aria-controls="exercise-description-fields"
              className="flex w-full items-center justify-between gap-3 py-5 text-left"
            >
              <span className="text-sm font-semibold">
                Descrizione tecnica
              </span>

              <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
                {descriptionOpen ? "Chiudi" : "Aggiungi"}

                {descriptionOpen ? (
                  <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className="rotate-180"
                  />
                ) : (
                  <Plus size={16} aria-hidden="true" />
                )}
              </span>
            </button>

            {descriptionOpen && (
              <div
                id="exercise-description-fields"
                className="space-y-4 pb-5"
              >
                <div>
                <label
                  htmlFor="exercise-description"
                  className="mb-2 block text-sm text-text-secondary"
                >
                  Descrizione
                </label>

                <textarea
                  id="exercise-description"
                  value={description}
                  onChange={(event) =>
                    setDescription(event.target.value)
                  }
                  placeholder="Descrivi come eseguire correttamente l'esercizio..."
                  rows={3}
                  className="block w-full resize-y rounded-control border border-border-subtle bg-surface px-4 py-3 text-base text-text-primary outline-none placeholder:text-text-secondary/70 focus:border-primary"
                />
                </div>
                <fieldset className="space-y-2">
                  <legend className="text-sm text-text-secondary">Muscoli secondari</legend>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries({ ...Object.fromEntries(secondaryMuscles.map((muscle) => [muscle, muscle])), ...MUSCLE_GROUP_LABELS }).map(([value, label]) => {
                      const selected = secondaryMuscles.includes(value);
                      return (
                        <button key={value} type="button" aria-pressed={selected}
                          onClick={() => setSecondaryMuscles((current) => selected ? current.filter((muscle) => muscle !== value) : [...current, value])}
                          className={`min-h-11 rounded-full px-3 text-sm focus-visible:outline-2 focus-visible:outline-primary ${selected ? "bg-primary text-app-bg" : "bg-surface-elevated text-text-secondary"}`}>
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
                {techniqueFields.map(({ key, label }) => (
                  <div key={key}>
                    <label htmlFor={`exercise-${key}`} className="mb-2 block text-sm text-text-secondary">{label}</label>
                    <textarea id={`exercise-${key}`} value={technique[key]} rows={3} placeholder="Una voce per riga"
                      onChange={(event) => setTechnique({ ...technique, [key]: event.currentTarget.value })}
                      className="block w-full resize-y rounded-control border border-border-subtle bg-surface px-4 py-3 text-base text-text-primary outline-none focus:border-primary" />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Errors */}
        {(validationError || error || updateError) && (
          <p
            role="alert"
            className="mt-6 rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
          >
            {validationError || error || updateError}
          </p>
        )}

        {/* Submit */}
        <div data-form-footer className="mt-8">
          <button
            type="submit"
            disabled={isCreating || isUpdating}
            className="flex w-full items-center justify-center rounded-control bg-primary px-4 py-4 text-sm font-semibold text-app-bg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {isCreating || isUpdating
              ? "Salvataggio..."
              : isEditing ? "Salva modifiche" : "Salva esercizio"}
          </button>
        </div>
      </form>
    </div>
  );
}
