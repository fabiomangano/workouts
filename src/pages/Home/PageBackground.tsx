import { useState } from "react";

interface BackgroundProps {
  src: string;
  position?: string;
  fallbackSrc?: string;
  monochrome?: boolean;
  dimmed?: boolean;
  imageClassName?: string;
}

export function PageBackground({
  src,
  position = "center",
  fallbackSrc,
  monochrome = false,
  dimmed = false,
  imageClassName = "",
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
        onError={() => {
          if (fallbackSrc && image !== fallbackSrc) setFailed(true);
        }}
        style={{ objectPosition: position }}
      />

      {dimmed && <div className="absolute inset-0 bg-black/20" />}
      <div className="app-viewport-backdrop-shade absolute inset-0 bg-linear-to-b from-black/40 via-black/65 to-app-bg" />

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_35%_at_50%_48%,rgba(0,0,0,0.45),transparent)]" />
    </div>
  );
}
