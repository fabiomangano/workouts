import { Play } from "lucide-react";
import type { CSSProperties } from "react";

function SessionProgressRing({ progress, animate }: { progress: number; animate: boolean }) {
  const circumference = 2 * Math.PI * 41.5;
  const draw = animate && progress > 0;

  return (
    <svg viewBox="0 0 86 86" fill="none" strokeWidth={3} aria-hidden="true" focusable="false"
      className="pointer-events-none col-start-1 row-start-1 size-21.5">
      <circle cx={43} cy={43} r={41.5} className="stroke-text-secondary/60" />
      <circle cx={43} cy={43} r={41.5} transform="rotate(-90 43 43)" strokeLinecap="round"
        strokeDasharray={circumference} strokeDashoffset={circumference * (1 - progress)} opacity={progress > 0 ? 1 : 0}
        style={draw ? { "--home-ring-length": `${circumference}px` } as CSSProperties : undefined}
        className={`stroke-primary motion-safe:transition-[stroke-dashoffset,opacity] motion-safe:duration-300${draw ? " home-completion-ring" : ""}`} />
    </svg>
  );
}

export function WorkoutIndicator({ progress, finished = false, animate = false }: { progress?: number; finished?: boolean; animate?: boolean }) {
  return (
    <span className="grid place-items-center" aria-hidden="true">
      {progress !== undefined && <SessionProgressRing progress={progress} animate={animate} />}
      <span className="col-start-1 row-start-1 flex size-16 items-center justify-center rounded-full bg-primary text-app-bg group-active:brightness-90 motion-safe:transition-transform motion-safe:group-active:scale-95">
        {finished ? (
          <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" focusable="false"
            className={animate ? "home-completion-check size-10" : "size-10"}>
            <path d="M5 21 L15 31 L36 10" stroke="currentColor" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          <Play size={27} fill="currentColor" strokeWidth={2.5} aria-hidden="true" className="translate-x-0.5" />
        )}
      </span>
    </span>
  );
}
