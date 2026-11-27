import { useEffect, useState } from "react";
import { Image as ImageIcon, Video } from "lucide-react";

import type { Exercise } from "../../db";
import { useExerciseImage } from "../../hooks/useExerciseImage";
import { canEmbedVideo } from "../../utils/video";
import { ExerciseFilterChip } from "./ExerciseFilterChip";
import { ExerciseVideoOverlay } from "./ExerciseVideoOverlay";
import { ExerciseVideoPreview } from "./ExerciseVideoPreview";

type MediaTab = "video" | "image";

function getWebVideoUrl(value?: string) {
  if (!value) return;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
  } catch {
    return;
  }
}

export function ExerciseMedia({ exercise, compact = false }: { exercise: Exercise; compact?: boolean }) {
  const [selectedTab, setSelectedTab] = useState<MediaTab>("video");
  const [isVideoOpen, setIsVideoOpen] = useState(false);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [failedImage, setFailedImage] = useState<string>();
  const localImage = useExerciseImage(exercise.imageId);
  const imageUrl = localImage === failedImage ? undefined : localImage;
  const source = exercise.videoUrl?.trim();
  const videoUrl = compact ? source : getWebVideoUrl(source);
  const hasVideo = Boolean(videoUrl && online);
  const showTabs = hasVideo && Boolean(imageUrl);
  const activeTab = showTabs ? selectedTab : hasVideo ? "video" : "image";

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

  function handleVideoPlay() {
    if (!videoUrl || !navigator.onLine) return;
    if (canEmbedVideo(videoUrl)) {
      setIsVideoOpen(true);
      return;
    }
    const externalUrl = getWebVideoUrl(videoUrl);
    if (externalUrl) window.open(externalUrl, "_blank", "noopener,noreferrer");
  }

  const overlay = isVideoOpen && online && videoUrl && (
    <ExerciseVideoOverlay url={videoUrl} onClose={() => setIsVideoOpen(false)} />
  );

  if (compact) {
    return (
      <>
        {videoUrl && online ? (
          <ExerciseVideoPreview compact url={videoUrl} imageUrl={imageUrl} onPlay={handleVideoPlay} />
        ) : imageUrl && (
          <img src={imageUrl} alt={`Dimostrazione di ${exercise.name}`} className="aspect-video w-full rounded-card border border-border-subtle bg-surface object-contain" />
        )}
        {videoUrl && !online && <p className="text-xs text-text-secondary">Video non disponibile offline.</p>}
        {overlay}
      </>
    );
  }

  const videoNotice = videoUrl && !online
    ? "Video non disponibile offline."
    : source && !videoUrl ? "Link del video non valido." : undefined;
  const imageNotice = localImage && failedImage === localImage ? "Immagine non disponibile." : undefined;
  if (!hasVideo && !imageUrl && !videoNotice && !imageNotice) return null;

  return (
    <section className="min-w-0 space-y-2" aria-label="Contenuti multimediali">
      {showTabs && (
        <div role="group" aria-label="Seleziona contenuto" className="flex flex-wrap gap-2">
          <ExerciseFilterChip aria-pressed={activeTab === "video"} onClick={() => setSelectedTab("video")}>
            <Video size={13} aria-hidden="true" /> Video
          </ExerciseFilterChip>
          <ExerciseFilterChip aria-pressed={activeTab === "image"} onClick={() => setSelectedTab("image")}>
            <ImageIcon size={13} aria-hidden="true" /> Immagine
          </ExerciseFilterChip>
        </div>
      )}
      {activeTab === "video" && videoUrl ? (
        <ExerciseVideoPreview url={videoUrl} imageUrl={imageUrl} onPlay={handleVideoPlay} />
      ) : imageUrl && (
        <img src={imageUrl} alt={`Dimostrazione di ${exercise.name}`} onError={() => setFailedImage(imageUrl)}
          className="aspect-video w-full rounded-card border border-border-subtle bg-surface object-contain" />
      )}
      {videoNotice && <p className="text-xs text-text-secondary">{videoNotice}</p>}
      {imageNotice && <p className="text-xs text-text-secondary">{imageNotice}</p>}
      {overlay}
    </section>
  );
}
