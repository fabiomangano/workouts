import { useEffect, useRef } from "react";
import { getHomeImageElement, preloadHomeImage } from "./home-image-cache";

export interface HomeBackdrop {
  src: string;
  position?: string;
  fallbackSrc?: string;
  fullscreen?: boolean;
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
  fullscreen = false,
  monochrome = false,
  dimmed = false,
  imageClassName = "",
  onSettled,
}: BackgroundProps) {
  const imageLayer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    const show = (imageSrc: string) => {
      const image = getHomeImageElement(imageSrc);
      const layer = imageLayer.current;
      if (!image || !layer) return;
      image.alt = "";
      image.setAttribute("aria-hidden", "true");
      image.className = `h-full w-full object-cover ${monochrome ? "grayscale" : ""} ${imageClassName}`;
      image.style.objectPosition = position;
      if (image.parentElement !== layer) layer.replaceChildren(image);
      onSettled(imageSrc);
    };

    void preloadHomeImage(src, "high").then(() => {
      if (active) show(src);
    }).catch(() => {
      if (!active) return;
      if (fallbackSrc && src !== fallbackSrc) {
        void preloadHomeImage(fallbackSrc, "high").then(() => {
          if (active) show(fallbackSrc);
        }).catch(() => onSettled(src));
      } else onSettled(src);
    });
    return () => { active = false; };
  }, [src, position, fallbackSrc, monochrome, dimmed, imageClassName, onSettled]);

  return (
    <div aria-hidden="true" className={`pointer-events-none inset-0 overflow-hidden ${fullscreen ? "fixed" : "absolute"}`}>
      <div ref={imageLayer} className="absolute inset-0" />

      {dimmed && <div className="absolute inset-0 bg-black/20" />}
      <div className="app-viewport-backdrop-shade absolute inset-0 bg-linear-to-b from-black/40 via-black/65 to-app-bg" />

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_35%_at_50%_48%,rgba(0,0,0,0.45),transparent)]" />
    </div>
  );
}
