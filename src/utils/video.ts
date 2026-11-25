export function getYouTubeVideoId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname.toLowerCase();
    if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password || parsed.port) return null;

    let videoId: string | null = null;

    if (hostname === "youtu.be" || hostname === "www.youtu.be") {
      videoId = parsed.pathname.match(/^\/([^/]+)\/?$/)?.[1] ?? null;
    } else if (
      hostname === "youtube.com" ||
      hostname === "www.youtube.com" ||
      hostname === "m.youtube.com" ||
      hostname === "youtube-nocookie.com" ||
      hostname === "www.youtube-nocookie.com"
    ) {
      if (parsed.pathname === "/watch") {
        videoId = parsed.searchParams.get("v");
      } else {
        const match = parsed.pathname.match(
          /^\/(?:shorts|embed|live)\/([^/]+)\/?$/,
        );

        videoId = match?.[1] ?? null;
      }
    }

    return videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId) ? videoId : null;
  } catch {
    return null;
  }
}

export function getYouTubeEmbedUrl(url: string): string | null {
  const id = getYouTubeVideoId(url);
  return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
}

export function isYouTubeShort(url: string): boolean {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname.toLowerCase();

    const isYouTube =
      hostname === "youtube.com" ||
      hostname === "www.youtube.com" ||
      hostname === "m.youtube.com";

    return isYouTube && parsed.pathname.startsWith("/shorts/") && getYouTubeVideoId(url) !== null;
  } catch {
    return false;
  }
}

export function getTikTokVideoId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname.toLowerCase();

    if (
      hostname !== "tiktok.com" &&
      hostname !== "www.tiktok.com" &&
      hostname !== "m.tiktok.com"
    ) {
      return null;
    }

    const match = parsed.pathname.match(/^\/@[^/]+\/video\/(\d+)(?:\/|$)/);

    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

export function isShortTikTokUrl(url: string): boolean {
  try {
    const hostname = new URL(url).hostname.toLowerCase();

    return hostname === "vm.tiktok.com" || hostname === "vt.tiktok.com";
  } catch {
    return false;
  }
}

export function canEmbedVideo(url: string): boolean {
  return Boolean(getYouTubeVideoId(url) || getTikTokVideoId(url));
}
