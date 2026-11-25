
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
  return (
    <div aria-hidden="true" className="app-viewport-backdrop pointer-events-none absolute inset-0 overflow-hidden">
      <img
        src={src}
        alt=""
        fetchPriority="high"
        loading="eager"
        decoding="async"
        className={`h-full w-full object-cover ${monochrome ? "grayscale" : ""} ${imageClassName}`}
        onError={(event) => {
          if (fallbackSrc && event.currentTarget.getAttribute("src") !== fallbackSrc) {
            event.currentTarget.src = fallbackSrc;
          }
        }}
        style={{ objectPosition: position }}
      />

      {dimmed && <div className="absolute inset-0 bg-black/20" />}
      <div className="absolute inset-0 bg-linear-to-b from-black/40 via-black/65 to-black/90" />

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_35%_at_50%_48%,rgba(0,0,0,0.45),transparent)]" />
    </div>
  );
}
