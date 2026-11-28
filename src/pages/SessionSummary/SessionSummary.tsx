
import { useEffect, useState } from "react";
import { Check, CheckCircle2, ChevronDown, Clock3, Dumbbell, Layers3, Weight } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import type {
  SessionExerciseRecord,
  WorkoutSession,
} from "../../db";
import { workoutSessionApi } from "../../apis/workout-session";
import { Button } from "../../components/shared/Button";
import { workoutRowClass } from "../../components/shared/workout-plan-styles";
import { countCompletedSets, getSessionProgress } from "../../domain/exercises";
import { fieldsByTrackingMode, formatExerciseDuration, formatWorkoutDuration } from "../../utils/format-exercise-sets";
import { sideLabels } from "../WorkoutSession/session-controls";

type SummaryData = {
  session: WorkoutSession;
  exercises: SessionExerciseRecord[];
  progress: ReturnType<typeof getSessionProgress>;
};

function formatWeight(weightKg: number | null, equipment?: string): string {
  if (weightKg !== null) return `${weightKg.toLocaleString("it-IT")} kg`;
  return equipment === "bodyweight" ? "Corpo libero" : "—";
}

export function SessionSummary() {
  const { sessionId } = useParams();
  return <LoadedSummary key={sessionId} sessionId={sessionId} />;
}

function LoadedSummary({ sessionId }: { sessionId?: string }) {

  const [data, setData] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function loadSummary() {
      if (!sessionId) {
        setError("Sessione non valida.");
        setLoading(false);
        return;
      }

      try {
        const [session, exercises] = await Promise.all([
          workoutSessionApi.getById(sessionId),
          workoutSessionApi.getExerciseRecords(sessionId),
        ]);

        if (cancelled) return;

        if (!session) {
          setError("Sessione non trovata.");
          return;
        }

        if (session.status !== "completed") {
          setError("Questa sessione non è stata completata.");
          return;
        }

        setData({ session, exercises, progress: getSessionProgress(exercises, true) });
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Impossibile caricare il riepilogo.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadSummary();

    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center bg-app-bg">
        <p className="text-sm text-text-secondary">Caricamento...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <section className="flex flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
        <p role="alert" className="text-sm text-danger">
          {error ?? "Riepilogo non disponibile."}
        </p>

        <Link to="/" className="text-sm font-medium text-primary">
          Torna alla Home
        </Link>
      </section>
    );
  }

  const { session, exercises, progress } = data;

  const totalVolume = exercises.reduce((sum, exercise) => {
    if (exercise.trackingMode !== "reps_weight") return sum;
    return exercise.sets.reduce((total, set) => set.executions.reduce((volume, { result }) =>
      volume + (result.status === "completed" ? (result.actual.weightKg ?? 0) * result.actual.reps : 0), total), sum);
  }, 0);
  const completedExercises = progress.completedExercises;
  const allExpanded = exercises.length > 0 && expanded.length === exercises.length;
  const allCompleted = progress.fullyCompleted;

  const stats = [
    { label: "Durata", value: formatWorkoutDuration(session.startedAt, session.endedAt), icon: Clock3 },
    { label: "Esercizi completati", value: `${completedExercises}/${exercises.length}`, icon: Dumbbell },
    { label: "Serie completate", value: `${progress.completedSets}/${progress.totalSets}`, icon: Layers3 },
    ...(exercises.some(({ trackingMode }) => trackingMode === "reps_weight")
      ? [{ label: "Volume registrato", value: `${totalVolume.toLocaleString("it-IT", { maximumFractionDigits: 2 })} kg`, icon: Weight }] : []),
  ];

  return (
    <section className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-[max(--spacing(4),env(safe-area-inset-bottom))]">
      <div className="space-y-1 text-center">
        <div className="mx-auto mb-2 grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
          <CheckCircle2 size={28} aria-hidden="true" />
        </div>
        <p className="text-xs font-medium text-primary">{allCompleted ? "Allenamento completato" : "Sessione terminata"}</p>
        <h2 className="break-words text-xl font-bold tracking-tight">{session.workoutName}</h2>
        <p className="text-sm text-text-secondary">
          {new Date(session.startedAt).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })}
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-border-subtle bg-border-subtle">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex min-w-0 flex-col gap-1 bg-surface p-3">
            <Icon size={17} className="text-primary" aria-hidden="true" />
            <dt className="order-last text-xs text-text-secondary">{label}</dt>
            <dd className="break-words text-lg font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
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
            const timed = exercise.trackingMode === "duration" || exercise.trackingMode === "duration_weight";
            const weighted = fieldsByTrackingMode[exercise.trackingMode].some((field) => field === "weightKg");
            return (
              <li key={exercise.id} className="rounded-card border border-border-subtle bg-surface">
                <button type="button" aria-expanded={open} aria-controls={detailsId}
                  onClick={() => setExpanded((items) => open ? items.filter((id) => id !== exercise.id) : [...items, exercise.id])}
                  className={`${workoutRowClass} w-full`}>
                  <span className="grid size-11 shrink-0 place-items-center rounded-control bg-surface-elevated"><Dumbbell size={19} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words font-semibold">{exercise.exerciseName}</span>
                    <span className="block text-sm text-text-secondary">{countCompletedSets(exercise)}/{exercise.sets.length} serie completate</span>
                  </span>
                  <ChevronDown size={18} aria-hidden="true" className={`shrink-0 text-text-secondary ${open ? "rotate-180" : ""}`} />
                </button>
                <div id={detailsId} hidden={!open} className="space-y-2 border-t border-border-subtle px-3 py-2">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs text-text-secondary">
                      <tr><th scope="col">Serie</th><th scope="col">{timed ? "Durata" : "Ripetizioni"}</th>
                        {weighted && <th scope="col">Carico</th>}<th scope="col" className="text-right">Stato</th></tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {exercise.sets.flatMap((set, index) => set.executions.map((execution) => {
                        const { result, side } = execution;
                        const completed = result.status === "completed";
                        const values = result.status === "completed" ? result.actual
                          : execution.sessionTarget.source === "legacy_unknown" ? result.draft : null;
                        const amount = values && ("reps" in values ? values.reps
                          : values.durationMs === null ? null : formatExerciseDuration(values.durationMs / 1000));
                        return (
                          <tr key={`${set.id}/${side}`}>
                            <th scope="row" className="py-2 pr-2 font-normal">{index + 1}{side !== "single" && ` · ${sideLabels[side]}`}</th>
                            <td>{amount ?? "—"}</td>
                            {weighted && <td>{values && "weightKg" in values ? formatWeight(values.weightKg, exercise.equipment) : "—"}</td>}
                            <td className="text-right">
                              <span className="sr-only">{completed ? "Completata" : "Non completata"}</span>
                              {completed ? <Check size={16} aria-hidden="true" className="ml-auto text-primary" /> : <span aria-hidden="true" className="text-text-secondary">—</span>}
                            </td>
                          </tr>
                        );
                      }))}
                    </tbody>
                  </table>
                  {exercise.sessionNotes && <div className="border-t border-border-subtle pt-2 text-sm">
                    <p className="font-medium">Nota della sessione</p>
                    <p className="whitespace-pre-wrap break-words text-text-secondary">{exercise.sessionNotes}</p>
                  </div>}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <Button variant="primary" to="/" replace className="mt-auto min-h-13 w-full">Torna alla Home</Button>
    </section>
  );
}
