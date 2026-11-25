import { useState } from "react";

export interface HomeBackdrop {
  src: string;
  position?: string;
  fallbackSrc?: string;
  monochrome?: boolean;
  dimmed?: boolean;
  imageClassName?: string;
}

export interface HomeBackdropContext {
  updateBackdrop: (backdrop: HomeBackdrop) => void;
  settledBackdrop: { requested: string; src: string } | undefined;
}

type BackgroundProps = HomeBackdrop & { onSettled: (src: string) => void };

export function PageBackground({
  src,
  position = "center",
  fallbackSrc,
  monochrome = false,
  dimmed = false,
  imageClassName = "",
  onSettled,
}: BackgroundProps) {
  const [failed, setFailed] = useState(false);
  const image = failed && fallbackSrc ? fallbackSrc : src;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <img
        src={image}
        alt=""
        fetchPriority="high"
        loading="eager"
        decoding="async"
        className={`h-full w-full object-cover ${monochrome ? "grayscale" : ""} ${imageClassName}`}
        onLoad={(event) => {
          const element = event.currentTarget;
          const decoded = () => {
            if (element.isConnected && element.getAttribute("src") === image) onSettled(image);
          };
          void element.decode().then(decoded, decoded);
        }}
        onError={() => {
          if (fallbackSrc && image !== fallbackSrc) setFailed(true);
          else onSettled(image);
        }}
        style={{ objectPosition: position }}
      />

      {dimmed && <div className="absolute inset-0 bg-black/20" />}
      <div className="app-viewport-backdrop-shade absolute inset-0 bg-linear-to-b from-black/40 via-black/65 to-app-bg" />

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_35%_at_50%_48%,rgba(0,0,0,0.45),transparent)]" />
    </div>
  );
}
