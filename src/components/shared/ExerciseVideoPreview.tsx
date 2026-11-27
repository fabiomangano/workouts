
import { useState } from "react";
import { ExternalLink, Play } from "lucide-react";

import {
  canEmbedVideo,
  getYouTubeVideoId,
} from "../../utils/video";

interface ExerciseVideoPreviewProps {
  url: string;
  onPlay: () => void;
  compact?: boolean;
  imageUrl?: string;
}

function getVideoProvider(url: string): string {
  if (getYouTubeVideoId(url)) {
    return "YouTube";
  }

  try {
    const hostname = new URL(url).hostname.toLowerCase();

    if (
      hostname === "tiktok.com" ||
      hostname.endsWith(".tiktok.com")
    ) {
      return "TikTok";
    }
  } catch {
    // URL non valido
  }

  return "Video esterno";
}

export function ExerciseVideoPreview({
  url,
  onPlay,
  compact,
  imageUrl,
}: ExerciseVideoPreviewProps) {
  const [failedThumbnail, setFailedThumbnail] = useState<string>();
  const youtubeId = getYouTubeVideoId(url);
  const canEmbed = canEmbedVideo(url);
  const provider = getVideoProvider(url);
  const youtubeThumbnail = youtubeId ? `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg` : undefined;

  if (compact) {
    const thumbnailUrl = imageUrl ?? youtubeThumbnail;
    return (
      <button type="button" onClick={onPlay} aria-label="Riproduci video dimostrativo"
        className="relative grid aspect-video w-full place-items-center overflow-hidden rounded-card border border-border-subtle bg-surface focus-visible:outline-2 focus-visible:outline-primary">
        {thumbnailUrl && <img src={thumbnailUrl} alt="" loading="lazy" onError={(event) => { event.currentTarget.hidden = true; }} className="absolute inset-0 h-full w-full object-cover" />}
        <span className="relative grid size-11 place-items-center rounded-full border border-white/60 bg-black/70 text-white">
          <Play size={19} fill="currentColor" aria-hidden="true" />
        </span>
      </button>
    );
  }

  const thumbnailUrl = youtubeThumbnail && youtubeThumbnail !== failedThumbnail ? youtubeThumbnail : imageUrl;

  return (
    <button
      type="button"
      onClick={onPlay}
      aria-haspopup={canEmbed ? "dialog" : undefined}
      aria-label={
        canEmbed
          ? `Riproduci video dimostrativo ${provider}`
          : `Apri video dimostrativo ${provider} in una nuova scheda`
      }
      className="group block w-full overflow-hidden rounded-card border border-border-subtle bg-surface text-left transition-colors hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <span className="relative grid aspect-video w-full place-items-center bg-linear-to-b from-surface-elevated to-app-bg">
        {thumbnailUrl && (
          <img key={thumbnailUrl} src={thumbnailUrl} alt=""
            className="absolute inset-0 size-full object-contain"
            onError={(event) => {
              if (thumbnailUrl === youtubeThumbnail) setFailedThumbnail(thumbnailUrl);
              else event.currentTarget.hidden = true;
            }} />
        )}
        <span className="relative grid size-12 place-items-center rounded-full bg-primary text-app-bg transition-colors group-active:bg-primary/85">
          <Play size={22} fill="currentColor" className="ml-0.5" aria-hidden="true" />
        </span>
      </span>
      <span className="flex items-center justify-between gap-3 px-3 py-3">
        <span className="min-w-0 space-y-0.5">
          <span className="block text-sm font-semibold text-text-primary">Video dimostrativo</span>
          <span className="block text-xs text-text-secondary">{provider}</span>
        </span>
        {!canEmbed && <ExternalLink size={16} className="shrink-0 text-text-secondary" aria-hidden="true" />}
      </span>
    </button>
  );
}
