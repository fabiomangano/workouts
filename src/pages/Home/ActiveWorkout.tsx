import { ChartNoAxesColumn, ChevronRight, Dumbbell, List, Play } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import type { WorkoutSession } from "../../db";

interface ActiveWorkoutProps {
  workoutName: string;
  exerciseCount: number;
  status: "scheduled" | "in_progress";
  onAction: () => void;
  startedAt?: string;
  completedExerciseCount?: number;
  detailsTo?: string;
}

const statusClass = "text-xs leading-tight font-medium tracking-[0.14em] uppercase";
const titleClass = "max-w-full wrap-anywhere text-2xl leading-[1.1] font-bold tracking-tight text-text-primary";
const actionLinkClass = "inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-control px-3 text-xs font-medium text-text-secondary transition-colors hover:text-text-primary active:bg-white/10 active:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none";

const EXECUTION_DATE_FORMATTER = new Intl.DateTimeFormat("it-IT", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

function formatElapsedMinutes(minutes: number, suffix = "") {
  if (minutes < 1) return "Meno di 1 min";
  if (minutes < 60) return `${minutes} min${suffix}`;

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours} h${remainingMinutes ? ` ${remainingMinutes} min` : ""}${suffix}`;
}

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

function WorkoutIndicator({ progress, finished = false, animate = false }: { progress?: number; finished?: boolean; animate?: boolean }) {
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

export function ActiveWorkout({
  workoutName,
  exerciseCount,
  status,
  onAction,
  startedAt,
  completedExerciseCount = 0,
  detailsTo,
}: ActiveWorkoutProps) {
  const inProgress = status === "in_progress";
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!startedAt) return;

    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, [startedAt]);
  const elapsedMinutes = startedAt ? Math.floor((now - Date.parse(startedAt)) / 60_000) : NaN;
  const completed = Math.max(0, Math.min(completedExerciseCount, exerciseCount));
  const progress = exerciseCount > 0 ? completed / exerciseCount : 0;
  const exerciseLabel = `${exerciseCount} ${exerciseCount === 1 ? "esercizio" : "esercizi"}`;

  return (
    <div className="flex min-w-0 flex-col items-center gap-(--home-action-gap)">
      <div className="flex w-full min-w-0 flex-col items-center gap-(--home-info-gap)">
        <p className={`${statusClass} text-text-secondary`}>
          {inProgress ? "Sessione in corso" : "Allenamento di oggi"}
        </p>
        <div className="flex w-full min-w-0 flex-col items-center gap-2">
          <h2 className={titleClass}>
            {workoutName}
          </h2>
          <p className="flex flex-wrap items-center justify-center gap-x-1.5 text-sm leading-5 text-text-secondary">
            {inProgress ? Number.isFinite(elapsedMinutes) && formatElapsedMinutes(elapsedMinutes, " di allenamento") : (
              <span className="inline-flex items-center gap-1.5">
                <Dumbbell className="size-3.25 shrink-0 text-primary" aria-hidden="true" />
                {exerciseLabel}
              </span>
            )}
          </p>
        </div>
      </div>

      <div className={`flex w-full flex-col items-center ${inProgress ? "gap-2.5" : "gap-(--home-secondary-gap)"}`}>
        <button type="button" onClick={onAction}
          className={`group flex flex-col items-center rounded-card text-sm leading-5 font-medium text-text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary ${inProgress ? "gap-2.5" : "gap-2"}`}>
          <WorkoutIndicator progress={inProgress ? progress : undefined} />
          <span>{inProgress ? "Riprendi sessione" : "Inizia allenamento"}</span>
        </button>
        {inProgress && (
          <p role="progressbar" aria-label="Esercizi completati" aria-valuemin={0} aria-valuemax={exerciseCount || 1}
            aria-valuenow={completed} aria-valuetext={`${completed} di ${exerciseCount}`}
            className="text-xs leading-tight text-text-secondary">
            <span className="font-medium text-primary tabular-nums">{completed} di {exerciseCount}</span> esercizi completati
          </p>
        )}
        {!inProgress && detailsTo && (
          <Link to={detailsTo} className={actionLinkClass}>
            <List size={16} aria-hidden="true" />
            Vedi allenamento
            <ChevronRight size={14} className="opacity-75" aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}

export function CompletedWorkout({ session, exerciseCount, anticipated }: {
  session: Pick<WorkoutSession, "id" | "workoutName" | "startedAt" | "endedAt"> & {
    completedExerciseCount: number;
    animateCompletion: boolean;
  };
  exerciseCount: number;
  anticipated: boolean;
}) {
  const { id, workoutName, startedAt, endedAt, completedExerciseCount, animateCompletion } = session;
  const progress = exerciseCount > 0 ? completedExerciseCount / exerciseCount : 0;
  const full = progress === 1;
  const status = full ? anticipated ? "Allenamento già anticipato" : "Allenamento completato" : "Sessione conclusa";
  const minutes = endedAt ? Math.floor((Date.parse(endedAt) - Date.parse(startedAt)) / 60_000) : NaN;
  const duration = Number.isFinite(minutes) ? formatElapsedMinutes(minutes) : "—";

  return (
    <div className="flex min-w-0 flex-col items-center gap-(--home-action-gap)">
      <div className="flex w-full min-w-0 flex-col items-center gap-(--home-info-gap)">
        <p className={`${statusClass} ${full ? "text-primary" : "text-text-secondary"}`}>{status}</p>
        <div className="flex w-full min-w-0 flex-col items-center gap-2">
          <h2 className={titleClass}>{full ? "Ottimo lavoro!" : "Risultati salvati"}</h2>
          <p className="max-w-full wrap-anywhere text-sm leading-5 text-text-secondary">{workoutName}</p>
          {anticipated && <p className="text-xs text-text-secondary">Eseguito {EXECUTION_DATE_FORMATTER.format(new Date(startedAt))}</p>}
        </div>
      </div>
      <div className="flex w-full flex-col items-center gap-5">
        <WorkoutIndicator progress={progress} finished animate={animateCompletion} />
        <dl className="grid w-full max-w-64 grid-cols-2 divide-x divide-border-subtle">
          <div className="flex min-w-0 flex-col items-center gap-1 px-2">
            <dt className="order-last text-xs leading-tight text-text-secondary">Esercizi</dt>
            <dd className="text-base leading-tight font-semibold tabular-nums">
              <span aria-hidden="true">{completedExerciseCount}/{exerciseCount}</span>
              <span className="sr-only">{completedExerciseCount} di {exerciseCount} completati</span>
            </dd>
          </div>
          <div className="flex min-w-0 flex-col items-center gap-1 px-2">
            <dt className="order-last text-xs leading-tight text-text-secondary">Durata</dt>
            <dd className="text-base leading-tight font-semibold tabular-nums">{duration}</dd>
          </div>
        </dl>
        <Link to={`/sessions/${id}/summary`} className={actionLinkClass}>
          <ChartNoAxesColumn size={16} aria-hidden="true" />
          Visualizza riepilogo
          <ChevronRight size={14} className="opacity-75" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
