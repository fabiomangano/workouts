
interface BackgroundProps {
  src: string;
  position?: string;
}

export function PageBackground({
  src,
  position = "center",
}: BackgroundProps) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <img
        src={src}
        alt=""
        fetchPriority="high"
        loading="eager"
        decoding="async"
        className="h-full w-full object-cover"
        style={{ objectPosition: position }}
      />

      <div className="absolute inset-0 bg-linear-to-b from-black/40 via-black/65 to-black/90" />

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_35%_at_50%_48%,rgba(0,0,0,0.45),transparent)]" />
    </div>
  );
}
