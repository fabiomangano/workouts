
import { VideoOff } from "lucide-react";

import {
  getYouTubeVideoId,
  getTikTokVideoId,
  isYouTubeShort,
} from "../../utils/video";

interface ExerciseVideoPlayerProps {
  url: string;
}

export function ExerciseVideoPlayer({
  url,
}: ExerciseVideoPlayerProps) {
  const youtubeId = getYouTubeVideoId(url);
  const tiktokId = getTikTokVideoId(url);

  if (!youtubeId && !tiktokId) {
    return (
      <div className="flex w-full flex-col items-center justify-center gap-3 px-5 py-12 text-center">
        <VideoOff
          size={32}
          className="text-text-secondary"
          aria-hidden="true"
        />

        <p className="text-sm text-text-secondary">
          Riproduzione incorporata non disponibile.
        </p>
      </div>
    );
  }

  if (tiktokId) {
    return (
      <div className="mx-auto aspect-[9/16] h-[min(70dvh,700px)] max-h-full max-w-full overflow-hidden rounded-lg bg-black">
        <iframe
          src={`https://www.tiktok.com/player/v1/${tiktokId}`}
          title="Video dimostrativo TikTok"
          className="h-full w-full border-0"
          allow="autoplay; encrypted-media; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    );
  }

  const isShort = isYouTubeShort(url);

  const embedUrl =
    `https://www.youtube-nocookie.com/embed/${youtubeId}`;

  return (
    <div
      className={
        isShort
          ? "mx-auto aspect-[9/16] h-[min(70dvh,700px)] max-h-full max-w-full overflow-hidden rounded-lg bg-black"
          : "mx-auto aspect-video w-full max-w-4xl overflow-hidden rounded-lg bg-black"
      }
    >
      <iframe
        src={embedUrl}
        title="Video dimostrativo YouTube"
        className="h-full w-full border-0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    </div>
  );
}
