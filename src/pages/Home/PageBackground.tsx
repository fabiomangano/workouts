import { useEffect, useRef } from "react";
import { getHomeImageElement, preloadHomeImage } from "./home-image-cache";

export interface HomeBackdrop {
  src: string;
  fallbackSrc?: string;
  fullscreen?: boolean;
  imageOffsetY?: string;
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
  fallbackSrc,
  fullscreen = false,
  imageOffsetY,
  monochrome = false,
  dimmed = false,
  imageClassName = "",
  onSettled,
}: BackgroundProps) {
  const imageLayer = useRef<HTMLDivElement>(null);
  const shadeLayer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    const show = (imageSrc: string) => {
      const image = getHomeImageElement(imageSrc);
      const layer = imageLayer.current;
      if (!image || !layer) return;
      image.alt = "";
      image.setAttribute("aria-hidden", "true");
      image.className = `h-full w-full object-cover ${monochrome ? "grayscale" : ""} ${imageClassName}`;
      const offset = imageSrc === src ? imageOffsetY : undefined;
      image.style.objectPosition = offset ? `center calc(50% + ${offset})` : "center";
      shadeLayer.current?.style.setProperty("--home-backdrop-top-fade", offset
        ? `linear-gradient(to bottom, var(--color-app-bg) ${offset}, transparent calc(${offset} + var(--spacing) * 25))`
        : "");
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
  }, [src, fallbackSrc, imageOffsetY, monochrome, dimmed, imageClassName, onSettled]);

  return (
    <div aria-hidden="true" className={`pointer-events-none inset-0 overflow-hidden ${fullscreen ? "fixed" : "absolute"}`}>
      <div ref={imageLayer} className="absolute inset-0" />

      {dimmed && <div className="absolute inset-0 bg-black/20" />}
      <div ref={shadeLayer} className="app-viewport-backdrop-shade absolute inset-0 bg-linear-to-b from-black/40 via-black/65 to-app-bg after:absolute after:inset-0 after:bg-(image:--home-backdrop-top-fade)" />

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_35%_at_50%_48%,rgba(0,0,0,0.45),transparent)]" />
    </div>
  );
}
