import type { CSSProperties } from "react";

interface ProgressBarProps {
  label: string;
  value: number;
  total: number;
  valueText?: string;
  compact?: boolean;
}

export function ProgressBar({ label, value, total, valueText, compact = false }: ProgressBarProps) {
  const width = total > 0 ? (value / total) * 100 : 0;

  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total || 1}
      aria-valuenow={value} aria-valuetext={valueText}
      className={`w-full overflow-hidden rounded-full bg-border-subtle ${compact ? "h-1.25" : "h-1.5"}`}>
      <div className="h-full w-(--progress-width) rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-300 motion-safe:starting:w-0"
        style={{ "--progress-width": `${width}%` } as CSSProperties} />
    </div>
  );
}
