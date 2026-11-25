
import { useEffect, useState } from "react";
import {
  Image as ImageIcon,
  Play,
  Video,
} from "lucide-react";

import { db, type Exercise } from "../../db";
import { canEmbedVideo } from "../../utils/video";

import { ExerciseVideoPreview } from "./ExerciseVideoPreview";
import { ExerciseVideoOverlay } from "./ExerciseVideoOverlay";

type MediaTab = "video" | "image";

interface ExerciseMediaProps {
  exercise: Exercise;
  compact?: boolean;
}

export function ExerciseMedia({
  exercise,
  compact = false,
}: ExerciseMediaProps) {
  const [selectedTab, setSelectedTab] =
    useState<MediaTab>("video");

  const [isVideoOpen, setIsVideoOpen] = useState(false);
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    const update = () => {
      setOnline(navigator.onLine);
      if (!navigator.onLine) setIsVideoOpen(false);
    };
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  const [imageState, setImageState] = useState<{
    id: string;
    url?: string;
    error?: boolean;
  } | null>(null);

  const videoUrl = exercise.videoUrl?.trim();
  const hasVideo = Boolean(videoUrl) && online;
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
    if (!videoUrl || !navigator.onLine) return;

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

  if (compact) {
    return (
      <>
        {videoUrl && online ? (
          <ExerciseVideoPreview compact url={videoUrl} imageUrl={imageUrl} onPlay={handleVideoPlay} />
        ) : imageUrl && (
          <img src={imageUrl} alt={`Dimostrazione di ${exercise.name}`} className="aspect-video w-full rounded-card border border-border-subtle bg-surface object-contain" />
        )}
        {videoUrl && !online && <p className="text-xs text-text-secondary">Video non disponibile offline.</p>}
        {isVideoOpen && online && videoUrl && <ExerciseVideoOverlay url={videoUrl} onClose={() => setIsVideoOpen(false)} />}
      </>
    );
  }

  return (
    <>
      <section
        className="min-w-0 space-y-3"
        aria-label="Contenuti multimediali"
      >
        <h2 className="text-base font-semibold">Esecuzione</h2>
        {showTabs && (
          <div className="flex items-center gap-3">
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

        {videoUrl && !online && <p className="text-xs text-text-secondary">Video non disponibile offline.</p>}
        {!hasVideo && !hasImage ? (videoUrl ? null : (
          <div className="flex flex-col items-center gap-2 rounded-card border border-border-subtle px-4 py-6 text-sm text-text-secondary">
            <Video size={20} aria-hidden="true" />
            <p>Nessun contenuto multimediale</p>
          </div>
        )) : activeTab === "video" && hasVideo ? (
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

      {isVideoOpen && online && videoUrl && (
        <ExerciseVideoOverlay
          url={videoUrl}
          onClose={() => setIsVideoOpen(false)}
        />
      )}
    </>
  );
}
