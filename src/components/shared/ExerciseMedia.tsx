
import { useEffect, useState } from "react";
import {
  Dumbbell,
  Image as ImageIcon,
  Play,
} from "lucide-react";

import { db, type Exercise } from "../../db";
import {
  EQUIPMENT_LABELS,
  EXERCISE_TYPE_LABELS,
  MUSCLE_GROUP_LABELS,
} from "../../constants";
import { canEmbedVideo } from "../../utils/video";

import { ExerciseVideoPreview } from "./ExerciseVideoPreview";
import { ExerciseVideoOverlay } from "./ExerciseVideoOverlay";

type MediaTab = "video" | "image";

interface ExerciseMediaProps {
  exercise: Exercise;
}

export function ExerciseMedia({
  exercise,
}: ExerciseMediaProps) {
  const [selectedTab, setSelectedTab] =
    useState<MediaTab>("video");

  const [isVideoOpen, setIsVideoOpen] = useState(false);

  const [imageState, setImageState] = useState<{
    id: string;
    url?: string;
    error?: boolean;
  } | null>(null);

  const videoUrl = exercise.videoUrl?.trim();
  const hasVideo = Boolean(videoUrl);
  const imageId = exercise.imageId;

  useEffect(() => {
    if (!imageId) return;

    let active = true;
    let objectUrl: string | undefined;

    async function loadImage() {
      try {
        const image = await db.exerciseImages.get(imageId!);

        if (!active) return;

        if (!image) {
          setImageState({
            id: imageId!,
            error: true,
          });
          return;
        }

        const bytes = new Uint8Array(image.data);
        const blob = new Blob([bytes], {
          type: image.mimeType,
        });

        objectUrl = URL.createObjectURL(blob);

        setImageState({
          id: imageId!,
          url: objectUrl,
        });
      } catch {
        if (active) {
          setImageState({
            id: imageId!,
            error: true,
          });
        }
      }
    }

    void loadImage();

    return () => {
      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [imageId]);

  const currentImageState =
    imageId && imageState?.id === imageId
      ? imageState
      : null;

  const hasImage = Boolean(
    imageId && !currentImageState?.error,
  );

  const imageUrl = currentImageState?.url;

  const showTabs = hasVideo && hasImage;

  const activeTab: MediaTab = showTabs
    ? selectedTab
    : hasVideo
      ? "video"
      : "image";

  const handleVideoPlay = () => {
    if (!videoUrl) return;

    if (canEmbedVideo(videoUrl)) {
      setIsVideoOpen(true);
      return;
    }

    try {
      const parsed = new URL(videoUrl);

      if (
        parsed.protocol !== "https:" &&
        parsed.protocol !== "http:"
      ) {
        return;
      }

      window.open(
        parsed.href,
        "_blank",
        "noopener,noreferrer",
      );
    } catch {
      console.error("URL video non valido:", videoUrl);
    }
  };

  if (!hasVideo && !hasImage) {
    return (
      <ExerciseMediaFallback exercise={exercise} />
    );
  }

  return (
    <>
      <section
        className="min-w-0 space-y-3"
        aria-label="Contenuti multimediali"
      >
        {showTabs && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
              Dimostrazione
            </span>

            <div
              role="group"
              aria-label="Seleziona contenuto"
              className="flex rounded-full bg-surface p-1"
            >
              <button
                type="button"
                onClick={() => setSelectedTab("video")}
                aria-pressed={activeTab === "video"}
                className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-colors ${activeTab === "video"
                    ? "bg-primary text-app-bg"
                    : "text-text-secondary"
                  }`}
              >
                <Play
                  size={13}
                  aria-hidden="true"
                />
                Video
              </button>

              <button
                type="button"
                onClick={() => setSelectedTab("image")}
                aria-pressed={activeTab === "image"}
                className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-colors ${activeTab === "image"
                    ? "bg-primary text-app-bg"
                    : "text-text-secondary"
                  }`}
              >
                <ImageIcon
                  size={13}
                  aria-hidden="true"
                />
                Immagine
              </button>
            </div>
          </div>
        )}

        {activeTab === "video" && hasVideo ? (
          <ExerciseVideoPreview
            url={videoUrl!}
            onPlay={handleVideoPlay}
          />
        ) : (
          <div className="overflow-hidden rounded-card border border-border-subtle bg-surface">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={`Dimostrazione di ${exercise.name}`}
                className="aspect-video w-full object-contain"
              />
            ) : (
              <div
                className="flex aspect-video items-center justify-center"
                role="status"
                aria-label="Caricamento immagine"
              >
                <ImageIcon
                  size={32}
                  className="text-text-secondary"
                  aria-hidden="true"
                />
              </div>
            )}
          </div>
        )}
      </section>

      {isVideoOpen && videoUrl && (
        <ExerciseVideoOverlay
          url={videoUrl}
          onClose={() => setIsVideoOpen(false)}
        />
      )}
    </>
  );
}

function ExerciseMediaFallback({
  exercise,
}: ExerciseMediaProps) {
  const type =
    EXERCISE_TYPE_LABELS[exercise.type];

  const muscleGroup =
    MUSCLE_GROUP_LABELS[exercise.muscleGroup] ??
    exercise.muscleGroup;

  const equipment = exercise.equipment
    ? EQUIPMENT_LABELS[exercise.equipment] ??
    exercise.equipment
    : undefined;

  return (
    <section
      className="flex min-h-52 flex-col justify-between overflow-hidden rounded-card border border-border-subtle bg-surface p-5"
      aria-label="Categoria esercizio"
    >
      <div className="flex items-start justify-between">
        <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10">
          <Dumbbell
            size={25}
            className="text-primary"
            aria-hidden="true"
          />
        </div>

        <span className="text-xs font-semibold uppercase tracking-widest text-text-secondary">
          {type}
        </span>
      </div>

      <div className="mt-8 space-y-1">
        <p className="text-2xl font-bold uppercase tracking-wide text-primary">
          {muscleGroup}
        </p>

        <p className="text-sm text-text-secondary">
          {type}
          {equipment ? ` · ${equipment}` : ""}
        </p>
      </div>
    </section>
  );
}
