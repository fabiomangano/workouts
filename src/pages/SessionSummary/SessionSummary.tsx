import { useEffect, useState } from "react";
import { Check, ChevronDown, Circle, Dumbbell, Minus, Timer, Weight } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { workoutSessionApi } from "../../apis/workout-session";
import { Button } from "../../components/shared/Button";
import { ExerciseTypeIcon } from "../../components/shared/ExerciseTypeIcon";
import { WorkoutIndicator } from "../../components/shared/WorkoutIndicator";
import { workoutRowClass } from "../../components/shared/workout-plan-styles";
import { countCompletedSets, getExerciseCompletion } from "../../domain/exercises";
import { getSessionResultMetrics } from "../../domain/session-metrics";
import { formatExerciseDuration, formatLoad, formatSessionDuration, formatSessionPerformance } from "../../utils/format-exercise-sets";
import { SessionExerciseResults } from "./SessionExerciseResults";

type SummaryData = NonNullable<Awaited<ReturnType<typeof workoutSessionApi.getSessionDetails>>> & {
  metrics: ReturnType<typeof getSessionResultMetrics>;
};
const sessionDate = new Intl.DateTimeFormat("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const sessionTime = new Intl.DateTimeFormat("it-IT", { hour: "2-digit", minute: "2-digit" });

export function SessionSummary() {
  const { sessionId } = useParams();
  const { state } = useLocation();
  const returnTo = (state as { returnTo?: unknown } | null)?.returnTo;
  const historyPath = returnTo === "/sessions" || returnTo === "/sessions?vista=calendario" ? returnTo : undefined;
  return <LoadedSummary key={sessionId} sessionId={sessionId} historyPath={historyPath} />;
}

function LoadedSummary({ sessionId, historyPath }: { sessionId?: string; historyPath?: string }) {
  const [data, setData] = useState<SummaryData>();
  const [error, setError] = useState<string>();
  const [expanded, setExpanded] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        if (!sessionId) throw new Error("Sessione non valida.");
        const detail = await workoutSessionApi.getSessionDetails(sessionId);
        if (!detail) throw new Error("Sessione non trovata.");
        if (detail.session.status !== "completed") throw new Error("Questa sessione non è stata completata.");
        if (!cancelled) setData({ ...detail, metrics: getSessionResultMetrics(detail.session, detail.exercises) });
      } catch (reason) {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "Impossibile caricare il riepilogo.");
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [sessionId]);

  if (error) {
    return (
      <section className="flex flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
        <p role="alert" className="text-sm text-danger">{error}</p>
        <Link to={historyPath ?? "/"} className="text-sm font-medium text-primary">{historyPath ? "Torna alle sessioni" : "Torna alla Home"}</Link>
      </section>
    );
  }
  if (!data) return <p role="status" className="m-auto text-sm text-text-secondary">Caricamento…</p>;

  const { session, exercises, metrics: { durationMs, progress, loadVolume, timedExecutionMs } } = data;
  const { fullyCompleted, completedExercises, totalExercises, completedSets, totalSets } = progress;
  const allExpanded = exercises.length > 0 && expanded.length === exercises.length;
  const status = fullyCompleted ? "Allenamento completato" : "Sessione terminata";
  const startedAt = Date.parse(session.startedAt);
  const date = Number.isFinite(startedAt) ? `${sessionDate.format(startedAt)} · ${sessionTime.format(startedAt)}` : undefined;

  return (
    <section className="flex flex-1 flex-col gap-4 px-4 pt-2">
      {historyPath ? (
        <div className="min-w-0 space-y-1">
          <h2 className="wrap-anywhere text-xl font-bold tracking-tight">{session.workoutName}</h2>
          {date && <p className="text-xs capitalize text-text-secondary">{date}</p>}
          <p className={`text-xs font-medium ${fullyCompleted ? "text-primary" : "text-text-secondary"}`}>{status}</p>
        </div>
      ) : (
        <div className="flex min-w-0 flex-col items-center gap-2 pt-2 text-center">
          <WorkoutIndicator finished progress={totalExercises > 0 ? completedExercises / totalExercises : 0} />
          <p className={`text-xs leading-tight font-medium tracking-wide uppercase ${fullyCompleted ? "text-primary" : "text-text-secondary"}`}>{status}</p>
          <h2 className="text-xl font-bold tracking-tight">{fullyCompleted ? "Ottimo lavoro!" : "Risultati salvati"}</h2>
          <p className="max-w-full wrap-anywhere text-sm text-text-secondary">{session.workoutName}</p>
          {date && <p className="text-xs capitalize text-text-secondary">{date}</p>}
        </div>
      )}

      <dl aria-label="Risultati della sessione" className="grid grid-cols-3 divide-x divide-border-subtle border-b border-border-subtle pb-4 text-center">
        {[
          ["Durata", formatSessionDuration(durationMs)],
          ["Esercizi", `${completedExercises}/${totalExercises}`],
          ["Serie", `${completedSets}/${totalSets}`],
        ].map(([label, value]) => (
          <div key={label} className="flex min-w-0 flex-col gap-1 px-1">
            <dt className="order-last text-xs text-text-secondary">{label}</dt>
            <dd className="text-base font-semibold wrap-anywhere tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      {(loadVolume !== null || timedExecutionMs !== null) && (
        <section aria-labelledby="session-performance-heading" className="space-y-2">
          <h2 id="session-performance-heading" className="text-sm font-semibold">Prestazioni</h2>
          <dl className={`grid gap-2 ${loadVolume !== null && timedExecutionMs !== null ? "grid-cols-2" : "grid-cols-1"}`}>
            {loadVolume !== null && (
              <div className="flex min-w-0 flex-col gap-1 rounded-control bg-surface p-3">
                <Weight size={16} className="text-text-secondary" aria-hidden="true" />
                <dt className="order-1 text-xs text-text-secondary">Volume di carico</dt>
                <dd className="font-semibold wrap-anywhere tabular-nums">{formatLoad(loadVolume.kg)}</dd>
                {loadVolume.specifiedLoad < loadVolume.eligibleLoad && <dd className="order-2 text-xs text-text-secondary">
                  {loadVolume.specifiedLoad}/{loadVolume.eligibleLoad} esecuzioni confermate con carico
                </dd>}
                {loadVolume.specifiedLoad === loadVolume.eligibleLoad && !fullyCompleted && <dd className="order-2 text-xs text-text-secondary">
                  Prestazioni confermate
                </dd>}
              </div>
            )}
            {timedExecutionMs !== null && (
              <div className="flex min-w-0 flex-col gap-1 rounded-control bg-surface p-3">
                <Timer size={16} className="text-text-secondary" aria-hidden="true" />
                <dt className="order-1 text-xs text-text-secondary">Esecuzione a tempo</dt>
                <dd className="font-semibold wrap-anywhere tabular-nums">{formatExerciseDuration(timedExecutionMs / 1000)}</dd>
              </div>
            )}
          </dl>
        </section>
      )}

      <section aria-labelledby="session-exercises-heading">
        <div className="mb-1 flex items-center justify-between gap-2">
          <h2 id="session-exercises-heading" className="text-base font-semibold">Esercizi</h2>
          {exercises.length > 0 && <Button variant="ghost" onClick={() => setExpanded(allExpanded ? [] : exercises.map(({ id }) => id))}>
            {allExpanded ? "Comprimi tutti" : "Espandi tutti"}
          </Button>}
        </div>
        <ul className="space-y-2">
          {exercises.map((exercise) => {
            const open = expanded.includes(exercise.id);
            const detailsId = `summary-${exercise.id}`;
            const completion = getExerciseCompletion(exercise, true);
            const StatusIcon = completion === "completed" ? Check : completion === "partial" ? Minus : Circle;
            return (
              <li key={exercise.id} className="rounded-card border border-border-subtle bg-surface">
                <button type="button" aria-expanded={open} aria-controls={detailsId}
                  onClick={() => setExpanded((items) => items.includes(exercise.id) ? items.filter((id) => id !== exercise.id) : [...items, exercise.id])}
                  className={`${workoutRowClass} w-full`}>
                  <span className="grid size-10 shrink-0 place-items-center rounded-control bg-surface-elevated">
                    {exercise.exerciseType ? <ExerciseTypeIcon type={exercise.exerciseType} /> : <Dumbbell size={18} aria-hidden="true" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold wrap-anywhere">{exercise.exerciseName}</span>
                    <span className="block text-sm wrap-anywhere text-text-secondary">{formatSessionPerformance(exercise)}</span>
                    {completion !== "completed" && <span className="block text-xs text-text-secondary">
                      {countCompletedSets(exercise)}/{exercise.sets.length} serie · {completion === "partial" ? "Parziale" : "Saltato"}
                    </span>}
                    {completion === "completed" && <span className="sr-only">Completato</span>}
                  </span>
                  <StatusIcon size={16} aria-hidden="true" className={`shrink-0 ${completion === "completed" ? "text-primary" : "text-text-secondary"}`} />
                  <ChevronDown size={18} aria-hidden="true" className={`shrink-0 text-text-secondary ${open ? "rotate-180" : ""}`} />
                </button>
                <SessionExerciseResults id={detailsId} open={open} exercise={exercise} />
              </li>
            );
          })}
        </ul>
      </section>
      <footer className={`mt-auto -mx-4 px-4 pt-2 pb-[max(--spacing(4),env(safe-area-inset-bottom))] ${historyPath ? "" : "sticky bottom-0 bg-app-bg"}`}>
        <Button variant="primary" to={historyPath ?? "/"} replace className="min-h-13 w-full">
          {historyPath ? "Torna alle sessioni" : "Torna alla Home"}
        </Button>
      </footer>
    </section>
  );
}
