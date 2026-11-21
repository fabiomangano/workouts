
import { ExternalLink, Play, Video } from "lucide-react";

import {
  canEmbedVideo,
  getYouTubeVideoId,
} from "../../utils/video";

interface ExerciseVideoPreviewProps {
  url: string;
  onPlay: () => void;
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
}: ExerciseVideoPreviewProps) {
  const youtubeId = getYouTubeVideoId(url);
  const canEmbed = canEmbedVideo(url);
  const provider = getVideoProvider(url);

  const thumbnailUrl = youtubeId
    ? `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`
    : undefined;

  return (
    <button
      type="button"
      onClick={onPlay}
      aria-label={
        canEmbed
          ? `Riproduci video dimostrativo ${provider}`
          : `Apri video dimostrativo ${provider}`
      }
      className="group flex w-full items-center gap-4 rounded-card border border-border-subtle bg-surface p-3 text-left transition-colors hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <div className="relative flex h-28 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-app-bg">
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-zinc-800 to-black">
            <Video
              size={28}
              className="text-text-secondary"
              aria-hidden="true"
            />

            <span className="text-[10px] font-semibold text-text-secondary">
              {provider}
            </span>
          </div>
        )}

        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
          <div className="flex size-11 items-center justify-center rounded-full bg-primary text-app-bg shadow-lg">
            {canEmbed ? (
              <Play
                size={21}
                fill="currentColor"
                aria-hidden="true"
              />
            ) : (
              <ExternalLink
                size={20}
                aria-hidden="true"
              />
            )}
          </div>
        </div>
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-sm font-semibold text-text-primary">
          Video dimostrativo
        </p>

        <p className="text-xs text-text-secondary">
          {provider}
        </p>

        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
          {canEmbed ? (
            <Play size={15} aria-hidden="true" />
          ) : (
            <ExternalLink size={15} aria-hidden="true" />
          )}

          {canEmbed ? "Riproduci" : "Apri video"}
        </span>
      </div>
    </button>
  );
}
